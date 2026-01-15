use bollard::Docker;
use bollard::query_parameters::{CreateContainerOptions, StartContainerOptions, StopContainerOptions, RemoveContainerOptions, LogsOptions, CreateImageOptions, RemoveImageOptions, ListContainersOptions};
use bollard::models::{ContainerCreateBody, HostConfig, RestartPolicy, RestartPolicyNameEnum, PortBinding};
use bollard::container::LogOutput;
use bollard::exec::{CreateExecOptions, StartExecOptions, StartExecResults};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tokio::sync::mpsc;
use futures_util::stream::StreamExt;
use regex::Regex;
use crate::rental::frp_client::{FrpClientManager, FrpClientConfig};
use crate::rental::service::RentalService;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProgressUpdate {
    pub rental_id: String,
    pub stage: String,
    pub message: String,
    pub progress: Option<f32>,
    pub timestamp: chrono::DateTime<chrono::Utc>,
}

pub struct ContainerManager {
    docker: Docker,
    frp_client: FrpClientManager,
}

// Helper function to check if rental is still active (not cancelled or completed)
async fn is_rental_active(provider_token: &str, rental_id: &str) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
    let rental_service = RentalService::new();
    match rental_service.get_provider_rental_details(provider_token, rental_id).await {
        Ok(response) => {
            if let Some(rental) = response.data {
                // Rental is active if status is "pending" or "active"
                let status = rental.status.as_deref().unwrap_or("");
                Ok(status == "pending" || status == "active")
            } else {
                // If we can't get rental details, assume it's cancelled for safety
                Ok(false)
            }
        }
        Err(_) => {
            // On error, assume rental is still active to avoid false cancellations
            // This prevents network issues from cancelling valid operations
            Ok(true)
        }
    }
}

