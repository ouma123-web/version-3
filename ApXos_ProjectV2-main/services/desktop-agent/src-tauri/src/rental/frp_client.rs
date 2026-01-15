use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::fs;
use tokio::process::Command as AsyncCommand;
use serde::{Deserialize, Serialize};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[derive(Debug, Clone)]
pub struct FrpClientConfig {
    pub server_addr: String,
    pub server_port: u16,
    pub rental_id: String,
    pub local_port: u16, // Jupyter port (8888)
    pub subdomain: Option<String>, // Optional subdomain (e.g., rental_id)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FrpClientStatus {
    pub running: bool,
    pub pid: Option<u32>,
    pub rental_id: String,
}

pub struct FrpClientManager {
    frpc_binary_path: PathBuf,
    config_dir: PathBuf,
}

impl FrpClientManager {
    pub fn new() -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        // Determine OS and architecture
        let (os, _arch) = Self::detect_platform()?;
        
        // Get application data directory (platform-specific)
        let config_dir = Self::get_config_dir()?;
        
        // Ensure config directory exists
        fs::create_dir_all(&config_dir)?;
        
        // FRP binary path
        let frpc_binary_name = match os.as_str() {
            "windows" => "frpc.exe",
            _ => "frpc",
        };
        let frpc_binary_path = config_dir.join(frpc_binary_name);
        