impl ContainerManager {
    pub fn new() -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        // Retry Docker connection with exponential backoff
        let docker = Self::connect_docker_with_retry()?;
        let frp_client = FrpClientManager::new()?;
        Ok(Self { docker, frp_client })
    }

    // Connect to Docker with retry logic and exponential backoff
    fn connect_docker_with_retry() -> Result<Docker, Box<dyn std::error::Error + Send + Sync>> {
        const MAX_RETRIES: u32 = 5;
        let mut delay = std::time::Duration::from_secs(1);
        
        for attempt in 1..=MAX_RETRIES {
            match Docker::connect_with_local_defaults() {
                Ok(docker) => return Ok(docker),
                Err(e) => {
                    if attempt == MAX_RETRIES {
                        return Err(format!("Failed to connect to Docker after {} attempts: {}", MAX_RETRIES, e).into());
                    }
                    eprintln!("Docker connection attempt {} failed: {}. Retrying in {:?}...", attempt, e, delay);
                    std::thread::sleep(delay);
                    delay *= 2; // Exponential backoff
                }
            }
        }
        unreachable!()
    }

    // Check if host port is available (non-blocking check)
    async fn check_host_port_available(&self, port: u16) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        use tokio::net::TcpListener;
        match TcpListener::bind(format!("127.0.0.1:{}", port)).await {
            Ok(_) => Ok(true),
            Err(_) => Ok(false), // Port is in use
        }
    }

    // Check available disk space (in GB) - requires at least required_gb free
    async fn check_disk_space(&self, required_gb: f64) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        use sysinfo::Disks;
        
        let disks = Disks::new_with_refreshed_list();
        let mut total_available_gb = 0.0;
        
        for disk in disks.list() {
            let available = disk.available_space() as f64 / (1024.0 * 1024.0 * 1024.0); // Convert to GB
            total_available_gb += available;
        }
        
        Ok(total_available_gb >= required_gb)
    }

    // Check available memory (in GB) - requires at least required_gb free
    async fn check_memory_available(&self, required_gb: f64) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        use sysinfo::System;
        let mut system = System::new();
        system.refresh_memory();
        
        let available_memory_gb = system.available_memory() as f64 / (1024.0 * 1024.0 * 1024.0); // Convert to GB
        Ok(available_memory_gb >= required_gb)
    }

    // Parse Docker progress information for accurate progress tracking
    fn parse_docker_progress(
        &self,
        status: &str,
        last_progress: &mut f32,
        last_status: &mut String,
        total_layers: &mut usize,
        completed_layers: &mut usize,
        download_started: &mut bool,
        extraction_started: &mut bool,
    ) -> (bool, f32, String) {
        let should_send = match status {
            s if s.contains("Pulling from") => {
                *total_layers = 0;
                *completed_layers = 0;
                *download_started = false;
                *extraction_started = false;
                true
            },
            s if s.contains("Pulling fs layer") => {
                *total_layers += 1;
                true
            },
            s if s.contains("Downloading") => {
                *download_started = true;
                // Parse actual progress from Docker output like "Downloading 45.2MB/123.4MB"
                if let Some(progress_info) = self.extract_download_progress(s) {
                    let progress_value = 0.1 + (progress_info * 0.6); // 10% to 70% for download
                    *last_progress = progress_value;
                    true
                } else {
                    false
                }
            },
            s if s.contains("Verifying Checksum") => {
                *last_progress = 0.7;
                true
            },
            s if s.contains("Download complete") => {
                *last_progress = 0.75;
                true
            },
            s if s.contains("Extracting") => {
                *extraction_started = true;
                // Parse actual progress from Docker output like "Extracting 45.2MB/123.4MB"
                if let Some(progress_info) = self.extract_extraction_progress(s) {
                    let progress_value = 0.75 + (progress_info * 0.2); // 75% to 95% for extraction
                    *last_progress = progress_value;
                    true
                } else {
                    false
                }
            },
            s if s.contains("Pull complete") => {
                *completed_layers += 1;
                *last_progress = 1.0;
                true
            },
            s if s.contains("Digest:") => true,
            s if s.contains("Status:") => true,
            _ => false,
        };

        if should_send && status != *last_status {
            *last_status = status.to_string();
            let message = if status.contains("Downloading") || status.contains("Extracting") {
                format!("Docker: {}", status)
            } else {
                format!("Docker: {}", status)
            };
            (true, *last_progress, message)
        } else {
            (false, *last_progress, String::new())
        }
    }

    // Extract download progress percentage from Docker output
    fn extract_download_progress(&self, status: &str) -> Option<f32> {
        // Look for patterns like "Downloading 45.2MB/123.4MB" or "Downloading 1.2GB/5.6GB"
        if let Some(start) = status.find("Downloading ") {
            let after_downloading = &status[start + 12..];
            if let Some(slash_pos) = after_downloading.find('/') {
                let current_str = &after_downloading[..slash_pos];
                let total_str = &after_downloading[slash_pos + 1..];
                
                if let (Ok(current), Ok(total)) = (self.parse_size(current_str), self.parse_size(total_str)) {
                    return Some(current / total);
                }
            }
        }
        None
    }

    // Extract extraction progress percentage from Docker output
    fn extract_extraction_progress(&self, status: &str) -> Option<f32> {
        // Look for patterns like "Extracting 45.2MB/123.4MB" or "Extracting 1.2GB/5.6GB"
        if let Some(start) = status.find("Extracting ") {
            let after_extracting = &status[start + 11..];
            if let Some(slash_pos) = after_extracting.find('/') {
                let current_str = &after_extracting[..slash_pos];
                let total_str = &after_extracting[slash_pos + 1..];
                
                if let (Ok(current), Ok(total)) = (self.parse_size(current_str), self.parse_size(total_str)) {
                    return Some(current / total);
                }
            }
        }
        None
    }

    // Parse size strings like "45.2MB", "1.2GB", "123.4KB" to bytes
    fn parse_size(&self, size_str: &str) -> Result<f32, std::num::ParseFloatError> {
        let size_str = size_str.trim();
        let (number_part, unit) = if size_str.ends_with("KB") {
            (size_str.trim_end_matches("KB"), 1024.0)
        } else if size_str.ends_with("MB") {
            (size_str.trim_end_matches("MB"), 1024.0 * 1024.0)
        } else if size_str.ends_with("GB") {
            (size_str.trim_end_matches("GB"), 1024.0 * 1024.0 * 1024.0)
        } else if size_str.ends_with("B") {
            (size_str.trim_end_matches("B"), 1.0)
        } else {
            (size_str, 1.0)
        };
        
        number_part.parse::<f32>().map(|n| n * unit)
    }

    pub async fn pull_image(&self, image_name: &str, rental_id: &str, provider_token: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        const MAX_PULL_RETRIES: u32 = 3;
        let mut delay = tokio::time::Duration::from_secs(2);
        
        for attempt in 1..=MAX_PULL_RETRIES {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "pulling".to_string(),
                message: if attempt > 1 {
                    format!("$ docker pull {} (attempt {}/{})", image_name, attempt, MAX_PULL_RETRIES)
                } else {
                    format!("$ docker pull {}", image_name)
                },
                progress: Some(0.0),
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);

            let options = CreateImageOptions {
                from_image: Some(image_name.to_string()),
                ..Default::default()
            };
            
            match self.pull_image_internal(image_name, rental_id, provider_token, progress_tx, Some(options)).await {
                Ok(()) => {
                    // Success - cleanup any partial images from previous attempts if this was a retry
                    if attempt > 1 {
                        // Try to remove any dangling/partial images (best effort, ignore errors)
                        let _ = self.remove_image(image_name).await;
                    }
                    return Ok(());
                }
                Err(e) => {
                    let error_str = e.to_string();
                    // Check if it's a registry/network error that we should retry
                    let should_retry = error_str.contains("network") 
                        || error_str.contains("timeout")
                        || error_str.contains("connection")
                        || error_str.contains("registry")
                        || error_str.contains("500")
                        || error_str.contains("502")
                        || error_str.contains("503");
                    
                    if should_retry && attempt < MAX_PULL_RETRIES {
                        eprintln!("Image pull failed (attempt {}/{}): {}. Retrying in {:?}...", attempt, MAX_PULL_RETRIES, e, delay);
                        tokio::time::sleep(delay).await;
                        delay *= 2; // Exponential backoff
                        continue;
                    } else {
                        // Final attempt failed or non-retryable error
                        // Try to cleanup partial image
                        let _ = self.remove_image(image_name).await;
                        return Err(e);
                    }
                }
            }
        }
        
        unreachable!()
    }

    // Internal pull function that does the actual work
    async fn pull_image_internal(&self, image_name: &str, rental_id: &str, provider_token: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>, options: Option<CreateImageOptions>) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let options = options.unwrap_or_else(|| CreateImageOptions {
            from_image: Some(image_name.to_string()),
            ..Default::default()
        });
        let mut stream = self.docker.create_image(Some(options), None, None);

        let mut last_progress = 0.0;
        let mut last_status = String::new();
        let mut total_layers = 0;
        let mut completed_layers = 0;
        let mut download_started = false;
        let mut extraction_started = false;
        let mut last_status_check = std::time::Instant::now();
        const STATUS_CHECK_INTERVAL: std::time::Duration = std::time::Duration::from_secs(5); // Check every 5 seconds
        
        // Add timeout for image pull (30 minutes)
        let pull_timeout = tokio::time::Duration::from_secs(30 * 60);
        let timeout_future = tokio::time::sleep(pull_timeout);
        tokio::pin!(timeout_future);
        
        loop {
            tokio::select! {
                // Check for timeout
                _ = &mut timeout_future => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "error".to_string(),
                        message: format!("Image pull timed out after 30 minutes: {}", image_name),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                    return Err("Image pull timed out after 30 minutes".into());
                }
                // Check rental status periodically
                _ = tokio::time::sleep(STATUS_CHECK_INTERVAL) => {
                    if last_status_check.elapsed() >= STATUS_CHECK_INTERVAL {
                        if let Ok(active) = is_rental_active(provider_token, rental_id).await {
                            if !active {
                                let progress = ProgressUpdate {
                                    rental_id: rental_id.to_string(),
                                    stage: "cancelled".to_string(),
                                    message: format!("Image pull cancelled: rental was stopped"),
                                    progress: None,
                                    timestamp: chrono::Utc::now(),
                                };
                                let _ = progress_tx.send(progress);
                                return Err("Image pull cancelled: rental was stopped".into());
                            }
                        }
                        last_status_check = std::time::Instant::now();
                    }
                }
                // Process Docker stream
                info_opt = stream.next() => {
                    match info_opt {
                        Some(Ok(info)) => {
                            if let Some(status) = info.status {
                                let (should_send, progress_value, message) = self.parse_docker_progress(
                                    &status, 
                                    &mut last_progress, 
                                    &mut last_status,
                                    &mut total_layers,
                                    &mut completed_layers,
                                    &mut download_started,
                                    &mut extraction_started
                                );
                                
                                if should_send {
                                    let progress = ProgressUpdate {
                                        rental_id: rental_id.to_string(),
                                        stage: "pulling".to_string(),
                                        message,
                                        progress: Some(progress_value),
                                        timestamp: chrono::Utc::now(),
                                    };
                                    let _ = progress_tx.send(progress);
                                }
                            }
                        }
                        Some(Err(e)) => {
                            let progress = ProgressUpdate {
                                rental_id: rental_id.to_string(),
                                stage: "error".to_string(),
                                message: format!("Failed to pull image: {}", e),
                                progress: None,
                                timestamp: chrono::Utc::now(),
                            };
                            let _ = progress_tx.send(progress);
                            return Err(e.into());
                        }
                        None => {
                            // Stream ended successfully
                            break;
                        }
                    }
                }
            }
        }

        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "pulling".to_string(),
            message: format!("Successfully pulled image: {}", image_name),
            progress: Some(1.0),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        Ok(())
    }

    pub async fn create_container(&self, image_name: &str, container_name: &str, rental_id: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        // CRITICAL: Check if container with same name already exists and remove it
        // This prevents duplicate containers and "name already in use" errors
        let list_options = ListContainersOptions {
            all: true, // Include stopped containers
            ..Default::default()
        };
        if let Ok(existing_containers) = self.docker.list_containers(Some(list_options)).await {
            for container in existing_containers {
                if let Some(names) = &container.names {
                    if names.iter().any(|n| n.contains(container_name)) {
                        let existing_id = container.id.as_ref().unwrap();
                        eprintln!("Found existing container with name {} (ID: {}), removing it...", container_name, existing_id);
                        
                        // Try to stop and remove existing container
                        let _ = self.stop_container(existing_id).await;
                        let _ = self.remove_container(existing_id).await;
                        
                        let progress = ProgressUpdate {
                            rental_id: rental_id.to_string(),
                            stage: "cleaning".to_string(),
                            message: format!("Removed existing container: {}", container_name),
                            progress: Some(0.25),
                            timestamp: chrono::Utc::now(),
                        };
                        let _ = progress_tx.send(progress);
                        
                        // Wait a bit for Docker to fully remove it
                        tokio::time::sleep(tokio::time::Duration::from_secs(1)).await;
                        break;
                    }
                }
            }
        }

        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "creating".to_string(),
            message: format!("$ docker create --name {} {}", container_name, image_name),
            progress: Some(0.3),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Generate entrypoint script that installs and starts Jupyter
        let entrypoint_script = self.generate_jupyter_entrypoint_script();
        
        // CRITICAL: Define exposed ports (container ports) - Docker needs this
        let mut exposed_ports = HashMap::new();
        exposed_ports.insert("8888/tcp".to_string(), HashMap::new());

        let config = ContainerCreateBody {
            image: Some(image_name.to_string()),
            // Use entrypoint script to install and start Jupyter, then keep container alive
            // The script runs as root initially (needed for installation), then starts Jupyter
            entrypoint: Some(vec!["/bin/bash".to_string(), "-c".to_string(), entrypoint_script]),
            // Run as root initially (needed for Python/Jupyter installation)
            // The entrypoint script will handle running Jupyter as root (required for readonly rootfs)
            user: Some("0:0".to_string()),
            // Expose port 8888 (container port) - required for port_bindings to work
            exposed_ports: Some(exposed_ports),
            // Note: read-only filesystem is configured in HostConfig
            host_config: Some(HostConfig {
                // Port bindings (map container port 8888 to host port 8888)
                // Format: HashMap<"container_port/tcp", Option<Vec<PortBinding>>>
                port_bindings: Some({
                    let mut bindings = HashMap::new();
                    let mut host_bindings = Vec::new();
                    host_bindings.push(PortBinding {
                        host_ip: Some("0.0.0.0".to_string()),
                        host_port: Some("8888".to_string()),
                    });
                    bindings.insert("8888/tcp".to_string(), Some(host_bindings));
                    bindings
                }),
                // Resource limits to prevent resource exhaustion
                // Memory allocation optimized based on research:
                // - pip install jupyter: ~1GB peak usage (with --no-cache-dir)
                // - Running Jupyter: ~512MB-1GB for basic tasks
                // - Buffer: 256MB for system overhead
                // Total: 1.5GB is sufficient and provider-friendly (vs 2GB)
                memory: Some(1536 * 1024 * 1024), // 1.5GB memory limit (optimized from 2GB)
                memory_swap: Some(1536 * 1024 * 1024), // 1.5GB swap limit
                cpu_quota: Some(50000), // 50% CPU quota (50000/100000)
                cpu_period: Some(100000), // 100ms period
                // Restart policy: don't restart automatically
                restart_policy: Some(RestartPolicy {
                    name: Some(RestartPolicyNameEnum::NO),
                    maximum_retry_count: Some(0),
                }),
                // Security options
                security_opt: Some(vec![
                    "no-new-privileges:true".to_string(), // Prevent privilege escalation
                ]),
                // Drop unnecessary capabilities for security
                cap_drop: Some(vec![
                    "ALL".to_string(), // Drop all capabilities
                ]),
                // Add only necessary capabilities
                cap_add: Some(vec![
                    "CHOWN".to_string(),
                    "SETGID".to_string(),
                    "SETUID".to_string(),
                ]),
                // Read-only filesystem for security
                readonly_rootfs: Some(true),
                // Tmpfs mounts for writable areas (required for Jupyter installation and apt-get)
                // These are in-memory filesystems that allow writes even with readonly_rootfs
                tmpfs: Some(HashMap::from([
                    ("/workspace".to_string(), "rw,exec,nosuid,size=1g".to_string()),
                    ("/var/lib/apt/lists".to_string(), "rw,noexec,size=100m".to_string()),
                    ("/var/cache/apt".to_string(), "rw,noexec,size=500m".to_string()),
                    ("/var/cache/debconf".to_string(), "rw,noexec,size=50m".to_string()),
                    ("/var/log".to_string(), "rw,noexec,size=100m".to_string()),
                    ("/tmp".to_string(), "rw,exec,nosuid,size=500m,mode=1777".to_string()),
                ])),
                // Disable privileged mode
                privileged: Some(false),
                ..Default::default()
            }),
            ..Default::default()
        };

        let mut options = CreateContainerOptions::default();
        options.name = Some(container_name.to_string());
        let result = self.docker.create_container(Some(options), config).await?;

        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "creating".to_string(),
            message: format!("Container created successfully: {}", container_name),
            progress: Some(0.5),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        Ok(result.id)
    }

    pub async fn start_container(&self, container_id: &str, rental_id: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let container_name = format!("apxos_rental_{}", rental_id);
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "starting".to_string(),
            message: format!("$ docker start {}", container_name),
            progress: Some(0.6),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Add timeout for container start (2 minutes)
        let start_timeout = tokio::time::Duration::from_secs(120);
        let start_result = tokio::time::timeout(start_timeout, async {
            let options = StartContainerOptions::default();
            self.docker.start_container(container_id, Some(options)).await
        }).await;

        match start_result {
            Ok(Ok(_)) => {
                // Container started successfully
            }
            Ok(Err(e)) => {
                return Err(format!("Failed to start container: {}", e).into());
            }
            Err(_) => {
                return Err("Container start operation timed out after 2 minutes".into());
            }
        }

        // Wait for container to initialize and entrypoint script to begin
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;

        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "jupyter_setup".to_string(),
            message: "Container started. Jupyter setup in progress...".to_string(),
            progress: Some(0.7),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        Ok(())
    }

    pub async fn stop_container(&self, container_id: &str) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        // Set timeout to 30 seconds for graceful shutdown
        // This gives the container time to forward SIGTERM to Jupyter and clean up
        // Note: Bollard uses 't' field for timeout (in seconds)
        let mut options = StopContainerOptions::default();
        options.t = Some(30);
        self.docker.stop_container(container_id, Some(options)).await?;
        Ok(())
    }

    pub async fn remove_container(&self, container_id: &str) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let options = RemoveContainerOptions::default();
        self.docker.remove_container(container_id, Some(options)).await?;
        Ok(())
    }

    pub async fn remove_image(&self, image_name: &str) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let options = RemoveImageOptions::default();
        self.docker.remove_image(image_name, Some(options), None).await?;
        Ok(())
    }

    pub async fn verify_container_running(&self, container_id: &str) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        use bollard::query_parameters::InspectContainerOptions;
        let options = InspectContainerOptions::default();
        let container_info = self.docker.inspect_container(container_id, Some(options)).await?;
        
        if let Some(state) = container_info.state {
            Ok(state.running.unwrap_or(false))
        } else {
            Ok(false)
        }
    }

    pub async fn stream_logs(&self, container_id: &str, rental_id: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        // Send logs command message
        let container_name = format!("apxos_rental_{}", rental_id);
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "running".to_string(),
            message: format!("$ docker logs -f {}", container_name),
            progress: Some(0.9),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        let mut options = LogsOptions::default();
        options.stdout = true;
        options.stderr = true;
        options.follow = true;
        let mut stream = self.docker.logs(container_id, Some(options));

        // Send initial message that logs are starting
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "running".to_string(),
            message: "Container is running and ready for use!".to_string(),
            progress: Some(1.0),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        while let Some(log) = stream.next().await {
            match log {
                Ok(LogOutput::StdOut { message }) => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "running".to_string(),
                        message: String::from_utf8_lossy(&message).to_string(),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                }
                Ok(LogOutput::StdErr { message }) => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "running".to_string(),
                        message: String::from_utf8_lossy(&message).to_string(),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                }
                Ok(LogOutput::StdIn { message }) => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "running".to_string(),
                        message: String::from_utf8_lossy(&message).to_string(),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                }
                Ok(LogOutput::Console { message }) => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "running".to_string(),
                        message: String::from_utf8_lossy(&message).to_string(),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                }
                Err(e) => {
                    let progress = ProgressUpdate {
                        rental_id: rental_id.to_string(),
                        stage: "error".to_string(),
                        message: format!("Log stream error: {}", e),
                        progress: None,
                        timestamp: chrono::Utc::now(),
                    };
                    let _ = progress_tx.send(progress);
                    break;
                }
            }
        }

        Ok(())
    }

    /// Generate the entrypoint script that installs Python, Jupyter, and starts Jupyter
    /// This script handles all edge cases: pre-installed Python/Jupyter, broken installations, etc.
    fn generate_jupyter_entrypoint_script(&self) -> String {
        // Use raw string with proper escaping for shell script
        // This script will be embedded in the entrypoint command
        r#"#!/bin/bash
set -u  # Exit on undefined variables only (not on errors - we handle those)
# We use explicit error checking rather than set -e to handle graceful failures

# Initialize workspace directories (these may already exist, that's OK)
mkdir -p /workspace/.jupyter-packages || true
mkdir -p /workspace/.jupyter || true
mkdir -p /workspace/.jupyter/runtime || true  # CRITICAL: Jupyter runtime_dir (for connection files)
mkdir -p /workspace/bin || true
mkdir -p /var/lib/apt/lists/partial /var/lib/apt/lists/auxfiles || true
mkdir -p /var/cache/apt/archives/partial /var/cache/apt/archives || true
mkdir -p /var/cache/debconf/tmp.ci || true
mkdir -p /var/log/apt || true
touch /var/lib/apt/extended_states 2>/dev/null || true
chmod -R 777 /var/lib/apt/lists /var/cache/apt /var/cache/debconf /var/log 2>/dev/null || true

export PATH=/workspace/bin:$PATH

# Step 1: Detect Python (comprehensive detection)
PYTHON_CMD=''
PYTHON_WORKING=false

# Check python3 first (preferred)
if command -v python3 >/dev/null 2>&1; then
  if python3 --version 2>&1 | grep -q "Python" 2>/dev/null; then
    PYTHON_CMD='python3'
    PYTHON_WORKING=true
  fi
fi

# Check python if python3 not found
if [ "$PYTHON_WORKING" = false ] && command -v python >/dev/null 2>&1; then
  if python --version 2>&1 | grep -q "Python" 2>/dev/null; then
    PYTHON_CMD='python'
    PYTHON_WORKING=true
  fi
fi

# Check if we already installed Python to /workspace
if [ "$PYTHON_WORKING" = false ] && [ -f /workspace/bin/python3 ]; then
  if /workspace/bin/python3 --version 2>&1 | grep -q "Python" 2>/dev/null; then
    PYTHON_CMD='/workspace/bin/python3'
    PYTHON_WORKING=true
  fi
fi

# Step 2: Install Python if not found or broken
if [ "$PYTHON_WORKING" = false ]; then
  echo "Python not found, attempting installation..."
  echo "Note: Container has readonly rootfs, so we'll install Python to /workspace (user-space)"
  
  INSTALL_SUCCESS=false
  
  # IMPORTANT: apt-get/dpkg cannot install system packages to readonly rootfs
  # System packages install to /usr, /bin, /lib which are readonly
  # We skip apt-get and go straight to Python standalone binaries
  # However, we can try to install curl/wget if missing (small packages, might work)
  
  # Try to ensure we have curl, wget, busybox wget, or bash HTTP downloader
  # Priority: curl > wget > busybox wget > bash HTTP (bash HTTP can't do HTTPS)
  DOWNLOAD_TOOL=''
  if command -v curl >/dev/null 2>&1; then
    DOWNLOAD_TOOL='curl'
    echo "Found curl (supports HTTPS)"
  elif command -v wget >/dev/null 2>&1; then
    DOWNLOAD_TOOL='wget'
    echo "Found wget (supports HTTPS)"
  elif command -v busybox >/dev/null 2>&1; then
    # Check if busybox has wget applet
    if busybox wget --help >/dev/null 2>&1; then
      DOWNLOAD_TOOL='busybox_wget'
      echo "Found busybox wget (supports HTTPS)"
    else
      echo "busybox found but wget applet not available"
    fi
  fi
  
  # Fallback to bash HTTP downloader (HTTP only, no HTTPS)
  if [ -z "$DOWNLOAD_TOOL" ] && command -v bash >/dev/null 2>&1; then
    DOWNLOAD_TOOL='bash_http'
    echo "WARNING: No HTTPS-capable download tool found (curl/wget/busybox)"
    echo "Using bash HTTP downloader (HTTP only, cannot download from HTTPS URLs like GitHub)"
    echo "For GitHub releases, the container needs curl, wget, or busybox wget"
  fi
  
  if [ -z "$DOWNLOAD_TOOL" ]; then
    echo "ERROR: No download method available"
    echo "The container needs one of: curl, wget, busybox wget, or bash"
    echo "For HTTPS downloads (like GitHub), need curl, wget, or busybox wget"
    INSTALL_SUCCESS=false
  fi
  
  # Download Python standalone binaries (works with readonly rootfs)
  if [ -n "$DOWNLOAD_TOOL" ]; then
    echo "Downloading Python standalone binaries (portable installation)..."
    cd /workspace
    mkdir -p python-portable
    cd python-portable
    
    PYTHON_URL='https://github.com/indygreg/python-build-standalone/releases/download/v20231002/cpython-3.11.6+20231002-x86_64-unknown-linux-gnu-install_only.tar.gz'
    
    echo "Downloading Python using $DOWNLOAD_TOOL..."
    
    DOWNLOAD_SUCCESS=false
    if [ "$DOWNLOAD_TOOL" = 'curl' ]; then
      if curl -L --connect-timeout 30 --max-time 600 --progress-bar -o python.tar.gz "$PYTHON_URL" 2>&1; then
        DOWNLOAD_SUCCESS=true
      else
        echo "curl download failed"
      fi
    elif [ "$DOWNLOAD_TOOL" = 'wget' ]; then
      if wget --timeout=30 --tries=3 --progress=bar:force -O python.tar.gz "$PYTHON_URL" 2>&1; then
        DOWNLOAD_SUCCESS=true
      else
        echo "wget download failed"
      fi
    elif [ "$DOWNLOAD_TOOL" = 'busybox_wget' ]; then
      echo "Using busybox wget (supports HTTPS)..."
      if busybox wget --timeout=30 -O python.tar.gz "$PYTHON_URL" 2>&1; then
        if [ -f python.tar.gz ] && [ -s python.tar.gz ]; then
          DOWNLOAD_SUCCESS=true
          echo "busybox wget download complete"
        else
          echo "busybox wget downloaded but file is empty"
        fi
      else
        echo "busybox wget download failed"
      fi
    elif [ "$DOWNLOAD_TOOL" = 'bash_http' ]; then
      # Pure bash HTTP downloader using /dev/tcp (bash built-in, no external tools)
      # Works for HTTP, but HTTPS requires TLS which bash doesn't support natively
      echo "Using bash HTTP downloader (HTTP only, no HTTPS support)..."
      
      # Check if URL is HTTPS (bash HTTP downloader can't handle HTTPS)
      if [[ "$PYTHON_URL" =~ ^https:// ]]; then
        echo "ERROR: Cannot download from HTTPS URL using bash HTTP downloader"
        echo "GitHub releases use HTTPS, which requires TLS support"
        echo "The container needs one of: curl, wget, or busybox wget"
        echo "Please use a Docker image that includes curl or wget"
        DOWNLOAD_SUCCESS=false
      else
        echo "Trying bash HTTP downloader (HTTP only)..."
        
        # Bash HTTP downloader function (for HTTP only, not HTTPS)
        bash_http_download() {
          local url="$1"
          local output="$2"
          local host port path proto
          
          # Parse URL
          if [[ "$url" =~ ^(https?)://([^/]+)(/.*)?$ ]]; then
            proto="${BASH_REMATCH[1]}"
            host="${BASH_REMATCH[2]}"
            if [[ "${BASH_REMATCH[3]}" ]]; then
              path="${BASH_REMATCH[3]}"
            else
              path="/"
            fi
            
            # Extract port if present
            if [[ "$host" =~ :([0-9]+)$ ]]; then
              port="${BASH_REMATCH[1]}"
              host="${host%:*}"
            elif [ "$proto" = "https" ]; then
              # Can't do HTTPS with bash /dev/tcp
              echo "HTTPS not supported by bash HTTP downloader"
              return 1
            else
              port=80
            fi
            
            # Use bash /dev/tcp for HTTP download
            # Note: We need to properly handle chunked encoding and content-length
            if timeout 600 bash -c "
              exec 3<>/dev/tcp/$host/$port 2>/dev/null || exit 1
              # Send HTTP request
              printf 'GET %s HTTP/1.1\r\n' \"$path\" >&3
              printf 'Host: %s\r\n' \"$host\" >&3
              printf 'User-Agent: bash-downloader\r\n' >&3
              printf 'Connection: close\r\n' >&3
              printf '\r\n' >&3
              
              # Read HTTP response headers
              CONTENT_LENGTH=0
              TRANSFER_ENCODING=''
              STATUS_LINE=''
              while IFS= read -r line <&3; do
                if [ -z \"\$STATUS_LINE\" ]; then
                  STATUS_LINE=\"\$line\"
                  if [[ ! \"\$STATUS_LINE\" =~ HTTP/1.[01]\ 2 ]]; then
                    echo \"HTTP error: \$STATUS_LINE\" >&2
                    exec 3<&-
                    exec 3>&-
                    exit 1
                  fi
                fi
                [ -z \"\$line\" ] && break
                # Look for Content-Length header
                if [[ \"\$line\" =~ ^[Cc]ontent-[Ll]ength:\ ([0-9]+) ]]; then
                  CONTENT_LENGTH=\"\${BASH_REMATCH[1]}\"
                fi
                # Look for Transfer-Encoding header
                if [[ \"\$line\" =~ ^[Tt]ransfer-[Ee]ncoding: ]]; then
                  TRANSFER_ENCODING=\"chunked\"
                fi
              done
              
              # Read response body
              if [ \"\$CONTENT_LENGTH\" -gt 0 ]; then
                # Read exactly CONTENT_LENGTH bytes
                dd bs=1 count=\"\$CONTENT_LENGTH\" <&3 > \"$output\" 2>/dev/null
              elif [ \"\$TRANSFER_ENCODING\" = \"chunked\" ]; then
                # Handle chunked encoding (simplified)
                while IFS= read -r chunk_size_hex <&3; do
                  chunk_size=\$((16#\${chunk_size_hex%%[^0-9a-fA-F]*}))
                  [ \"\$chunk_size\" -eq 0 ] && break
                  dd bs=1 count=\"\$chunk_size\" <&3 >> \"$output\" 2>/dev/null
                  IFS= read -r crlf <&3
                done
              else
                # Read until connection closes
                cat <&3 > \"$output\"
              fi
              
              exec 3<&-
              exec 3>&-
            " 2>/dev/null; then
              if [ -f "$output" ] && [ -s "$output" ]; then
                return 0
              else
                echo "Downloaded file is empty"
                return 1
              fi
            else
              return 1
            fi
          else
            return 1
          fi
        }
        
        # Check if URL is HTTPS (bash HTTP downloader can't handle HTTPS)
        if [[ "$PYTHON_URL" =~ ^https:// ]]; then
          echo "ERROR: HTTPS URLs require TLS support"
          echo "The container needs one of: curl, wget, or busybox wget (for HTTPS)"
          echo "Bash HTTP downloader only supports HTTP (not HTTPS)"
          echo "GitHub releases use HTTPS, so bash HTTP downloader cannot download them"
          DOWNLOAD_SUCCESS=false
        else
          # Try HTTP download (if URL is already HTTP)
          if bash_http_download "$PYTHON_URL" python.tar.gz; then
            if [ -f python.tar.gz ] && [ -s python.tar.gz ]; then
              DOWNLOAD_SUCCESS=true
              echo "Bash HTTP download complete"
            else
              echo "Downloaded file is empty or missing"
              DOWNLOAD_SUCCESS=false
            fi
          else
            echo "Bash HTTP download failed"
            DOWNLOAD_SUCCESS=false
          fi
        fi
      fi
    fi
    
    # Process downloaded file
    if [ "$DOWNLOAD_SUCCESS" = true ]; then
      echo "Download complete. Checking file..."
      if [ -f python.tar.gz ] && [ -s python.tar.gz ]; then
        echo "Extracting Python..."
        if command -v tar >/dev/null 2>&1 && tar -xzf python.tar.gz 2>&1; then
          PYTHON_BIN=$(find . -name python3 -type f -executable 2>/dev/null | head -1)
          if [ -n "$PYTHON_BIN" ] && [ -f "$PYTHON_BIN" ]; then
            echo "Testing Python binary: $PYTHON_BIN"
            if "$PYTHON_BIN" --version 2>&1 | grep -q Python; then
              PYTHON_DIR=$(cd "$(dirname "$PYTHON_BIN")" && pwd)
              mkdir -p /workspace/bin
              cp "$PYTHON_BIN" /workspace/bin/python3 2>/dev/null || true
              cp "$PYTHON_BIN" /workspace/bin/python 2>/dev/null || true
              chmod +x /workspace/bin/python3 /workspace/bin/python 2>/dev/null || true
              export PATH=/workspace/bin:$PYTHON_DIR:$PATH
              export PYTHONPATH=$PYTHON_DIR
              PYTHON_CMD='/workspace/bin/python3'
              PYTHON_WORKING=true
              INSTALL_SUCCESS=true
              echo "Python binary installed successfully"
            else
              echo "Python binary found but --version test failed"
            fi
          else
            echo "Python binary not found after extraction"
          fi
        else
          echo "Failed to extract Python archive"
        fi
      else
        echo "Downloaded file is missing or empty"
      fi
    else
      echo "ERROR: All download methods failed"
      echo "The container needs one of: curl, wget, bash (for HTTP downloader), or busybox wget"
      INSTALL_SUCCESS=false
    fi
  else
    echo "ERROR: No download method available"
    echo "The container needs one of: curl, wget, or bash (for HTTP downloader)"
    INSTALL_SUCCESS=false
  fi
  
  # Final verification
  if [ "$PYTHON_WORKING" = false ]; then
    echo "ERROR: Failed to install Python. Please use a Docker image that includes Python 3."
    exit 1
  fi
fi

# Verify Python is working
if [ -z "$PYTHON_CMD" ] || ! "$PYTHON_CMD" --version 2>&1 | grep -q "Python"; then
  echo "ERROR: Python installation verification failed"
  exit 1
fi

echo "Python found: $PYTHON_CMD"
"$PYTHON_CMD" --version

# Step 3: Detect Jupyter (check system-wide first, then workspace)
# SECURITY/EFFICIENCY: Use pre-installed Jupyter if available (avoids re-installation)
# This is more efficient and respects the image's existing setup
# EDGE CASE HANDLING:
# - Containers with classic notebook: Use it directly (preferred)
# - Containers with JupyterLab only: Use JupyterLab but configure it for classic notebook interface
# - Containers with both: Prefer classic notebook
# - Containers with neither: Install classic notebook
JUPYTER_CMD=''
JUPYTER_WORKING=false
JUPYTER_TYPE=''  # 'notebook' (classic) or 'lab' (JupyterLab)

# Check system-wide first (many images have Jupyter pre-installed)
# Priority 1: Classic notebook (preferred - direct classic interface)
if command -v jupyter >/dev/null 2>&1; then
  if jupyter --version >/dev/null 2>&1; then
    if jupyter notebook --version >/dev/null 2>&1; then
      JUPYTER_CMD='jupyter'
      JUPYTER_TYPE='notebook'
      JUPYTER_WORKING=true
      echo "Using pre-installed classic Jupyter Notebook from system"
    # Priority 2: JupyterLab (can serve classic notebook interface via /tree)
    elif jupyter lab --version >/dev/null 2>&1; then
      JUPYTER_CMD='jupyter'
      JUPYTER_TYPE='lab'
      JUPYTER_WORKING=true
      echo "Using pre-installed JupyterLab from system (will configure for classic notebook interface)"
    fi
  fi
fi

# Check our workspace installation as fallback (if we installed it previously)
if [ "$JUPYTER_WORKING" = false ] && [ -f /workspace/.jupyter-packages/bin/jupyter ]; then
  if /workspace/.jupyter-packages/bin/jupyter --version >/dev/null 2>&1; then
    # Priority 1: Classic notebook
    if /workspace/.jupyter-packages/bin/jupyter notebook --version >/dev/null 2>&1; then
      JUPYTER_CMD='/workspace/.jupyter-packages/bin/jupyter'
      JUPYTER_TYPE='notebook'
      JUPYTER_WORKING=true
      echo "Using previously installed classic Jupyter Notebook from workspace"
    # Priority 2: JupyterLab
    elif /workspace/.jupyter-packages/bin/jupyter lab --version >/dev/null 2>&1; then
      JUPYTER_CMD='/workspace/.jupyter-packages/bin/jupyter'
      JUPYTER_TYPE='lab'
      JUPYTER_WORKING=true
      echo "Using previously installed JupyterLab from workspace (will configure for classic notebook interface)"
    fi
  fi
fi

# Step 4: Install Jupyter ONLY if not found (optimization: avoid unnecessary installation)
# Only install if Jupyter is completely missing
if [ "$JUPYTER_WORKING" = false ]; then
    echo "Installing Jupyter to /workspace/.jupyter-packages..."
    echo "Note: Installation requires ~1GB memory. Using optimized pip flags to minimize usage."
    
    export PATH=/workspace/bin:$PATH
    export PYTHONPATH=/workspace/.jupyter-packages
    
    # EFFICIENCY: Optimized installation flags to reduce memory usage
    # --no-cache-dir: Avoids storing pip cache (saves ~200-300MB)
    # --no-deps: Install without dependencies first (reduces parallel compilation)
    # But actually, we need deps, so we install together but with --no-cache-dir
    INSTALL_LOG=/workspace/jupyter-install.log
    
    # Try python -m pip first, then pip3, then pip
    if "$PYTHON_CMD" -m pip --version >/dev/null 2>&1; then
      echo "Installing Jupyter (this may take 2-5 minutes, using ~1GB memory peak)..."
      # Install notebook==6.5.6 (classic Jupyter Notebook interface only)
      # CRITICAL: Use notebook 6.5.6 (last stable version without JupyterLab dependency)
      # This ensures classic notebook only, avoiding JupyterLab schema loading errors
      # notebook 7.x includes JupyterLab as dependency, causing schema path issues
      # 'notebook' includes 'jupyter' as a dependency, so we get both
      # OPTIMIZATION: --no-cache-dir reduces memory usage by ~200-300MB
      # Memory usage: ~800MB-1GB peak (with --no-cache-dir), vs ~1.2-1.5GB without
      if "$PYTHON_CMD" -m pip install --target /workspace/.jupyter-packages --no-cache-dir "notebook==6.5.6" 2>&1 | tee "$INSTALL_LOG"; then
        echo "Jupyter installation completed successfully"
      else
        echo "Jupyter installation failed. Checking logs..."
        cat "$INSTALL_LOG" 2>/dev/null || true
        echo ""
        echo "TROUBLESHOOTING:"
        echo "  - If you see 'Killed': Container ran out of memory (need 1.5GB+ allocated)"
        echo "  - Try using an image with Jupyter pre-installed (e.g., jupyter/scipy-notebook)"
        echo "  - Or increase container memory limit to 1.5GB minimum"
        exit 1
      fi
    elif command -v pip3 >/dev/null 2>&1; then
      echo "Installing Jupyter using pip3 (this may take 2-5 minutes, using ~1GB memory peak)..."
      # Install notebook==6.5.6 (classic Jupyter Notebook interface only)
      # CRITICAL: Use notebook 6.5.6 to avoid JupyterLab dependency and schema issues
      if pip3 install --target /workspace/.jupyter-packages --no-cache-dir "notebook==6.5.6" 2>&1 | tee "$INSTALL_LOG"; then
        echo "Jupyter installation completed successfully"
      else
        echo "Jupyter installation failed. Checking logs..."
        cat "$INSTALL_LOG" 2>/dev/null || true
        echo ""
        echo "TROUBLESHOOTING: See installation troubleshooting guide above"
        exit 1
      fi
    elif command -v pip >/dev/null 2>&1; then
      echo "Installing Jupyter using pip (this may take 2-5 minutes, using ~1GB memory peak)..."
      # Install notebook==6.5.6 (classic Jupyter Notebook interface only)
      # CRITICAL: Use notebook 6.5.6 to avoid JupyterLab dependency and schema issues
      if pip install --target /workspace/.jupyter-packages --no-cache-dir "notebook==6.5.6" 2>&1 | tee "$INSTALL_LOG"; then
        echo "Jupyter installation completed successfully"
      else
        echo "Jupyter installation failed. Checking logs..."
        cat "$INSTALL_LOG" 2>/dev/null || true
        echo ""
        echo "TROUBLESHOOTING: See installation troubleshooting guide above"
        exit 1
      fi
    else
      echo "ERROR: pip not found. Cannot install Jupyter."
      exit 1
    fi
  
  # Verify installation
  # We installed 'notebook' package, so classic notebook should be available
  if [ -f /workspace/.jupyter-packages/bin/jupyter ]; then
    if /workspace/.jupyter-packages/bin/jupyter --version >/dev/null 2>&1; then
      if /workspace/.jupyter-packages/bin/jupyter notebook --version >/dev/null 2>&1; then
        JUPYTER_CMD='/workspace/.jupyter-packages/bin/jupyter'
        JUPYTER_TYPE='notebook'
        JUPYTER_WORKING=true
      fi
    fi
  fi
  
  if [ "$JUPYTER_WORKING" = false ]; then
    echo "ERROR: Jupyter installation failed"
    exit 1
  fi
fi

echo "Jupyter found: $JUPYTER_CMD"

# Step 5: Create/update Jupyter configuration (always overwrite for consistency)
# CRITICAL: Set runtime_dir to /workspace (writable) instead of /root/.local (readonly)
# Jupyter needs multiple directories - all must be in writable location
mkdir -p /workspace/.jupyter/runtime || true
mkdir -p /workspace/.jupyter/nbsignatures || true  # For notebook signatures
chmod -R 755 /workspace/.jupyter || true  # Ensure proper permissions

# Create configuration file based on Jupyter type
# EDGE CASE: Different config needed for classic notebook vs JupyterLab
if [ "$JUPYTER_TYPE" = 'lab' ]; then
  # JupyterLab configuration: Configure to serve classic notebook interface
  cat > /workspace/.jupyter/jupyter_lab_config.py << 'JUPYTER_CONFIG_EOF'
# JupyterLab configuration - configured to serve classic notebook interface
# This allows containers with only JupyterLab to work with our system

# ServerApp (new API) - modern Jupyter configuration
c.ServerApp.ip = '0.0.0.0'
c.ServerApp.port = 8888
c.ServerApp.open_browser = False
c.ServerApp.allow_root = True
c.ServerApp.root_dir = '/workspace'
# CRITICAL: Force classic notebook interface via /tree endpoint
# JupyterLab can serve classic notebook, but we need to explicitly set this
c.ServerApp.default_url = '/tree'

# Legacy LabApp (for JupyterLab-specific settings)
c.LabApp.ip = '0.0.0.0'
c.LabApp.port = 8888
c.LabApp.open_browser = False
c.LabApp.allow_root = True
# Force classic notebook interface
c.LabApp.default_url = '/tree'

# NOTE: runtime_dir and data_dir are NOT ServerApp config options
# They are set via environment variables (JUPYTER_RUNTIME_DIR, JUPYTER_DATA_DIR)
# which we set in the startup script
JUPYTER_CONFIG_EOF

  # Also create notebook config for compatibility
  cat > /workspace/.jupyter/jupyter_notebook_config.py << 'JUPYTER_CONFIG_EOF'
# Classic notebook configuration (for JupyterLab compatibility)
c.ServerApp.ip = '0.0.0.0'
c.ServerApp.port = 8888
c.ServerApp.open_browser = False
c.ServerApp.allow_root = True
c.ServerApp.root_dir = '/workspace'
c.ServerApp.default_url = '/tree'
c.NotebookApp.ip = '0.0.0.0'
c.NotebookApp.port = 8888
c.NotebookApp.open_browser = False
c.NotebookApp.allow_root = True
c.NotebookApp.notebook_dir = '/workspace'
c.NotebookApp.default_url = '/tree'
JUPYTER_CONFIG_EOF
else
  # Classic notebook configuration (preferred)
  cat > /workspace/.jupyter/jupyter_notebook_config.py << 'JUPYTER_CONFIG_EOF'
# CRITICAL: Force classic Jupyter Notebook interface (not JupyterLab)
# This ensures compatibility with both pre-installed and newly installed Jupyter

# ServerApp (new API) - modern Jupyter configuration
c.ServerApp.ip = '0.0.0.0'
c.ServerApp.port = 8888
c.ServerApp.open_browser = False
c.ServerApp.allow_root = True
c.ServerApp.root_dir = '/workspace'
# Force classic notebook interface (not JupyterLab)
c.ServerApp.default_url = '/tree'

# Legacy NotebookApp (for older Jupyter versions and compatibility)
c.NotebookApp.ip = '0.0.0.0'
c.NotebookApp.port = 8888
c.NotebookApp.open_browser = False
c.NotebookApp.allow_root = True
c.NotebookApp.notebook_dir = '/workspace'
# Force classic notebook interface
c.NotebookApp.default_url = '/tree'

# Disable JupyterLab extensions to avoid schema loading errors
# This ensures we use classic notebook interface only
c.ServerApp.jpserver_extensions = {}
c.NotebookApp.nbserver_extensions = {}

# NOTE: runtime_dir and data_dir are NOT ServerApp config options
# They are set via environment variables (JUPYTER_RUNTIME_DIR, JUPYTER_DATA_DIR)
# which we set in the startup script
JUPYTER_CONFIG_EOF
fi

# Verify config file was created successfully
if [ "$JUPYTER_TYPE" = 'lab' ]; then
  if [ ! -f /workspace/.jupyter/jupyter_lab_config.py ]; then
    echo "ERROR: Failed to create JupyterLab configuration file"
    exit 1
  fi
  if [ ! -f /workspace/.jupyter/jupyter_notebook_config.py ]; then
    echo "ERROR: Failed to create Jupyter Notebook compatibility configuration file"
    exit 1
  fi
else
  if [ ! -f /workspace/.jupyter/jupyter_notebook_config.py ]; then
    echo "ERROR: Failed to create Jupyter Notebook configuration file"
    exit 1
  fi
fi

# Step 6: Check if Jupyter is already running
# Check if port 8888 is listening (most reliable indicator)
JUPYTER_RUNNING=false

# Check port 8888 using multiple methods
if command -v netstat >/dev/null 2>&1; then
  if netstat -tlnp 2>/dev/null | grep -q ':8888'; then
    JUPYTER_RUNNING=true
  fi
elif command -v ss >/dev/null 2>&1; then
  if ss -tlnp 2>/dev/null | grep -q ':8888'; then
    JUPYTER_RUNNING=true
  fi
elif command -v python3 >/dev/null 2>&1; then
  # Direct socket connection test
  if python3 -c "import socket; s=socket.socket(); s.settimeout(0.5); result=s.connect_ex(('127.0.0.1', 8888)); s.close(); exit(0 if result == 0 else 1)" 2>/dev/null; then
    JUPYTER_RUNNING=true
  fi
fi

# Step 7: Start Jupyter if not running
if [ "$JUPYTER_RUNNING" = false ]; then
  echo "Starting Jupyter Notebook server..."
  
  # Kill any existing Jupyter processes on port 8888 (cleanup)
  # Also check if port is already in use by another process
  PORT_IN_USE=false
  if command -v netstat >/dev/null 2>&1; then
    if netstat -tlnp 2>/dev/null | grep -q ':8888'; then
      PORT_IN_USE=true
    fi
  elif command -v ss >/dev/null 2>&1; then
    if ss -tlnp 2>/dev/null | grep -q ':8888'; then
      PORT_IN_USE=true
    fi
  fi
  
  if [ "$PORT_IN_USE" = true ]; then
    echo "Port 8888 is already in use, attempting to free it..."
    # Try to kill process on port 8888
    if command -v fuser >/dev/null 2>&1; then
      fuser -k 8888/tcp >/dev/null 2>&1 || true
      sleep 2
    fi
    # Verify port is free now
    PORT_STILL_IN_USE=false
    if command -v netstat >/dev/null 2>&1; then
      if netstat -tlnp 2>/dev/null | grep -q ':8888'; then
        PORT_STILL_IN_USE=true
      fi
    elif command -v ss >/dev/null 2>&1; then
      if ss -tlnp 2>/dev/null | grep -q ':8888'; then
        PORT_STILL_IN_USE=true
      fi
    fi
    if [ "$PORT_STILL_IN_USE" = true ]; then
      echo "WARNING: Port 8888 is still in use after cleanup attempt"
      echo "This may cause Jupyter startup to fail. Continuing anyway..."
    fi
  fi
  
  # CRITICAL: Set environment variables for Jupyter to find packages
  # For pre-installed Jupyter: system PATH is first (uses system Jupyter)
  # For workspace-installed Jupyter: workspace PATH is first (uses workspace Jupyter)
  # This ensures we use the correct Jupyter based on what's available
  if [ "$JUPYTER_CMD" = 'jupyter' ]; then
    # Pre-installed Jupyter: system PATH first (system Jupyter is in system PATH)
    # Add workspace paths for any additional packages we might need
    export PATH=/workspace/bin:/workspace/.jupyter-packages/bin:$PATH
  else
    # Workspace-installed Jupyter: workspace PATH first (workspace Jupyter is in workspace PATH)
    # System PATH comes after, in case we need system tools
    export PATH=/workspace/bin:/workspace/.jupyter-packages/bin:$PATH
  fi
  export PYTHONPATH=/workspace/.jupyter-packages
  # Set Jupyter data/runtime directories to writable locations
  export JUPYTER_DATA_DIR=/workspace/.jupyter
  export JUPYTER_RUNTIME_DIR=/workspace/.jupyter/runtime
  export XDG_RUNTIME_DIR=/workspace/.jupyter/runtime  # Some packages use this
  
  # Start Jupyter in background (Vast.ai style: simple background process)
  # EDGE CASE HANDLING: Use appropriate command based on Jupyter type
  echo "Starting Jupyter server in background..."
  echo "Environment: PATH=$PATH, PYTHONPATH=$PYTHONPATH"
  echo "Using Jupyter command: $JUPYTER_CMD (type: $JUPYTER_TYPE)"
  
  if [ "$JUPYTER_TYPE" = 'lab' ]; then
    # JupyterLab: Use 'jupyter lab' but configure it to serve classic notebook interface
    # The config file sets default_url='/tree' which forces classic notebook
    echo "Starting JupyterLab (configured for classic notebook interface)..."
    "$JUPYTER_CMD" lab \
      --ip=0.0.0.0 \
      --port=8888 \
      --no-browser \
      --allow-root \
      --notebook-dir=/workspace \
      --ServerApp.default_url='/tree' \
      --LabApp.default_url='/tree' \
      --config=/workspace/.jupyter/jupyter_lab_config.py \
      > /workspace/jupyter.log 2>&1 &
  else
    # Classic notebook: Use 'jupyter notebook' directly
    echo "Starting classic Jupyter Notebook..."
    "$JUPYTER_CMD" notebook \
      --ip=0.0.0.0 \
      --port=8888 \
      --no-browser \
      --allow-root \
      --notebook-dir=/workspace \
      --NotebookApp.default_url='/tree' \
      --config=/workspace/.jupyter/jupyter_notebook_config.py \
      > /workspace/jupyter.log 2>&1 &
  fi
  
  STARTER_PID=$!
  echo "Jupyter starter command launched (starter PID: $STARTER_PID)"
  
  # Wait for Jupyter to start and bind to port 8888
  # CRITICAL: We don't trust the starter PID - Jupyter may fork
  # We will find the actual server PID by checking port 8888
  echo "Waiting for Jupyter to initialize and bind to port 8888..."
  
  MAX_WAIT=30
  WAIT_COUNT=0
  PORT_READY=false
  
  while [ $WAIT_COUNT -lt $MAX_WAIT ]; do
    # Check if port 8888 is listening (most reliable indicator)
    # Try multiple methods to ensure we catch it
    PORT_FOUND=false
    
    # Method 1: netstat
    if command -v netstat >/dev/null 2>&1; then
      if netstat -tlnp 2>/dev/null | grep -q ':8888'; then
        PORT_FOUND=true
      fi
    fi
    
    # Method 2: ss
    if [ "$PORT_FOUND" = false ] && command -v ss >/dev/null 2>&1; then
      if ss -tlnp 2>/dev/null | grep -q ':8888'; then
        PORT_FOUND=true
      fi
    fi
    
    # Method 3: Direct socket connection test (most reliable - tests actual connectivity)
    if [ "$PORT_FOUND" = false ] && command -v python3 >/dev/null 2>&1; then
      # Test socket connection - connect_ex returns 0 on success, non-zero on failure
      if python3 -c "import socket; s=socket.socket(); s.settimeout(0.5); result=s.connect_ex(('127.0.0.1', 8888)); s.close(); exit(0 if result == 0 else 1)" 2>/dev/null; then
        PORT_FOUND=true
        echo "Port 8888 confirmed via socket connection test"
      fi
    fi
    
    # Method 4: Check Jupyter logs for startup success messages (catches early startup)
    if [ "$PORT_FOUND" = false ] && [ -f /workspace/jupyter.log ]; then
      # Check for multiple success patterns in logs
      if grep -q "Jupyter Server.*is running at" /workspace/jupyter.log 2>/dev/null || \
         grep -q "Jupyter Server.*is running at:" /workspace/jupyter.log 2>/dev/null || \
         grep -q "http://.*:8888" /workspace/jupyter.log 2>/dev/null || \
         grep -q "Serving notebooks from local directory" /workspace/jupyter.log 2>/dev/null; then
        PORT_FOUND=true
        echo "Port 8888 confirmed via Jupyter log message"
      fi
    fi
    
    # Method 5: Try python connection test with PYTHON_CMD if python3 not available
    if [ "$PORT_FOUND" = false ] && [ -n "$PYTHON_CMD" ] && [ "$PYTHON_CMD" != "python3" ]; then
      if "$PYTHON_CMD" -c "import socket; s=socket.socket(); s.settimeout(0.5); result=s.connect_ex(('127.0.0.1', 8888)); s.close(); exit(0 if result == 0 else 1)" 2>/dev/null; then
        PORT_FOUND=true
        echo "Port 8888 confirmed via socket connection test (using $PYTHON_CMD)"
      fi
    fi
    
    if [ "$PORT_FOUND" = true ]; then
      PORT_READY=true
      break
    fi
    
    # Also check if process crashed (check logs for fatal errors)
    # Be specific: only match actual errors, not warnings or info messages
    if [ -f /workspace/jupyter.log ]; then
      # Check for fatal errors (not warnings which start with [W])
      if grep -E "^(Traceback|Exception|Fatal|CRITICAL|^Error:)" /workspace/jupyter.log 2>/dev/null | grep -v "^\[W" >/dev/null 2>&1; then
        echo "ERROR: Jupyter startup error detected in logs"
        cat /workspace/jupyter.log 2>/dev/null || true
        exit 1
      fi
      # Also check if process exited (empty log after startup attempts)
      if [ -s /workspace/jupyter.log ] && ! ps -p "$STARTER_PID" >/dev/null 2>&1; then
        # Starter process exited - check if it was a clean exit or error
        if tail -5 /workspace/jupyter.log 2>/dev/null | grep -q "exit\|died\|killed"; then
          echo "ERROR: Jupyter starter process exited unexpectedly"
          cat /workspace/jupyter.log 2>/dev/null || true
          exit 1
        fi
      fi
    fi
    
    sleep 1
    WAIT_COUNT=$((WAIT_COUNT + 1))
  done
  
  if [ "$PORT_READY" = false ]; then
    echo "ERROR: Jupyter did not bind to port 8888 within $MAX_WAIT seconds"
    echo "Checking Jupyter logs..."
    cat /workspace/jupyter.log 2>/dev/null || true
    exit 1
  fi
  
  # Port 8888 is confirmed listening - Jupyter is running!
  # We don't need PID tracking - port listening is proof enough
  echo "Jupyter Notebook started successfully on port 8888"
  echo "Jupyter log location: /workspace/jupyter.log"
else
  echo "Jupyter is already running on port 8888"
fi

# Step 8: Signal that Jupyter is ready
# Write a ready file that the host can check to confirm Jupyter is fully initialized
# This file contains the timestamp and confirms both port and token are ready
READY_FILE="/workspace/.jupyter-ready"
if [ -f /workspace/jupyter.log ] && grep -qE '[?&]token=[a-fA-F0-9]{32,}|http://[^[:space:]]+:8888/\\?token=[a-fA-F0-9]{32,}|[?&]token=[a-zA-Z0-9]{16,}' /workspace/jupyter.log 2>/dev/null; then
  echo "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$READY_FILE"
  echo "Jupyter ready signal written to $READY_FILE"
else
  echo "Warning: Token not found in log yet, ready file not created"
fi

# Step 9: Keep container alive
# Port 8888 is confirmed listening - Jupyter is running successfully
# Keep container alive so Jupyter continues to run
echo "Container ready. Jupyter Notebook is running on port 8888."
echo "Container will stay alive to keep Jupyter running."
tail -f /dev/null
"#.to_string()
    }

    /// Verify that Jupyter is running in the container
    /// Uses a ready file check (fastest) with exponential backoff, falling back to port/token checks
    pub async fn verify_jupyter_running(
        &self,
        container_id: &str,
        rental_id: &str,
        progress_tx: &mpsc::UnboundedSender<ProgressUpdate>,
    ) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        use bollard::exec::{CreateExecOptions, StartExecOptions, StartExecResults};

        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "jupyter_verify".to_string(),
            message: "Verifying Jupyter Notebook is fully initialized...".to_string(),
            progress: Some(0.95),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Smart verification with exponential backoff
        // Maximum timeout: 10 minutes, but with intelligent polling
        let start_time = std::time::Instant::now();
        let max_duration = std::time::Duration::from_secs(600); // 10 minutes
        let mut attempt = 0;
        let mut delay_secs = 2; // Start with 2 seconds
        let max_delay_secs = 10; // Cap at 10 seconds between checks

        while start_time.elapsed() < max_duration {
            attempt += 1;

            // Check 1: Ready file (fastest and most reliable - written by entrypoint script)
            let check_ready_file_cmd = vec![
                "sh".to_string(),
                "-c".to_string(),
                "if [ -f /workspace/.jupyter-ready ]; then echo 'READY_FILE_EXISTS'; else echo 'READY_FILE_NOT_FOUND'; fi".to_string(),
            ];

            let exec_opts = CreateExecOptions {
                cmd: Some(check_ready_file_cmd),
                attach_stdout: Some(true),
                attach_stderr: Some(true),
                ..Default::default()
            };

            let exec_result = self.docker.create_exec(container_id, exec_opts).await?;
            let exec_id = exec_result.id;
            let start_opts = StartExecOptions {
                detach: false,
                ..Default::default()
            };

            let start_result = self.docker.start_exec(&exec_id, Some(start_opts)).await?;
            let mut ready_output = String::new();

            if let StartExecResults::Attached { mut output, .. } = start_result {
                while let Some(result) = output.next().await {
                    match result {
                        Ok(LogOutput::StdOut { message }) | Ok(LogOutput::StdErr { message }) => {
                            ready_output.push_str(&String::from_utf8_lossy(&message));
                        }
                        _ => {}
                    }
                }
            }

            if ready_output.contains("READY_FILE_EXISTS") {
                // Ready file exists - Jupyter is confirmed ready!
                eprintln!("[JUPYTER_VERIFY] Jupyter ready file found (attempt {}, elapsed: {:.1}s)", 
                    attempt, start_time.elapsed().as_secs_f64());
                return Ok(true);
            }

            // Ready file not found yet - fall back to port/token checks for backward compatibility
            // Check port 8888 is listening
            let check_port_cmd = vec![
                "sh".to_string(),
                "-c".to_string(),
                "export PATH=/workspace/bin:/workspace/.jupyter-packages/bin:$PATH && \
                 if (command -v python3 >/dev/null 2>&1 && python3 -c \"import socket; s=socket.socket(); s.settimeout(1); result=s.connect_ex(('127.0.0.1', 8888)); s.close(); exit(0 if result == 0 else 1)\" 2>&1) || \
                    (command -v python >/dev/null 2>&1 && python -c \"import socket; s=socket.socket(); s.settimeout(1); result=s.connect_ex(('127.0.0.1', 8888)); s.close(); exit(0 if result == 0 else 1)\" 2>&1) || \
                    (netstat -tlnp 2>/dev/null | grep -q ':8888') || \
                    (ss -tlnp 2>/dev/null | grep -q ':8888'); then \
                   echo 'PORT_LISTENING'; \
                 else \
                   echo 'PORT_NOT_LISTENING'; \
                 fi".to_string(),
            ];

            let exec_opts = CreateExecOptions {
                cmd: Some(check_port_cmd),
                attach_stdout: Some(true),
                attach_stderr: Some(true),
                ..Default::default()
            };

            let exec_result = self.docker.create_exec(container_id, exec_opts).await?;
            let exec_id = exec_result.id;
            let start_result = self.docker.start_exec(&exec_id, Some(start_opts)).await?;
            let mut port_output = String::new();

            if let StartExecResults::Attached { mut output, .. } = start_result {
                while let Some(result) = output.next().await {
                    match result {
                        Ok(LogOutput::StdOut { message }) | Ok(LogOutput::StdErr { message }) => {
                            port_output.push_str(&String::from_utf8_lossy(&message));
                        }
                        _ => {}
                    }
                }
            }

            let port_listening = port_output.contains("PORT_LISTENING");

            if port_listening {
                // Port is listening - check for token in log file
                let check_token_cmd = vec![
                    "sh".to_string(),
                    "-c".to_string(),
                    "if [ -f /workspace/jupyter.log ]; then \
                       if grep -qE '[?&]token=[a-fA-F0-9]{32,}' /workspace/jupyter.log 2>/dev/null || \
                          grep -qE 'http://[^[:space:]]+:8888/\\?token=[a-fA-F0-9]{32,}' /workspace/jupyter.log 2>/dev/null || \
                          grep -qE '[?&]token=[a-zA-Z0-9]{16,}' /workspace/jupyter.log 2>/dev/null; then \
                         echo 'TOKEN_FOUND'; \
                       else \
                         echo 'TOKEN_NOT_FOUND'; \
                       fi; \
                     else \
                       echo 'LOG_NOT_FOUND'; \
                     fi".to_string(),
                ];

                let exec_opts = CreateExecOptions {
                    cmd: Some(check_token_cmd),
                    attach_stdout: Some(true),
                    attach_stderr: Some(true),
                    ..Default::default()
                };

                let exec_result = self.docker.create_exec(container_id, exec_opts).await?;
                let exec_id = exec_result.id;
                let start_result = self.docker.start_exec(&exec_id, Some(start_opts)).await?;
                let mut token_output = String::new();

                if let StartExecResults::Attached { mut output, .. } = start_result {
                    while let Some(result) = output.next().await {
                        match result {
                            Ok(LogOutput::StdOut { message }) | Ok(LogOutput::StdErr { message }) => {
                                token_output.push_str(&String::from_utf8_lossy(&message));
                            }
                            _ => {}
                        }
                    }
                }

                let token_found = token_output.contains("TOKEN_FOUND");

                if token_found {
                    // Both port and token confirmed - Jupyter is ready!
                    eprintln!("[JUPYTER_VERIFY] Jupyter fully initialized: port listening and token found (attempt {}, elapsed: {:.1}s)", 
                        attempt, start_time.elapsed().as_secs_f64());
                    return Ok(true);
                }
            }

            // Not ready yet - wait with exponential backoff
            let elapsed = start_time.elapsed();
            if elapsed < max_duration {
                eprintln!("[JUPYTER_VERIFY] Jupyter not ready yet (attempt {}, elapsed: {:.1}s, next check in {}s)...", 
                    attempt, elapsed.as_secs_f64(), delay_secs);
                tokio::time::sleep(tokio::time::Duration::from_secs(delay_secs)).await;
                
                // Exponential backoff: increase delay gradually, but cap at max_delay
                delay_secs = std::cmp::min(delay_secs + 1, max_delay_secs);
            }
        }

        // Timeout reached - check log for diagnostic information
        let elapsed_secs = start_time.elapsed().as_secs();
        eprintln!("[JUPYTER_VERIFY] Jupyter verification timeout after {} attempts ({} seconds)", attempt, elapsed_secs);
        
        let log_cmd = vec![
            "sh".to_string(),
            "-c".to_string(),
            "tail -50 /workspace/jupyter.log 2>&1 || echo 'LOG_NOT_FOUND'".to_string(),
        ];

        let exec_opts = CreateExecOptions {
            cmd: Some(log_cmd),
            attach_stdout: Some(true),
            attach_stderr: Some(true),
            ..Default::default()
        };

        if let Ok(exec_result) = self.docker.create_exec(container_id, exec_opts).await {
            let exec_id = exec_result.id;
            let start_opts = StartExecOptions {
                detach: false,
                ..Default::default()
            };
            let start_result = self.docker.start_exec(&exec_id, Some(start_opts)).await.ok();
            if let Some(StartExecResults::Attached { mut output, .. }) = start_result {
                let mut log_output = String::new();
                while let Some(result) = output.next().await {
                    match result {
                        Ok(LogOutput::StdOut { message }) | Ok(LogOutput::StdErr { message }) => {
                            log_output.push_str(&String::from_utf8_lossy(&message));
                        }
                        _ => {}
                    }
                }
                eprintln!("[JUPYTER_VERIFY] Diagnostic log output: {}", log_output.trim());
            }
        }

        eprintln!("[JUPYTER_VERIFY] Jupyter Notebook failed to initialize within the expected timeframe");
        Ok(false)
    }

    /// Extract Jupyter token from container logs
    /// Jupyter logs contain a line like: "http://127.0.0.1:8888/?token=abc123def456..." or "?token=abc123def456"
    /// Jupyter tokens are typically hexadecimal (a-f0-9) but can also be alphanumeric
    pub async fn extract_jupyter_token(
        &self,
        container_id: &str,
        rental_id: &str,
        progress_tx: &mpsc::UnboundedSender<ProgressUpdate>,
    ) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "extracting_token".to_string(),
            message: "Extracting Jupyter token from container logs...".to_string(),
            progress: Some(0.96),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Extract token (verify_jupyter_running already confirmed token exists in log)
        // Keep minimal retry as safety net
        let max_attempts = 3;
        for attempt in 1..=max_attempts {
            // Read Jupyter log file
            let log_cmd = vec![
                "sh".to_string(),
                "-c".to_string(),
                "cat /workspace/jupyter.log 2>&1 || echo 'LOG_NOT_FOUND'".to_string(),
            ];

            let exec_opts = CreateExecOptions {
                cmd: Some(log_cmd),
                attach_stdout: Some(true),
                attach_stderr: Some(true),
                ..Default::default()
            };

            let exec_result = self.docker.create_exec(container_id, exec_opts).await?;
            let exec_id = exec_result.id;
            let start_opts = StartExecOptions {
                detach: false,
                ..Default::default()
            };

            let start_result = self.docker.start_exec(&exec_id, Some(start_opts)).await?;
            let mut log_output = String::new();

            if let StartExecResults::Attached { mut output, .. } = start_result {
                while let Some(result) = output.next().await {
                    match result {
                        Ok(LogOutput::StdOut { message }) | Ok(LogOutput::StdErr { message }) => {
                            log_output.push_str(&String::from_utf8_lossy(&message));
                        }
                        _ => {}
                    }
                }
            }

            // Check if log file was found
            if log_output.trim() == "LOG_NOT_FOUND" || log_output.trim().is_empty() {
                if attempt < max_attempts {
                    eprintln!("[JUPYTER_TOKEN] Log file not found, retrying (attempt {}/{})...", attempt, max_attempts);
                    tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
                    continue;
                } else {
                    return Err("Jupyter log file not found after multiple attempts".into());
                }
            }

            // Extract token using regex patterns
            // Jupyter tokens are typically hexadecimal (a-f0-9) but can be alphanumeric
            // Pattern 1: token= followed by hex/alphanumeric characters (most common)
            // Matches: "token=abc123def456" or "?token=abc123def456"
            let token_regex = Regex::new(r"(?i)[?&]token=([a-fA-F0-9]{32,})").map_err(|e| format!("Failed to compile regex: {}", e))?;
            
            if let Some(captures) = token_regex.captures(&log_output) {
                if let Some(token_match) = captures.get(1) {
                    let token = token_match.as_str().to_string();
                    eprintln!("[JUPYTER_TOKEN] Extracted token (attempt {}): {}...", attempt, &token[..token.len().min(8)]);
                    return Ok(token);
                }
            }

            // Pattern 2: Full URL pattern with token
            // Matches: "http://127.0.0.1:8888/?token=abc123def456" or "http://0.0.0.0:8888/?token=abc123def456"
            let url_regex = Regex::new(r"http://[^\s]+:8888/\?token=([a-fA-F0-9]{32,})").map_err(|e| format!("Failed to compile URL regex: {}", e))?;
            if let Some(captures) = url_regex.captures(&log_output) {
                if let Some(token_match) = captures.get(1) {
                    let token = token_match.as_str().to_string();
                    eprintln!("[JUPYTER_TOKEN] Extracted token from URL (attempt {}): {}...", attempt, &token[..token.len().min(8)]);
                    return Ok(token);
                }
            }

            // Pattern 3: Fallback - any alphanumeric token (for non-standard tokens)
            // Matches: "token=abc123def456" (any alphanumeric, minimum 16 chars)
            let fallback_regex = Regex::new(r"(?i)[?&]token=([a-zA-Z0-9]{16,})").map_err(|e| format!("Failed to compile fallback regex: {}", e))?;
            if let Some(captures) = fallback_regex.captures(&log_output) {
                if let Some(token_match) = captures.get(1) {
                    let token = token_match.as_str().to_string();
                    eprintln!("[JUPYTER_TOKEN] Extracted token using fallback pattern (attempt {}): {}...", attempt, &token[..token.len().min(8)]);
                    return Ok(token);
                }
            }

            // If token not found and we have more attempts, wait and retry
            if attempt < max_attempts {
                eprintln!("[JUPYTER_TOKEN] Token pattern not found in logs, retrying (attempt {}/{})...", attempt, max_attempts);
                tokio::time::sleep(tokio::time::Duration::from_secs(1)).await;
            } else {
                eprintln!("[JUPYTER_TOKEN] Failed to extract token after {} attempts. Log output (first 500 chars): {}", max_attempts, &log_output.chars().take(500).collect::<String>());
            }
        }

        Err("Failed to extract Jupyter token from logs after multiple attempts. Token pattern not found.".into())
    }

    pub async fn setup_rental_container(&self, image_name: &str, rental_id: &str, provider_token: &str, progress_tx: &mpsc::UnboundedSender<ProgressUpdate>) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        let container_name = format!("apxos_rental_{}", rental_id);

        // Check rental status before starting
        if !is_rental_active(provider_token, rental_id).await? {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "cancelled".to_string(),
                message: "Rental was cancelled before container setup could begin".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Rental was cancelled before container setup could begin".into());
        }

        // Check host port availability (8888)
        if !self.check_host_port_available(8888).await? {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: "Port 8888 is already in use on the host. Please free the port or stop the conflicting service.".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Port 8888 is already in use on the host".into());
        }

        // Check disk space (require at least 10GB free for image pull and container)
        if !self.check_disk_space(10.0).await? {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: "Insufficient disk space. At least 10GB free space is required.".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Insufficient disk space (requires at least 10GB free)".into());
        }

        // Check memory availability (require at least 2GB free for container)
        if !self.check_memory_available(2.0).await? {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: "Insufficient memory. At least 2GB free memory is required.".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Insufficient memory (requires at least 2GB free)".into());
        }

        // Pull image with cancellation support
        if let Err(e) = self.pull_image(image_name, rental_id, provider_token, progress_tx).await {
            // Check if it was cancelled
            if e.to_string().contains("cancelled") {
                return Err(e);
            }
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: format!("Failed to pull image {}: {}", image_name, e),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err(format!("Failed to pull image: {}", e).into());
        }

        // Check rental status after pull
        if !is_rental_active(provider_token, rental_id).await? {
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "cancelled".to_string(),
                message: "Rental was cancelled after image pull".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Rental was cancelled after image pull".into());
        }

        // Create container (with automatic cleanup of existing containers)
        let created_id = match self.create_container(image_name, &container_name, rental_id, progress_tx).await {
            Ok(id) => id,
            Err(e) => {
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "error".to_string(),
                    message: format!("Failed to create container: {}", e),
                    progress: None,
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
                return Err(format!("Failed to create container: {}", e).into());
            }
        };

        // Check rental status after container creation
        if !is_rental_active(provider_token, rental_id).await? {
            // Cleanup the created container
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "cancelled".to_string(),
                message: "Rental was cancelled after container creation".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Rental was cancelled after container creation".into());
        }

        // Start container (entrypoint script will install and start Jupyter)
        if let Err(e) = self.start_container(&created_id, rental_id, progress_tx).await {
            // Cleanup on failure
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: format!("Failed to start container: {}", e),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err(format!("Failed to start container: {}", e).into());
        }

        // Check rental status after container start
        if !is_rental_active(provider_token, rental_id).await? {
            // Cleanup the started container
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "cancelled".to_string(),
                message: "Rental was cancelled after container start".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Rental was cancelled after container start".into());
        }

        // Verify container is actually running
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "verifying".to_string(),
            message: format!("Verifying container {} is running...", container_name),
            progress: Some(0.85),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Wait for container to fully initialize
        tokio::time::sleep(tokio::time::Duration::from_secs(3)).await;

        let is_running = match self.verify_container_running(&created_id).await {
            Ok(running) => running,
            Err(e) => {
                // Cleanup on failure
                let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "error".to_string(),
                    message: format!("Failed to verify container: {}", e),
                    progress: None,
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
                return Err(format!("Failed to verify container: {}", e).into());
            }
        };
        
        if !is_running {
            // Cleanup on failure
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: format!("Container {} failed to start or exited immediately", container_name),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Container failed to start or exited immediately".into());
        }

        // Verify Jupyter is running
        let jupyter_running = match self.verify_jupyter_running(&created_id, rental_id, progress_tx).await {
            Ok(running) => running,
            Err(e) => {
                // Cleanup on failure
                let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "error".to_string(),
                    message: format!("Failed to verify Jupyter: {}", e),
                    progress: None,
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
                return Err(format!("Failed to verify Jupyter: {}", e).into());
            }
        };
        
        if !jupyter_running {
            // Cleanup on failure
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: "Jupyter Notebook failed to start. Check container logs for details.".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Jupyter Notebook failed to start".into());
        }

        // Extract Jupyter token and store it in the database
        // This is a required step - container setup is not complete until token is stored
        // Note: verify_jupyter_running already confirmed the token exists in the log file
        let jupyter_token = match self.extract_jupyter_token(&created_id, rental_id, progress_tx).await {
            Ok(token) => token,
            Err(e) => {
                // Cleanup on failure - token extraction is required for container setup to be complete
                let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "error".to_string(),
                    message: format!("Failed to extract Jupyter token: {}", e),
                    progress: None,
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
                return Err(format!("Failed to extract Jupyter token: {}", e).into());
            }
        };

        // Store token in database with retry logic - required for container setup to be complete
        use crate::rental::service::RentalService;
        let rental_service = RentalService::new();
        const MAX_TOKEN_STORAGE_RETRIES: u32 = 3;
        let mut delay = tokio::time::Duration::from_secs(1);
        let mut stored = false;
        
        for attempt in 1..=MAX_TOKEN_STORAGE_RETRIES {
            match rental_service.update_rental_jupyter_token(provider_token, rental_id, &jupyter_token).await {
                Ok(response) => {
                    if response.success {
                        eprintln!("[JUPYTER_TOKEN] Successfully stored Jupyter token in database (attempt {})", attempt);
                        stored = true;
                        break;
                    } else {
                        if attempt < MAX_TOKEN_STORAGE_RETRIES {
                            eprintln!("[JUPYTER_TOKEN] Failed to store token (attempt {}/{}): {:?}. Retrying...", attempt, MAX_TOKEN_STORAGE_RETRIES, response.message);
                            tokio::time::sleep(delay).await;
                            delay *= 2; // Exponential backoff
                        } else {
                            // Cleanup on final failure - token storage is required
                            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
                            let progress = ProgressUpdate {
                                rental_id: rental_id.to_string(),
                                stage: "error".to_string(),
                                message: format!("Failed to store Jupyter token in database after {} attempts: {:?}", MAX_TOKEN_STORAGE_RETRIES, response.message),
                                progress: None,
                                timestamp: chrono::Utc::now(),
                            };
                            let _ = progress_tx.send(progress);
                            return Err(format!("Failed to store Jupyter token in database after {} attempts: {:?}", MAX_TOKEN_STORAGE_RETRIES, response.message).into());
                        }
                    }
                }
                Err(e) => {
                    if attempt < MAX_TOKEN_STORAGE_RETRIES {
                        eprintln!("[JUPYTER_TOKEN] Failed to send token to backend (attempt {}/{}): {}. Retrying...", attempt, MAX_TOKEN_STORAGE_RETRIES, e);
                        tokio::time::sleep(delay).await;
                        delay *= 2; // Exponential backoff
                    } else {
                        // Cleanup on final failure - token storage is required
                        let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
                        let progress = ProgressUpdate {
                            rental_id: rental_id.to_string(),
                            stage: "error".to_string(),
                            message: format!("Failed to send token to backend after {} attempts: {}", MAX_TOKEN_STORAGE_RETRIES, e),
                            progress: None,
                            timestamp: chrono::Utc::now(),
                        };
                        let _ = progress_tx.send(progress);
                        return Err(format!("Failed to send token to backend after {} attempts: {}", MAX_TOKEN_STORAGE_RETRIES, e).into());
                    }
                }
            }
        }
        
        if !stored {
            // This should not happen, but handle it just in case
            let _ = self.cleanup_rental_container(&created_id, image_name, rental_id, progress_tx).await;
            let progress = ProgressUpdate {
                rental_id: rental_id.to_string(),
                stage: "error".to_string(),
                message: "Failed to store Jupyter token after all retry attempts".to_string(),
                progress: None,
                timestamp: chrono::Utc::now(),
            };
            let _ = progress_tx.send(progress);
            return Err("Failed to store Jupyter token after all retry attempts".into());
        }

        // Start FRP client to expose Jupyter via reverse proxy
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "frp_setup".to_string(),
            message: "Setting up FRP reverse proxy...".to_string(),
            progress: Some(0.85),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // TODO: Get backend server address from config or API
        // For now, use localhost:8080 (backend runs on same machine or accessible via localhost)
        // In production, this should come from environment variable or API configuration
        let backend_server = std::env::var("APXOS_BACKEND_URL")
            .unwrap_or_else(|_| "localhost".to_string());
        
        // Clone backend_server for later use
        let backend_server_clone = backend_server.clone();
        
        let frp_config = FrpClientConfig {
            server_addr: backend_server,
            server_port: 7000, // FRP control port
            rental_id: rental_id.to_string(),
            local_port: 8888, // Jupyter port
            subdomain: Some(rental_id.to_string()), // Use rental_id as subdomain
        };

        match self.frp_client.start_client(frp_config).await {
            Ok(status) => {
                eprintln!("[FRP_CLIENT] Started FRP client for rental {}: PID {:?}", rental_id, status.pid);
                
                // Construct FRP URL
                // For local testing: http://{rental_id}.localhost:7001
                // For production: http://{rental_id}.jupyter.apxos.com.tn:7001
                let is_local = backend_server_clone == "localhost" || backend_server_clone == "127.0.0.1";
                let frp_url = if is_local {
                    // Local testing: use localhost
                    format!("http://{}.localhost:7001", rental_id)
                } else {
                    // Production: use configured subdomain host
                    let subdomain_host = std::env::var("FRP_SUBDOMAIN_HOST")
                        .unwrap_or_else(|_| "jupyter.apxos.com.tn".to_string());
                    format!("http://{}.{}:7001", rental_id, subdomain_host)
                };
                
                // Report FRP URL to backend with retry logic
                let rental_service = RentalService::new();
                let mut retry_count = 0;
                const MAX_RETRIES: u32 = 3;
                let mut reported = false;
                
                while retry_count < MAX_RETRIES && !reported {
                    match rental_service.update_rental_frp_url(provider_token, rental_id, &frp_url).await {
                        Ok(response) => {
                            if response.success {
                                eprintln!("[FRP_CLIENT] Successfully reported FRP URL to backend: {}", frp_url);
                                reported = true;
                            } else {
                                eprintln!("[FRP_CLIENT] Warning: Failed to report FRP URL to backend (attempt {}/{}): {:?}", 
                                    retry_count + 1, MAX_RETRIES, response.message);
                                retry_count += 1;
                                if retry_count < MAX_RETRIES {
                                    // Exponential backoff: 1s, 2s, 4s
                                    let delay = 1u64 << retry_count;
                                    tokio::time::sleep(tokio::time::Duration::from_secs(delay)).await;
                                }
                            }
                        }
                        Err(e) => {
                            eprintln!("[FRP_CLIENT] Warning: Failed to send FRP URL to backend (attempt {}/{}): {}", 
                                retry_count + 1, MAX_RETRIES, e);
                            retry_count += 1;
                            if retry_count < MAX_RETRIES {
                                // Exponential backoff: 1s, 2s, 4s
                                let delay = 1u64 << retry_count;
                                tokio::time::sleep(tokio::time::Duration::from_secs(delay)).await;
                            }
                        }
                    }
                }
                
                if !reported {
                    eprintln!("[FRP_CLIENT] Error: Failed to report FRP URL after {} attempts. FRP is working but URL not stored in database.", MAX_RETRIES);
                    // Don't fail - FRP is still working, just URL not stored
                }
                
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "frp_ready".to_string(),
                    message: "FRP reverse proxy ready".to_string(),
                    progress: Some(0.9),
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
            }
            Err(e) => {
                eprintln!("[FRP_CLIENT] Warning: Failed to start FRP client for rental {}: {}", rental_id, e);
                // Don't fail container setup if FRP fails - Jupyter is still accessible locally
                let progress = ProgressUpdate {
                    rental_id: rental_id.to_string(),
                    stage: "frp_warning".to_string(),
                    message: format!("FRP reverse proxy setup failed (Jupyter still accessible locally): {}", e),
                    progress: Some(0.9),
                    timestamp: chrono::Utc::now(),
                };
                let _ = progress_tx.send(progress);
            }
        }

        // Send final "active" status
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "active".to_string(),
            message: format!("Container {} is ready! Jupyter Notebook is running on port 8888.", container_name),
            progress: Some(1.0),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);

        // Start log streaming in background
        let container_id_clone = created_id.clone();
        let rental_id_clone = rental_id.to_string();
        let progress_tx_clone = progress_tx.clone();
        let docker_clone = self.docker.clone();
        // Clone frp_client for the background task
        // FrpClientManager doesn't implement Clone, so we create a new one
        // This is safe because FrpClientManager just manages paths and doesn't hold state
        tokio::spawn(async move {
            // Create FrpClientManager in the spawned task
            // If it fails, we'll just log a warning and continue without it
            let frp_client_clone = match FrpClientManager::new() {
                Ok(client) => client,
                Err(e) => {
                    eprintln!("Warning: Failed to create FRP client manager for log streaming: {}", e);
                    // We can't create ContainerManager without frp_client, so skip log streaming
                    return;
                }
            };
            let temp_manager = ContainerManager { 
                docker: docker_clone,
                frp_client: frp_client_clone,
            };
            let _ = temp_manager.stream_logs(&container_id_clone, &rental_id_clone, &progress_tx_clone).await;
        });

        Ok(created_id)
    }

    pub async fn cleanup_rental_container(
        &self, 
        container_id: &str, 
        image_name: &str,
        rental_id: &str,
        progress_tx: &mpsc::UnboundedSender<ProgressUpdate>
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        eprintln!("Starting cleanup for container {} (image: {})", container_id, image_name);
        
        // Send progress: stopping
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "stopping".to_string(),
            message: "Stopping Container".to_string(),
            progress: Some(0.2),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);
        
        // Stop FRP client
        if let Err(e) = self.frp_client.stop_client(rental_id).await {
            eprintln!("Warning: Failed to stop FRP client for rental {}: {}", rental_id, e);
        } else {
            eprintln!("FRP client stopped for rental {}", rental_id);
        }
        
        // Send progress: stopping container
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "stopping".to_string(),
            message: "Stopping Container".to_string(),
            progress: Some(0.5),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);
        
        // Stop container (gracefully handle errors - container might already be stopped)
        if let Err(e) = self.stop_container(container_id).await {
            eprintln!("Warning: Failed to stop container {}: {}", container_id, e);
            // Continue with cleanup even if stop fails
        } else {
            eprintln!("Container {} stopped successfully", container_id);
        }
        
        // Wait a moment for container to fully stop
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
        
        // Send progress: removing container
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "stopping".to_string(),
            message: "Removing Container".to_string(),
            progress: Some(0.8),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);
        
        // Remove container (gracefully handle errors - container might already be removed)
        // Use force removal to ensure it's removed even if still running
        let mut remove_options = RemoveContainerOptions::default();
        remove_options.force = true;
        remove_options.v = true; // Remove volumes
        
        if let Err(e) = self.docker.remove_container(container_id, Some(remove_options)).await {
            eprintln!("Warning: Failed to remove container {}: {}", container_id, e);
            // Continue with cleanup even if remove fails
        } else {
            eprintln!("Container {} removed successfully", container_id);
        }
        
        // Send progress: stopped
        let progress = ProgressUpdate {
            rental_id: rental_id.to_string(),
            stage: "stopped".to_string(),
            message: "Container Stopped".to_string(),
            progress: Some(1.0),
            timestamp: chrono::Utc::now(),
        };
        let _ = progress_tx.send(progress);
        
        // Note: We don't remove the image by default because:
        // 1. Images might be shared across multiple rentals
        // 2. Image removal is expensive and should be manual/admin action
        // 3. Images can be reused for faster container creation
        
        eprintln!("Cleanup completed for container {}", container_id);
        Ok(())
    }
}