        Ok(Self {
            frpc_binary_path,
            config_dir,
        })
    }
    
    /// Unblock Windows executable file (removes "Mark of the Web")
    /// Uses Windows API directly - works without administrator privileges
    /// This is the most reliable method that doesn't require user intervention
    #[cfg(windows)]
    fn unblock_windows_file(path: &PathBuf) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        use std::ffi::OsStr;
        use std::os::windows::ffi::OsStrExt;
        
        eprintln!("[FRP_CLIENT] Attempting to unblock Windows file using Windows API: {:?}", path);
        
        // Method 1: Use Windows API DeleteFileW to remove Zone.Identifier alternate data stream
        // This is the most reliable method and doesn't require administrator privileges
        let zone_id_path = format!("{}\\:Zone.Identifier", path.display());
        let zone_id_wide: Vec<u16> = OsStr::new(&zone_id_path)
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();
        
        unsafe {
            use winapi::um::fileapi::DeleteFileW;
            use winapi::um::errhandlingapi::GetLastError;
            
            let result = DeleteFileW(zone_id_wide.as_ptr());
            if result != 0 {
                eprintln!("[FRP_CLIENT] Successfully removed Zone.Identifier using Windows API");
            } else {
                // Get last error - ERROR_FILE_NOT_FOUND (2) is OK (stream doesn't exist)
                let error_code = GetLastError();
                if error_code == 2 {
                    eprintln!("[FRP_CLIENT] Zone.Identifier stream does not exist (file may already be unblocked)");
                } else {
                    eprintln!("[FRP_CLIENT] Windows API DeleteFileW returned error code: {} (non-fatal, continuing)", error_code);
                }
            }
        }
        
        // Method 2: Set file attributes to normal (remove any blocking attributes)
        // This also works without administrator privileges
        let file_path_wide: Vec<u16> = path.as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect();
        
        unsafe {
            use winapi::um::fileapi::SetFileAttributesW;
            use winapi::um::winnt::FILE_ATTRIBUTE_NORMAL;
            use winapi::um::errhandlingapi::GetLastError;
            
            let result = SetFileAttributesW(file_path_wide.as_ptr(), FILE_ATTRIBUTE_NORMAL);
            if result != 0 {
                eprintln!("[FRP_CLIENT] Successfully set file attributes to normal using Windows API");
            } else {
                let error_code = GetLastError();
                eprintln!("[FRP_CLIENT] SetFileAttributesW returned error code: {} (non-fatal, continuing)", error_code);
            }
        }
        
        // Method 3: Try PowerShell Unblock-File as fallback (non-blocking)
        // This runs in the background and doesn't block if it fails
        let ps_path = path.display().to_string()
            .replace("'", "''")
            .replace("\\", "\\\\");
        let ps_command = format!("try {{ Unblock-File -Path '{}' -ErrorAction SilentlyContinue }} catch {{}}", ps_path);
        
        #[cfg(windows)]
        {
            let _ = std::process::Command::new("powershell")
                .args(&["-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", &ps_command])
                .creation_flags(0x08000000) // CREATE_NO_WINDOW
                .output();
        }
        
        // Verify file exists and is accessible
        if !path.exists() {
            return Err("FRP binary file does not exist after unblocking".into());
        }
        
        // Try to open the file to verify it's not blocked
        match fs::File::open(path) {
            Ok(_) => {
                eprintln!("[FRP_CLIENT] File successfully unblocked and accessible: {:?}", path);
                Ok(())
            }
            Err(e) => {
                // If we still can't open it, it might be blocked by antivirus
                // But we've done our best - return a helpful error
                Err(format!(
                    "File unblocking attempted but file may still be blocked by antivirus: {}. \
                    The file has been unblocked using Windows API, but Windows Defender or another \
                    antivirus may still be blocking execution. Please add an exception in Windows Defender.",
                    e
                ).into())
            }
        }
    }
    
    fn detect_platform() -> Result<(String, String), Box<dyn std::error::Error + Send + Sync>> {
        let os = if cfg!(target_os = "windows") {
            "windows"
        } else if cfg!(target_os = "macos") {
            "darwin"
        } else if cfg!(target_os = "linux") {
            "linux"
        } else {
            return Err("Unsupported operating system".into());
        };
        
        let arch = if cfg!(target_arch = "x86_64") {
            "amd64"
        } else if cfg!(target_arch = "aarch64") {
            "arm64"
        } else {
            return Err("Unsupported architecture".into());
        };
        
        Ok((os.to_string(), arch.to_string()))
    }
    
    fn get_config_dir() -> Result<PathBuf, Box<dyn std::error::Error + Send + Sync>> {
        // Use platform-specific application data directory
        let mut path = if cfg!(target_os = "windows") {
            PathBuf::from(std::env::var("APPDATA")?)
        } else if cfg!(target_os = "macos") {
            PathBuf::from(std::env::var("HOME")?)
                .join("Library")
                .join("Application Support")
        } else {
            // Linux
            PathBuf::from(std::env::var("HOME")?)
                .join(".local")
                .join("share")
        };
        
        path.push("apxos");
        path.push("frp");
        Ok(path)
    }
    
    /// Download FRP client binary if not present
    pub async fn ensure_frpc_binary(&self) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        if self.frpc_binary_path.exists() {
            // Verify it's executable
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                let metadata = fs::metadata(&self.frpc_binary_path)?;
                let mut perms = metadata.permissions();
                perms.set_mode(0o755);
                fs::set_permissions(&self.frpc_binary_path, perms)?;
            }
            return Ok(());
        }
        
        let (os, arch) = Self::detect_platform()?;
        let frp_version = "0.65.0";
        
        // Determine archive extension
        let archive_ext = if os == "windows" { "zip" } else { "tar.gz" };
        
        // Download URL
        let url = format!(
            "https://github.com/fatedier/frp/releases/download/v{}/frp_{}_{}_{}.{}",
            frp_version, frp_version, os, arch, archive_ext
        );
        
        eprintln!("Downloading FRP client from: {}", url);
        
        // Download using reqwest
        let client = reqwest::Client::new();
        let response = client.get(&url).send().await?;
        
        if !response.status().is_success() {
            return Err(format!("Failed to download FRP client: HTTP {}", response.status()).into());
        }
        
        let bytes = response.bytes().await?;
        let temp_archive = self.config_dir.join(format!("frp_temp.{}", archive_ext));
        fs::write(&temp_archive, bytes)?;
        
        // Extract binary
        if archive_ext == "zip" {
            // Windows: extract zip
            use std::io::BufReader;
            let file = fs::File::open(&temp_archive)?;
            let mut archive = zip::ZipArchive::new(BufReader::new(file))?;
            let binary_name = format!("frp_{}_{}_{}/frpc.exe", frp_version, os, arch);
            let mut file = archive.by_name(&binary_name)
                .map_err(|e| format!("Failed to find {} in archive: {}", binary_name, e))?;
            let mut out = fs::File::create(&self.frpc_binary_path)?;
            std::io::copy(&mut file, &mut out)?;
            drop(out); // Close file handle before unblocking
            
            // On Windows, unblock the downloaded executable (removes "Mark of the Web")
            // Windows blocks executables downloaded from the internet
            #[cfg(windows)]
            {
                Self::unblock_windows_file(&self.frpc_binary_path)?;
            }
        } else {
            // Unix: extract tar.gz
            let tar_gz = fs::File::open(&temp_archive)?;
            let tar = flate2::read::GzDecoder::new(tar_gz);
            let mut archive = tar::Archive::new(tar);
            
            let binary_name = format!("frp_{}_{}_{}/frpc", frp_version, os, arch);
            for entry in archive.entries()? {
                let mut entry = entry?;
                let path = entry.path()?;
                if path.to_string_lossy() == binary_name {
                    let mut out = fs::File::create(&self.frpc_binary_path)?;
                    std::io::copy(&mut entry, &mut out)?;
                    break;
                }
            }
        }
        
        // Make executable on Unix
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mut perms = fs::metadata(&self.frpc_binary_path)?.permissions();
            perms.set_mode(0o755);
            fs::set_permissions(&self.frpc_binary_path, perms)?;
        }
        
        // Clean up temp archive
        let _ = fs::remove_file(&temp_archive);
        
        eprintln!("FRP client binary downloaded to: {:?}", self.frpc_binary_path);
        Ok(())
    }
    
    /// Generate frpc.toml configuration file
    /// Follows official FRP documentation: https://github.com/fatedier/frp
    fn generate_config(&self, config: &FrpClientConfig) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        let mut toml = String::new();
        
        // Server configuration (required)
        // Official format: serverAddr = "x.x.x.x", serverPort = 7000
        toml.push_str(&format!("serverAddr = \"{}\"\n", config.server_addr));
        toml.push_str(&format!("serverPort = {}\n\n", config.server_port));
        
        // Proxy configuration (HTTP type for Jupyter)
        // Official format from: https://github.com/fatedier/frp#accessing-internal-web-services-with-custom-domains-in-lan
        toml.push_str("[[proxies]]\n");
        toml.push_str(&format!("name = \"jupyter_{}\"\n", config.rental_id));
        toml.push_str("type = \"http\"\n");
        // Explicitly set localIP (defaults to 127.0.0.1, but being explicit for clarity)
        toml.push_str("localIP = \"127.0.0.1\"\n");
        toml.push_str(&format!("localPort = {}\n", config.local_port));
        
        // Use customDomains for both local and production
        // This is more reliable and doesn't require subdomainHost configuration in frps.toml
        // Check if server_addr is localhost/127.0.0.1 for local mode
        let is_local = config.server_addr == "localhost" || 
                      config.server_addr == "127.0.0.1" ||
                      config.server_addr.starts_with("127.");
        
        if is_local {
            // Local testing mode: use customDomains with localhost
            // Format: {rental_id}.localhost
            // Note: Windows and Linux both support .localhost domains
            toml.push_str(&format!("customDomains = [\"{}.localhost\"]\n", config.rental_id));
        } else {
            // Production mode: use customDomains with configured domain
            // Format: {rental_id}.jupyter.apxos.com.tn
            // This requires DNS wildcard record: *.jupyter.apxos.com.tn -> FRP server IP
            let subdomain_host = std::env::var("FRP_SUBDOMAIN_HOST")
                .unwrap_or_else(|_| "jupyter.apxos.com.tn".to_string());
            toml.push_str(&format!("customDomains = [\"{}.{}\"]\n", config.rental_id, subdomain_host));
        }
        
        // Enable encryption and compression for security and performance
        // Official format: transport.useEncryption = true, transport.useCompression = true
        toml.push_str("transport.useEncryption = true\n");
        toml.push_str("transport.useCompression = true\n");
        
        Ok(toml)
    }
    
    /// Write configuration file
    fn write_config(&self, rental_id: &str, config_content: &str) -> Result<PathBuf, Box<dyn std::error::Error + Send + Sync>> {
        let config_path = self.config_dir.join(format!("frpc_{}.toml", rental_id));
        fs::write(&config_path, config_content)?;
        Ok(config_path)
    }
    
    /// Start FRP client for a rental
    pub async fn start_client(&self, config: FrpClientConfig) -> Result<FrpClientStatus, Box<dyn std::error::Error + Send + Sync>> {
        // Ensure binary is downloaded
        self.ensure_frpc_binary().await?;
        
        // Generate and write config
        let config_content = self.generate_config(&config)?;
        let config_path = self.write_config(&config.rental_id, &config_content)?;
        
        // On Windows, ensure file is unblocked before validation
        #[cfg(windows)]
        {
            if let Err(e) = Self::unblock_windows_file(&self.frpc_binary_path) {
                eprintln!("[FRP_CLIENT] Warning: Failed to unblock file before validation: {}", e);
                // Continue anyway - might still work
            }
        }
        
        // Validate configuration before starting (official FRP recommendation)
        // Command: frpc verify -c /path/to/frpc.toml
        eprintln!("[FRP_CLIENT] Validating FRP configuration...");
        let verify_cmd = AsyncCommand::new(&self.frpc_binary_path)
            .arg("verify")
            .arg("-c")
            .arg(&config_path)
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .output()
            .await;
        
        match verify_cmd {
            Ok(output) => {
                if !output.status.success() {
                    let stderr = String::from_utf8_lossy(&output.stderr);
                    eprintln!("[FRP_CLIENT] Configuration validation failed: {}", stderr);
                    return Err(format!("FRP configuration validation failed: {}", stderr).into());
                }
                let stdout = String::from_utf8_lossy(&output.stdout);
                eprintln!("[FRP_CLIENT] Configuration validated: {}", stdout);
            }
            Err(e) => {
                eprintln!("[FRP_CLIENT] Warning: Could not validate configuration (non-fatal): {}", e);
                // Continue anyway - validation might not be available in all FRP versions
            }
        }
        
        // Check if already running
        // If a process exists, stop it first to ensure we have a fresh connection
        // This handles cases where the process exists but isn't connected to FRP server
        if self.is_running(&config.rental_id).await? {
            eprintln!("[FRP_CLIENT] Found existing FRP client process for rental {}, stopping it to ensure fresh connection...", config.rental_id);
            if let Err(e) = self.stop_client(&config.rental_id).await {
                eprintln!("[FRP_CLIENT] Warning: Failed to stop existing FRP client: {}", e);
                // Continue anyway - might be a stale PID
            }
            // Wait a moment for process to fully stop
            tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;
        }
        
        // Start frpc process
        eprintln!("[FRP_CLIENT] Starting frpc process for rental {}...", config.rental_id);
        eprintln!("[FRP_CLIENT] Binary path: {:?}", self.frpc_binary_path);
        eprintln!("[FRP_CLIENT] Config path: {:?}", config_path);
        
        // Verify binary exists and is executable
        if !self.frpc_binary_path.exists() {
            return Err(format!("FRP client binary not found at: {:?}", self.frpc_binary_path).into());
        }
        
        // On Windows, try to unblock the file again before running (in case it was re-blocked)
        #[cfg(windows)]
        {
            eprintln!("[FRP_CLIENT] Unblocking Windows executable before execution...");
            if let Err(e) = Self::unblock_windows_file(&self.frpc_binary_path) {
                eprintln!("[FRP_CLIENT] Warning: Failed to unblock file before execution: {}", e);
                eprintln!("[FRP_CLIENT] You may need to manually unblock the file or run as administrator");
                // Continue anyway - might still work
            }
            
            // Verify we can at least read the file
            if let Err(e) = fs::File::open(&self.frpc_binary_path) {
                return Err(format!(
                    "Cannot open FRP binary file (may be blocked by Windows): {}. \
                    Solutions: \
                    1) Run desktop agent as administrator, \
                    2) Manually unblock: PowerShell 'Unblock-File -Path \"{:?}\"', \
                    3) Add Windows Defender exception for frpc.exe",
                    e, self.frpc_binary_path
                ).into());
            }
        }
        
        let mut cmd = AsyncCommand::new(&self.frpc_binary_path);
        cmd.arg("-c");
        cmd.arg(&config_path);
        
        // For debugging: capture stderr to see errors
        // In production, we might want to log to a file instead
        cmd.stdout(Stdio::piped());
        cmd.stderr(Stdio::piped());
        cmd.stdin(Stdio::null());
        
        // Windows-specific: Use CREATE_NO_WINDOW flag to hide console window
        // and avoid permission issues
        #[cfg(windows)]
        {
            // CREATE_NO_WINDOW = 0x08000000
            // This prevents Windows from showing a console window and can help with permissions
            cmd.creation_flags(0x08000000);
        }
        
        // Spawn process (detached)
        #[cfg(unix)]
        {
            use std::os::unix::process::CommandExt;
            cmd.pre_exec(|| {
                // Detach from parent process
                unsafe {
                    libc::setsid();
                }
                Ok(())
            });
        }
        
        let mut child = match cmd.spawn() {
            Ok(child) => child,
            Err(e) => {
                eprintln!("[FRP_CLIENT] Failed to spawn frpc process: {}", e);
                eprintln!("[FRP_CLIENT] Binary path: {:?}", self.frpc_binary_path);
                eprintln!("[FRP_CLIENT] Config path: {:?}", config_path);
                eprintln!("[FRP_CLIENT] Error details: {:?}", e);
                
                // Platform-specific error messages
                #[cfg(windows)]
                {
                    let error_msg = format!(
                        "FRP client failed to start due to Windows blocking the executable (Access Denied).\n\n\
                        This is a known issue with FRP - Windows Defender/antivirus may block reverse proxy tools.\n\n\
                        SOLUTIONS (try in order):\n\
                        1. Run desktop agent as Administrator (Right-click → Run as administrator)\n\
                        2. Manually unblock the file:\n\
                           PowerShell (Run as Administrator):\n\
                           Unblock-File -Path '{}'\n\
                        3. Add Windows Defender exception:\n\
                           - Open Windows Security → Virus & threat protection\n\
                           - Manage settings → Add or remove exclusions\n\
                           - Add folder exclusion: {}\n\
                           OR add file exclusion: {}\n\
                        4. Temporarily disable Windows Defender (not recommended for production)\n\n\
                        See FRP documentation: https://github.com/fatedier/frp#readme (line 170)\n\
                        Reference: https://github.com/fatedier/frp/issues/3637",
                        self.frpc_binary_path.display(),
                        self.config_dir.display(),
                        self.frpc_binary_path.display()
                    );
                    
                    eprintln!("[FRP_CLIENT] {}", error_msg);
                    return Err(error_msg.into());
                }
                
                #[cfg(unix)]
                {
                    return Err(format!(
                        "Failed to spawn FRP client process: {}. \
                        Check that: \
                        1) Binary has execute permissions (chmod +x {:?}), \
                        2) User has permission to execute, \
                        3) Binary is not corrupted",
                        e, self.frpc_binary_path
                    ).into());
                }
                
                #[cfg(not(any(windows, unix)))]
                {
                    return Err(format!("Failed to spawn FRP client process: {}", e).into());
                }
            }
        };
        
        // Wait a moment to check if it started successfully
        tokio::time::sleep(tokio::time::Duration::from_millis(1000)).await;
        
        match child.try_wait()? {
            Some(status) => {
                // Process exited immediately - try to capture error output
                let stderr = child.stderr.take();
                let mut error_output = String::new();
                if let Some(mut stderr) = stderr {
                    use tokio::io::AsyncReadExt;
                    let _ = stderr.read_to_string(&mut error_output).await;
                }
                
                eprintln!("[FRP_CLIENT] FRP client exited immediately with status: {:?}", status);
                if !error_output.is_empty() {
                    eprintln!("[FRP_CLIENT] Error output: {}", error_output);
                }
                
                return Err(format!("FRP client exited immediately with status: {:?}. Error: {}", status, error_output).into());
            }
            None => {
                // Process is running
                let pid = child.id();
                eprintln!("[FRP_CLIENT] FRP client started successfully for rental {} with PID: {:?}", config.rental_id, pid);
                
                // Detach from child (let it run independently)
                // On Windows, we need to ensure the process is detached properly
                #[cfg(windows)]
                {
                    // On Windows, dropping the child should detach it
                    // But we might need to use CREATE_NO_WINDOW or DETACHED_PROCESS flags
                    // For now, just drop it
                }
                
                drop(child);
                
                Ok(FrpClientStatus {
                    running: true,
                    pid: pid,
                    rental_id: config.rental_id,
                })
            }
        }
    }
    
    /// Stop FRP client for a rental
    /// Cross-platform process termination
    pub async fn stop_client(&self, rental_id: &str) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        eprintln!("[FRP_CLIENT] Stopping FRP client for rental {}...", rental_id);
        
        // Find and kill the process
        if let Some(pid) = self.get_pid(rental_id).await? {
            eprintln!("[FRP_CLIENT] Found FRP client process with PID: {}", pid);
            
            #[cfg(unix)]
            {
                // Linux/macOS: Try graceful termination first (SIGTERM)
                let term_result = Command::new("kill")
                    .arg("-TERM")
                    .arg(pid.to_string())
                    .output();
                
                match term_result {
                    Ok(output) if output.status.success() => {
                        eprintln!("[FRP_CLIENT] Sent SIGTERM to process {}", pid);
                    }
                    Ok(_) => {
                        eprintln!("[FRP_CLIENT] SIGTERM failed, trying SIGKILL...");
                        // Force kill if TERM didn't work
                        let _ = Command::new("kill")
                            .arg("-KILL")
                            .arg(pid.to_string())
                            .output();
                    }
                    Err(e) => {
                        eprintln!("[FRP_CLIENT] Failed to send kill signal: {}", e);
                    }
                }
            }
            
            #[cfg(windows)]
            {
                // Windows: Use taskkill with /F for force termination
                let kill_result = Command::new("taskkill")
                    .args(&["/F", "/PID", &pid.to_string()])
                    .output();
                
                match kill_result {
                    Ok(output) if output.status.success() => {
                        let stdout = String::from_utf8_lossy(&output.stdout);
                        eprintln!("[FRP_CLIENT] Terminated process {}: {}", pid, stdout);
                    }
                    Ok(output) => {
                        let stderr = String::from_utf8_lossy(&output.stderr);
                        eprintln!("[FRP_CLIENT] Failed to terminate process {}: {}", pid, stderr);
                    }
                    Err(e) => {
                        eprintln!("[FRP_CLIENT] Failed to run taskkill: {}", e);
                    }
                }
            }
            
            // Wait a bit for process to exit
            tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
            
            // Verify process is actually stopped
            if self.is_running(rental_id).await? {
                eprintln!("[FRP_CLIENT] Warning: Process {} may still be running", pid);
            } else {
                eprintln!("[FRP_CLIENT] Successfully stopped FRP client for rental {}", rental_id);
            }
        } else {
            eprintln!("[FRP_CLIENT] No running FRP client found for rental {}", rental_id);
        }
        
        // Clean up config file
        let config_path = self.config_dir.join(format!("frpc_{}.toml", rental_id));
        if config_path.exists() {
            if let Err(e) = fs::remove_file(&config_path) {
                eprintln!("[FRP_CLIENT] Warning: Failed to remove config file {:?}: {}", config_path, e);
            } else {
                eprintln!("[FRP_CLIENT] Removed config file: {:?}", config_path);
            }
        }
        
        Ok(())
    }
    
    /// Check if FRP client is running for a rental
    pub async fn is_running(&self, rental_id: &str) -> Result<bool, Box<dyn std::error::Error + Send + Sync>> {
        if let Some(pid) = self.get_pid(rental_id).await? {
            // Check if process exists
            #[cfg(unix)]
            {
                let output = Command::new("ps")
                    .arg("-p")
                    .arg(pid.to_string())
                    .output()?;
                return Ok(output.status.success());
            }
            
            #[cfg(windows)]
            {
                let output = Command::new("tasklist")
                    .args(&["/FI", &format!("PID eq {}", pid)])
                    .output()?;
                let output_str = String::from_utf8_lossy(&output.stdout);
                return Ok(output_str.contains(&pid.to_string()));
            }
        }
        Ok(false)
    }
    
    /// Get PID of FRP client process (if running)
    /// Cross-platform process detection
    async fn get_pid(&self, rental_id: &str) -> Result<Option<u32>, Box<dyn std::error::Error + Send + Sync>> {
        // Try to find process by config file path
        let _config_path = self.config_dir.join(format!("frpc_{}.toml", rental_id));
        
        #[cfg(unix)]
        {
            // Linux/macOS: Use pgrep to find process by command line
            let output = Command::new("pgrep")
                .arg("-f")
                .arg(&format!("frpc.*frpc_{}.toml", rental_id))
                .output()?;
            
            if output.status.success() {
                let pid_str = String::from_utf8_lossy(&output.stdout).trim().to_string();
                // pgrep may return multiple PIDs, take the first one
                if let Some(first_line) = pid_str.lines().next() {
                    if let Ok(pid) = first_line.trim().parse::<u32>() {
                        return Ok(Some(pid));
                    }
                }
            }
            
            // Fallback: Use ps to find process
            let output = Command::new("ps")
                .args(&["-eo", "pid,args"])
                .output()?;
            
            if output.status.success() {
                let output_str = String::from_utf8_lossy(&output.stdout);
                for line in output_str.lines() {
                    if line.contains("frpc") && line.contains(&format!("frpc_{}.toml", rental_id)) {
                        if let Some(pid_str) = line.split_whitespace().next() {
                            if let Ok(pid) = pid_str.parse::<u32>() {
                                return Ok(Some(pid));
                            }
                        }
                    }
                }
            }
        }
        
        #[cfg(windows)]
        {
            // Windows: Use PowerShell Get-Process (more reliable than wmic which is deprecated)
            // Try PowerShell first (Windows 7+)
            let ps_cmd = format!(
                "Get-Process | Where-Object {{ $_.Path -like '*frpc.exe*' }} | ForEach-Object {{ $proc = Get-WmiObject Win32_Process -Filter \"ProcessId = $($_.Id)\"; if ($proc.CommandLine -like '*frpc_{}.toml*') {{ $_.Id }} }}",
                rental_id
            );
            
            let output = Command::new("powershell")
                .args(&["-Command", &ps_cmd])
                .output();
            
            if let Ok(output) = output {
                if output.status.success() {
                    let pid_str = String::from_utf8_lossy(&output.stdout).trim().to_string();
                    if let Ok(pid) = pid_str.parse::<u32>() {
                        return Ok(Some(pid));
                    }
                }
            }
            
            // Fallback: Use wmic to get command line (more reliable than tasklist)
            // wmic is deprecated but still available on Windows 10/11
            let wmic_cmd = format!(
                "wmic process where \"name='frpc.exe'\" get ProcessId,CommandLine /format:csv"
            );
            
            let output = Command::new("cmd")
                .args(&["/C", &wmic_cmd])
                .output();
            
            if let Ok(output) = output {
                let output_str = String::from_utf8_lossy(&output.stdout);
                let config_pattern = format!("frpc_{}.toml", rental_id);
                for line in output_str.lines() {
                    // CSV format: Node,CommandLine,ProcessId
                    if line.contains(&config_pattern) {
                        // Extract PID from CSV line
                        let parts: Vec<&str> = line.split(',').collect();
                        if parts.len() >= 3 {
                            if let Ok(pid) = parts[2].trim().parse::<u32>() {
                                return Ok(Some(pid));
                            }
                        }
                    }
                }
            }
            
            // Last resort: Return None if we can't find the specific process
            // This is better than returning a wrong PID
        }
        
        Ok(None)
    }
    
    /// Get status of FRP client
    pub async fn get_status(&self, rental_id: &str) -> Result<FrpClientStatus, Box<dyn std::error::Error + Send + Sync>> {
        let running = self.is_running(rental_id).await?;
        let pid = if running {
            self.get_pid(rental_id).await?
        } else {
            None
        };
        
        Ok(FrpClientStatus {
            running,
            pid,
            rental_id: rental_id.to_string(),
        })
    }
}

