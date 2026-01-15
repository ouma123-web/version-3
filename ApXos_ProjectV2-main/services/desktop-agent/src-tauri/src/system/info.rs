use crate::machine::formatters::*;
use crate::system::error::*;
use crate::system::types::*;
use regex::Regex;
use std::collections::HashMap;
use std::process::Command;
use std::sync::OnceLock;
use std::time::Duration;
use sysinfo::{Disks, Networks, System};
use tokio::sync::RwLock;
use tracing::debug;

static SYSTEM_CACHE: OnceLock<RwLock<Option<(SystemInfo, std::time::Instant)>>> = OnceLock::new();
const CACHE_DURATION: Duration = Duration::from_secs(5);

pub async fn get_system_info() -> SystemResult<SystemInfo> {
    let cache = SYSTEM_CACHE.get_or_init(|| RwLock::new(None));

    {
        let cache_guard = cache.read().await;
        if let Some((cached_info, timestamp)) = cache_guard.as_ref() {
            if timestamp.elapsed() < CACHE_DURATION {
                debug!("Returning cached system information");
                return Ok(cached_info.clone());
            }
        }
    }

    debug!("Collecting fresh system information");

    let os_info = collect_os_info().await?;
    let cpu_info = collect_cpu_info().await?;
    let memory_info = collect_memory_info().await?;
    let storage_info = collect_storage_info().await?;
    let gpu_info = collect_gpu_info().await.unwrap_or_else(|e| {
        tracing::warn!("GPU collection failed: {}", e);
        Vec::new()
    });
    let network_info = collect_network_info().await?;
    let uptime_info = collect_uptime_info().await.ok();
    let network_speed_info = collect_network_speed_info().await.ok();

    let system_info = SystemInfo {
        os: os_info,
        cpu: cpu_info,
        memory: memory_info,
        storage: storage_info,
        gpus: gpu_info,
        network: network_info,
        uptime: uptime_info,
        network_speed: network_speed_info,
    };

    {
        let mut cache_guard = cache.write().await;
        *cache_guard = Some((system_info.clone(), std::time::Instant::now()));
    }

    Ok(system_info)
}

async fn collect_os_info() -> SystemResult<OsInfo> {
    let hostname =
        System::host_name().ok_or_else(|| SystemError::system("Failed to get hostname"))?;

    let platform = System::name().ok_or_else(|| SystemError::system("Failed to get OS name"))?;

    let version =
        System::os_version().ok_or_else(|| SystemError::system("Failed to get OS version"))?;

    let kernel_version = System::kernel_version()
        .ok_or_else(|| SystemError::system("Failed to get kernel version"))?;

    let arch = std::env::consts::ARCH.to_string();
    let boot_time = get_boot_time().await?;

    Ok(OsInfo {
        platform,
        version,
        arch,
        kernel_version,
        hostname,
        boot_time,
    })
}

async fn collect_cpu_info() -> SystemResult<CpuInfo> {
    let mut sys = System::new_all();
    sys.refresh_cpu_all();

    let cpus = sys.cpus();
    if cpus.is_empty() {
        return Err(SystemError::system("No CPUs detected"));
    }

    let cpu = &cpus[0];
    let total_cores = cpus.len();
    let total_threads = cpus.len();

    let frequency = format!("{:.2} GHz", cpu.frequency() as f64 / 1000.0);
    let usage_percent = cpu.cpu_usage();
    let temperature = get_cpu_temperature().await.ok();

    let cache_info = get_cpu_cache_info().await;

    Ok(CpuInfo {
        model: format_cpu_name(&cpu.brand().to_string(), total_cores),
        cores: total_cores,
        threads: total_threads,
        frequency,
        usage_percent,
        temperature,
        cache_l1: cache_info.l1,
        cache_l2: cache_info.l2,
        cache_l3: cache_info.l3,
        architecture: Some(detect_cpu_architecture(&cpu.brand())),
        microarchitecture: Some(detect_cpu_microarchitecture(&cpu.brand())),
        features: detect_cpu_features().await.unwrap_or_default(),
        max_frequency: Some(format!("{:.2} GHz", cpu.frequency() as f64 / 1000.0)),
        min_frequency: Some(format!(
            "{:.2} GHz",
            (cpu.frequency() as f64 * 0.5) / 1000.0
        )),
        current_frequency: Some(format!("{:.2} GHz", cpu.frequency() as f64 / 1000.0)),
    })
}

async fn collect_memory_info() -> SystemResult<MemoryInfo> {
    let mut sys = System::new_all();
    sys.refresh_memory();

    let total_memory_bytes = sys.total_memory() as f64;
    let available_memory_bytes = sys.available_memory() as f64;
    let total_memory_gb = total_memory_bytes / 1024.0 / 1024.0 / 1024.0;
    let available_memory_gb = available_memory_bytes / 1024.0 / 1024.0 / 1024.0;
    let used_memory_gb = total_memory_gb - available_memory_gb;

    let memory_usage_percent = if total_memory_gb > 0.0 {
        (used_memory_gb / total_memory_gb) * 100.0
    } else {
        0.0
    };

    let total_swap_bytes = sys.total_swap() as f64;
    let used_swap_bytes = sys.used_swap() as f64;
    let total_swap_gb = total_swap_bytes / 1024.0 / 1024.0 / 1024.0;
    let used_swap_gb = used_swap_bytes / 1024.0 / 1024.0 / 1024.0;

    let swap_usage_percent = if total_swap_gb > 0.0 {
        (used_swap_gb / total_swap_gb) * 100.0
    } else {
        0.0
    };

    Ok(MemoryInfo {
        total: format!("{:.1} GB", total_memory_gb),
        available: format!("{:.1} GB", available_memory_gb),
        used: format!("{:.1} GB", used_memory_gb),
        usage_percent: memory_usage_percent as f32,
        swap_total: format!("{:.1} GB", total_swap_gb),
        swap_used: format!("{:.1} GB", used_swap_gb),
        swap_usage_percent: swap_usage_percent as f32,
        memory_type: detect_memory_type().await.ok(),
        memory_speed: detect_memory_speed().await.ok(),
        memory_channels: detect_memory_channels().await.ok(),
        memory_slots_used: detect_memory_slots_used().await.ok(),
        memory_slots_total: detect_memory_slots_total().await.ok(),
        memory_manufacturer: detect_memory_manufacturer().await.ok(),
        memory_part_number: detect_memory_part_number().await.ok(),
    })
}

async fn collect_storage_info() -> SystemResult<Vec<StorageInfo>> {
    let disks = Disks::new_with_refreshed_list();
    let mut storage_info = Vec::new();

    for disk in disks.list() {
        let total_space_gb = disk.total_space() as f64 / 1024.0 / 1024.0 / 1024.0;
        let available_space_gb = disk.available_space() as f64 / 1024.0 / 1024.0 / 1024.0;
        let used_space_gb = total_space_gb - available_space_gb;

        let usage_percent = if total_space_gb > 0.0 {
            (used_space_gb / total_space_gb) * 100.0
        } else {
            0.0
        };

        // Create a more descriptive device name with drive letter
        let device_name = if disk.name().to_string_lossy().contains(':') {
            // Windows drive letter format (e.g., "C:", "D:")
            disk.name().to_string_lossy().to_string()
        } else if cfg!(target_os = "windows") {
            // On Windows, try to extract drive letter from mount point
            let mount_point = disk.mount_point().to_string_lossy();
            if mount_point.len() >= 2 && mount_point.chars().nth(1) == Some(':') {
                format!("{}:", mount_point.chars().next().unwrap())
            } else {
                format!(
                    "{} ({})",
                    disk.name().to_string_lossy(),
                    disk.file_system().to_string_lossy()
                )
            }
        } else {
            // Unix/Linux format - use mount point
            format!(
                "{} ({})",
                disk.name().to_string_lossy(),
                disk.file_system().to_string_lossy()
            )
        };

        storage_info.push(StorageInfo {
            device: device_name,
            total: format!("{:.1} GB", total_space_gb),
            available: format!("{:.1} GB", available_space_gb),
            used: format!("{:.1} GB", used_space_gb),
            type_: disk.file_system().to_string_lossy().to_string(),
            usage_percent: usage_percent as f32,
            read_speed: None,
            write_speed: None,
            health_status: Some("OK".to_string()),
            manufacturer: detect_storage_manufacturer(&disk.name().to_string_lossy())
                .await
                .ok(),
            model: detect_storage_model(&disk.name().to_string_lossy())
                .await
                .ok(),
            serial_number: detect_storage_serial(&disk.name().to_string_lossy())
                .await
                .ok(),
            interface_type: detect_storage_interface(&disk.name().to_string_lossy())
                .await
                .ok(),
            form_factor: detect_storage_form_factor(&disk.name().to_string_lossy())
                .await
                .ok(),
            rotation_speed: detect_storage_rotation_speed(&disk.name().to_string_lossy())
                .await
                .ok(),
            temperature: detect_storage_temperature(&disk.name().to_string_lossy())
                .await
                .ok(),
            power_on_hours: detect_storage_power_on_hours(&disk.name().to_string_lossy())
                .await
                .ok(),
            power_cycle_count: detect_storage_power_cycles(&disk.name().to_string_lossy())
                .await
                .ok(),
            bad_sectors: detect_storage_bad_sectors(&disk.name().to_string_lossy())
                .await
                .ok(),
            reallocated_sectors: detect_storage_reallocated_sectors(&disk.name().to_string_lossy())
                .await
                .ok(),
            pending_sectors: detect_storage_pending_sectors(&disk.name().to_string_lossy())
                .await
                .ok(),
        });
    }

    Ok(storage_info)
}

async fn collect_gpu_info() -> SystemResult<Vec<GpuInfo>> {
    let mut gpu_map: HashMap<String, GpuInfo> = HashMap::new();

    // Collect NVIDIA GPUs
    if is_tool_available("nvidia-smi") {
        if let Ok(nvidia_gpus) = collect_nvidia_gpus().await {
            for gpu in nvidia_gpus {
                let key = format!("nvidia-{}", gpu.device_index.unwrap_or(999));
                gpu_map.insert(key, gpu);
            }
        }
    }

    // Collect AMD GPUs
    if is_tool_available("rocm-smi") {
        if let Ok(amd_gpus) = collect_amd_gpus().await {
            for gpu in amd_gpus {
                let key = format!("amd-{}", gpu.device_index.unwrap_or(999));
                gpu_map.insert(key, gpu);
            }
        }
    }

    // Collect CUDA version for NVIDIA GPUs
    if is_tool_available("nvcc") {
        if let Ok(cuda_version) = detect_cuda_version().await {
            for gpu in gpu_map.values_mut() {
                if gpu.vendor == "NVIDIA" {
                    gpu.cuda_version = Some(cuda_version.clone());
                }
            }
        }
    }

    let gpus: Vec<GpuInfo> = gpu_map.into_values().collect();
    Ok(gpus)
}

async fn collect_nvidia_gpus() -> SystemResult<Vec<GpuInfo>> {
    let output = Command::new("nvidia-smi")
            .args([
            "--query-gpu=index,pci.bus_id,name,memory.total,memory.used,memory.free,driver_version,compute_cap,temperature.gpu,utilization.gpu,utilization.memory,power.draw,power.limit",
                "--format=csv,noheader,nounits"
            ])
        .output()
        .map_err(|e| SystemError::command_execution("nvidia-smi", &e.to_string()))?;

    if !output.status.success() {
        return Err(SystemError::command_execution(
            "nvidia-smi",
            "Command failed",
        ));
    }

    let output_str = String::from_utf8_lossy(&output.stdout);
    let mut gpus = Vec::new();

    for line in output_str.lines() {
        if line.trim().is_empty() {
            continue;
        }

        let parts: Vec<&str> = line.split(',').map(|s| s.trim()).collect();
        if parts.len() < 10 {
            continue;
        }

        let device_index = parts[0].parse::<u32>().ok();
        let pci_bus_id = parts[1].to_string();
        let name = parts[2].to_string();
        let total_memory = parts[3].parse::<i32>().unwrap_or(0);
        let used_memory = parts[4].parse::<i32>().unwrap_or(0);
        let driver_version = parts[6].to_string();
        let compute_capability = Some(parts[7].to_string());
        let temperature = parts[8].parse::<f32>().ok();
        let utilization = parts[9].parse::<f32>().ok();
        let _memory_utilization = parts.get(10).and_then(|v| v.parse::<f32>().ok());
        let power_usage = parts.get(11).and_then(|v| v.parse::<f32>().ok());
        let power_limit = parts.get(12).and_then(|v| v.parse::<f32>().ok());

        let memory_usage_percent = if total_memory > 0 {
            Some((used_memory as f32 / total_memory as f32) * 100.0)
        } else {
            None
        };

        let gpu = GpuInfo {
            name: format_gpu_name(&name),
            vendor: "NVIDIA".to_string(),
            pci_bus_id: Some(pci_bus_id),
            device_index,
            memory: format!("{} MB", total_memory),
            memory_used: Some(format!("{} MB", used_memory)),
            memory_usage_percent,
            driver: driver_version,
            cuda_version: None,
            compute_capability,
            temperature,
            utilization,
            power_usage,
            power_limit,
            health: Some("OK".to_string()),
            is_dedicated: true,
            memory_type: None,
            memory_bandwidth: None,
            base_clock: None,
            boost_clock: None,
            memory_clock: None,
            shader_cores: None,
            texture_units: None,
            rop_units: None,
            tmu_units: None,
            l2_cache: None,
            bus_width: None,
            pci_slot: None,
            bios_version: None,
            vbios_version: None,
            driver_date: None,
            driver_branch: None,
            rocm_version: None,
            opencl_version: None,
            vulkan_version: None,
            directx_version: None,
            opengl_version: None,
        };

        gpus.push(gpu);
    }

    Ok(gpus)
}

async fn collect_amd_gpus() -> SystemResult<Vec<GpuInfo>> {
    let output = Command::new("rocm-smi")
        .args([
            "--showproductname",
            "--showmeminfo",
            "vram",
            "--showdriverversion",
            "--showtemp",
            "--showuse",
            "--showpower",
        ])
        .output()
        .map_err(|e| SystemError::command_execution("rocm-smi", &e.to_string()))?;

    if !output.status.success() {
        return Err(SystemError::command_execution("rocm-smi", "Command failed"));
    }

    let output_str = String::from_utf8_lossy(&output.stdout);
    let mut gpus = Vec::new();

    let gpu_re = Regex::new(r"GPU\[(\d+)\].*?Product Name:\s*(.*?)\s*$").unwrap();
    let driver_re = Regex::new(r"Driver version:\s*(.*?)\s*$").unwrap();

    for cap in gpu_re.captures_iter(&output_str) {
        let device_index = cap.get(1).and_then(|m| m.as_str().parse::<u32>().ok());
        let name = cap
            .get(2)
            .map(|m| m.as_str().to_string())
            .unwrap_or_else(|| "AMD GPU".to_string());

        let memory = extract_amd_memory(&output_str, device_index.unwrap_or(0));
        let driver = extract_amd_driver(&output_str, &driver_re);
        let temperature = extract_amd_temperature(&output_str, device_index.unwrap_or(0));
        let utilization = extract_amd_utilization(&output_str, device_index.unwrap_or(0));
        let power_usage = extract_amd_power(&output_str, device_index.unwrap_or(0));

        let gpu = GpuInfo {
            name: format_gpu_name(&name),
            vendor: "AMD".to_string(),
            pci_bus_id: None,
            device_index,
            memory,
            memory_used: None,
            memory_usage_percent: None,
            driver,
            cuda_version: None,
            compute_capability: None,
            temperature,
            utilization,
            power_usage,
            power_limit: None,
            health: Some("OK".to_string()),
            is_dedicated: true,
            memory_type: None,
            memory_bandwidth: None,
            base_clock: None,
            boost_clock: None,
            memory_clock: None,
            shader_cores: None,
            texture_units: None,
            rop_units: None,
            tmu_units: None,
            l2_cache: None,
            bus_width: None,
            pci_slot: None,
            bios_version: None,
            vbios_version: None,
            driver_date: None,
            driver_branch: None,
            rocm_version: None,
            opencl_version: None,
            vulkan_version: None,
            directx_version: None,
            opengl_version: None,
        };

        gpus.push(gpu);
    }

    Ok(gpus)
}

async fn detect_cuda_version() -> SystemResult<String> {
    let output = Command::new("nvcc")
        .args(["--version"])
        .output()
        .map_err(|e| SystemError::command_execution("nvcc", &e.to_string()))?;

    if !output.status.success() {
        return Err(SystemError::command_execution("nvcc", "Command failed"));
    }

    let output_str = String::from_utf8_lossy(&output.stdout);

    for line in output_str.lines() {
        if line.contains("release") {
            if let Some(version) = line.split_whitespace().last() {
                return Ok(version.trim_matches(',').to_string());
            }
        }
    }

    Err(SystemError::cuda_detection(
        "CUDA version not found in nvcc output",
    ))
}

async fn collect_network_info() -> SystemResult<NetworkInfo> {
    let networks = Networks::new_with_refreshed_list();
    let mut interfaces = Vec::new();

    let hostname = System::host_name().unwrap_or_else(|| "Unknown".to_string());
    let mut local_ip = "127.0.0.1".to_string();
    let mut total_upload = 0u64;
    let mut total_download = 0u64;

    for (name, data) in &networks {
        let ip_address = data
            .ip_networks()
            .iter()
            .find_map(|ipnet| {
                let s = ipnet.to_string();
                if s.contains('.') {
                    Some(s)
                } else {
                    None
                }
            })
            .unwrap_or_else(|| "0.0.0.0".to_string());

        let mac_address = data.mac_address().to_string();

        let connection_type = if name.to_lowercase().contains("wlan")
            || name.to_lowercase().contains("wifi")
            || name.to_lowercase().contains("wireless")
        {
            "WiFi"
        } else if name.to_lowercase().contains("eth")
            || name.to_lowercase().contains("ethernet")
            || name.to_lowercase().contains("lan")
        {
            "Ethernet"
        } else {
            "Unknown"
        };

        if ip_address != "0.0.0.0" && local_ip == "127.0.0.1" {
            local_ip = ip_address.clone();
        }

        total_upload += data.total_transmitted();
        total_download += data.total_received();

        interfaces.push(NetworkInterface {
            name: name.clone(),
            ip_address,
            mac_address,
            connection_type: connection_type.to_string(),
            upload_speed: "Unknown".to_string(),
            download_speed: "Unknown".to_string(),
            is_active: true,
            bytes_sent: data.total_transmitted(),
            bytes_received: data.total_received(),
        });
    }

    let public_ip = get_public_ip()
        .await
        .unwrap_or_else(|| "Not Available".to_string());
    let dns_servers = get_dns_servers()
        .await
        .unwrap_or_else(|| "Unknown".to_string());

    Ok(NetworkInfo {
        hostname,
        ip_address: local_ip,
        public_ip,
        dns_servers,
        interfaces,
        total_upload,
        total_download,
    })
}

async fn collect_uptime_info() -> SystemResult<UptimeInfo> {
    let uptime_seconds = System::uptime();
    let boot_time = get_boot_time().await?;

    let days = uptime_seconds / 86400;
    let hours = (uptime_seconds % 86400) / 3600;
    let minutes = (uptime_seconds % 3600) / 60;

    let uptime_formatted = if days > 0 {
        format!("{}d {}h {}m", days, hours, minutes)
    } else if hours > 0 {
        format!("{}h {}m", hours, minutes)
    } else {
        format!("{}m", minutes)
    };

    let reliability_score = calculate_reliability_score(uptime_seconds);
    let uptime_category = categorize_uptime(uptime_seconds);

    Ok(UptimeInfo {
        uptime_seconds,
        uptime_formatted,
        boot_time,
        reliability_score,
        uptime_category,
        last_reboot_reason: None,
    })
}

async fn collect_network_speed_info() -> SystemResult<NetworkSpeedInfo> {
    Ok(NetworkSpeedInfo {
        download_speed_mbps: 0.0,
        upload_speed_mbps: 0.0,
        ping_ms: 0.0,
        server_location: "Not Available".to_string(),
        test_timestamp: chrono::Utc::now()
            .format("%Y-%m-%d %H:%M:%S UTC")
            .to_string(),
    })
}

async fn get_boot_time() -> SystemResult<String> {
    let uptime_seconds = System::uptime();
    let boot_time = chrono::Utc::now()
        .checked_sub_signed(chrono::Duration::seconds(uptime_seconds as i64))
        .map(|dt| dt.format("%Y-%m-%d %H:%M:%S UTC").to_string())
        .ok_or_else(|| SystemError::system("Failed to calculate boot time"))?;

    Ok(boot_time)
}

async fn get_cpu_temperature() -> SystemResult<f32> {
    #[cfg(target_os = "linux")]
    {
        if let Ok(entries) = std::fs::read_dir("/sys/class/thermal") {
            for entry in entries.flatten() {
                if let Ok(name) = entry.file_name().into_string() {
                    if name.starts_with("thermal_zone") {
                        if let Ok(temp) = std::fs::read_to_string(entry.path().join("temp")) {
                            if let Ok(temp_val) = temp.trim().parse::<f32>() {
                                return Ok(temp_val / 1000.0);
                            }
                        }
                    }
                }
            }
        }
    }

    Err(SystemError::system("CPU temperature not available"))
}

async fn get_cpu_cache_info() -> CpuCacheInfo {
    #[cfg(target_os = "linux")]
    {
        let l1 = std::fs::read_to_string("/sys/devices/system/cpu/cpu0/cache/index0/size")
            .ok()
            .map(|s| s.trim().to_string());
        let l2 = std::fs::read_to_string("/sys/devices/system/cpu/cpu0/cache/index1/size")
            .ok()
            .map(|s| s.trim().to_string());
        let l3 = std::fs::read_to_string("/sys/devices/system/cpu/cpu0/cache/index2/size")
            .ok()
            .map(|s| s.trim().to_string());

        CpuCacheInfo { l1, l2, l3 }
    }
    #[cfg(not(target_os = "linux"))]
    {
        CpuCacheInfo {
            l1: None,
            l2: None,
            l3: None,
        }
    }
}

async fn get_public_ip() -> Option<String> {
    match Command::new("curl")
        .args(["-s", "--max-time", "5", "https://ipinfo.io/ip"])
        .output()
    {
        Ok(output) if output.status.success() => {
            Some(String::from_utf8_lossy(&output.stdout).trim().to_string())
        }
        _ => None,
    }
}

async fn get_dns_servers() -> Option<String> {
    match Command::new("nslookup").args(["google.com"]).output() {
        Ok(output) if output.status.success() => {
            let output_str = String::from_utf8_lossy(&output.stdout);
            if let Some(server_line) = output_str.lines().find(|line| line.contains("Server:")) {
                if let Some(server) = server_line.split("Server:").nth(1) {
                    return Some(server.trim().to_string());
                }
            }
            None
        }
        _ => None,
    }
}

fn is_tool_available(tool: &str) -> bool {
    #[cfg(target_os = "windows")]
    {
        Command::new("where")
            .arg(tool)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }
    #[cfg(not(target_os = "windows"))]
    {
        Command::new("which")
            .arg(tool)
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false)
    }
}

fn extract_amd_memory(output: &str, device_index: u32) -> String {
    let re = Regex::new(&format!(
        r"GPU\[{}\].*?Total VRAM Memory:\s*(\d+) MB",
        device_index
    ))
    .unwrap();
    re.captures(output)
        .and_then(|c| c.get(1))
        .map(|m| format!("{} MB", m.as_str()))
        .unwrap_or_else(|| "Unknown".to_string())
}

fn extract_amd_driver(output: &str, driver_re: &Regex) -> String {
    driver_re
        .captures(output)
        .and_then(|c| c.get(1))
        .map(|m| m.as_str().to_string())
        .unwrap_or_else(|| "ROCm".to_string())
}

fn extract_amd_temperature(output: &str, device_index: u32) -> Option<f32> {
    let re = Regex::new(&format!(
        r"GPU\[{}\].*?Temperature:\s*(\d+)°C",
        device_index
    ))
    .unwrap();
    re.captures(output)
        .and_then(|c| c.get(1))
        .and_then(|m| m.as_str().parse::<f32>().ok())
}

fn extract_amd_utilization(output: &str, device_index: u32) -> Option<f32> {
    let re = Regex::new(&format!(r"GPU\[{}\].*?GPU Use:\s*(\d+)%", device_index)).unwrap();
    re.captures(output)
        .and_then(|c| c.get(1))
        .and_then(|m| m.as_str().parse::<f32>().ok())
}

fn extract_amd_power(output: &str, device_index: u32) -> Option<f32> {
    let re = Regex::new(&format!(
        r"GPU\[{}\].*?Average Graphics Package Power:\s*(\d+\.?\d*)W",
        device_index
    ))
    .unwrap();
    re.captures(output)
        .and_then(|c| c.get(1))
        .and_then(|m| m.as_str().parse::<f32>().ok())
}

fn calculate_reliability_score(uptime_seconds: u64) -> f32 {
    let uptime_hours = uptime_seconds as f32 / 3600.0;

    if uptime_hours < 1.0 {
        uptime_hours * 30.0
    } else if uptime_hours < 24.0 {
        30.0 + (uptime_hours - 1.0) * 1.3
    } else if uptime_hours < 168.0 {
        60.0 + (uptime_hours - 24.0) * 0.17
    } else {
        85.0 + (uptime_hours - 168.0) * 0.01
    }
    .min(100.0)
}

fn categorize_uptime(uptime_seconds: u64) -> String {
    let uptime_hours = uptime_seconds as f32 / 3600.0;

    if uptime_hours < 1.0 {
        "Poor"
    } else if uptime_hours < 24.0 {
        "Fair"
    } else if uptime_hours < 168.0 {
        "Good"
    } else {
        "Excellent"
    }
    .to_string()
}

#[derive(Debug, Clone)]
struct CpuCacheInfo {
    l1: Option<String>,
    l2: Option<String>,
    l3: Option<String>,
}

// CPU Detection Functions
fn detect_cpu_architecture(brand: &str) -> String {
    if brand.contains("Intel") {
        "x86_64".to_string()
    } else if brand.contains("AMD") {
        "x86_64".to_string()
    } else if brand.contains("ARM") {
        "ARM64".to_string()
    } else {
        "Unknown".to_string()
    }
}

fn detect_cpu_microarchitecture(brand: &str) -> String {
    if brand.contains("Intel") {
        if brand.contains("Core i3")
            || brand.contains("Core i5")
            || brand.contains("Core i7")
            || brand.contains("Core i9")
        {
            "Core".to_string()
        } else if brand.contains("Xeon") {
            "Xeon".to_string()
        } else if brand.contains("Pentium") {
            "Pentium".to_string()
        } else if brand.contains("Celeron") {
            "Celeron".to_string()
        } else {
            "Intel".to_string()
        }
    } else if brand.contains("AMD") {
        if brand.contains("Ryzen") {
            "Zen".to_string()
        } else if brand.contains("Threadripper") {
            "Zen".to_string()
        } else if brand.contains("EPYC") {
            "Zen".to_string()
        } else if brand.contains("FX") {
            "Bulldozer".to_string()
        } else if brand.contains("Athlon") {
            "Athlon".to_string()
        } else {
            "AMD".to_string()
        }
    } else {
        "Unknown".to_string()
    }
}

async fn detect_cpu_features() -> SystemResult<Vec<String>> {
    let mut features = Vec::new();

    // Try to get CPU features from /proc/cpuinfo on Linux
    if std::env::consts::OS == "linux" {
        if let Ok(content) = tokio::fs::read_to_string("/proc/cpuinfo").await {
            for line in content.lines() {
                if line.starts_with("flags") || line.starts_with("Features") {
                    let parts: Vec<&str> = line.split(':').collect();
                    if parts.len() > 1 {
                        let flags: Vec<&str> = parts[1].split_whitespace().collect();
                        for flag in flags {
                            if !flag.is_empty() {
                                features.push(flag.to_string());
                            }
                        }
                    }
                    break;
                }
            }
        }
    }

    Ok(features)
}

// Memory Detection Functions
async fn detect_memory_type() -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(content) = tokio::fs::read_to_string("/proc/meminfo").await {
            for line in content.lines() {
                if line.contains("MemTotal") {
                    // Try to detect DDR type from system info
                    if let Ok(dmidecode_output) =
                        Command::new("dmidecode").args(["-t", "memory"]).output()
                    {
                        let output_str = String::from_utf8_lossy(&dmidecode_output.stdout);
                        if output_str.contains("DDR4") {
                            return Ok("DDR4".to_string());
                        } else if output_str.contains("DDR3") {
                            return Ok("DDR3".to_string());
                        } else if output_str.contains("DDR5") {
                            return Ok("DDR5".to_string());
                        }
                    }
                    break;
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_memory_speed() -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Speed:\s*(\d+)\s*MHz")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(speed) = caps.get(1) {
                    return Ok(format!("{} MHz", speed.as_str()));
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_memory_channels() -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Data Width:\s*(\d+)")?;
            let mut channels = 0;
            for caps in re.captures_iter(&output_str) {
                if let Some(width) = caps.get(1) {
                    if let Ok(w) = width.as_str().parse::<u32>() {
                        if w == 64 {
                            channels += 1;
                        }
                    }
                }
            }
            return Ok(channels);
        }
    }
    Ok(0)
}

async fn detect_memory_slots_used() -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Size:\s*(\d+)\s*MB")?;
            let mut used_slots = 0;
            for caps in re.captures_iter(&output_str) {
                if let Some(size) = caps.get(1) {
                    if let Ok(s) = size.as_str().parse::<u32>() {
                        if s > 0 {
                            used_slots += 1;
                        }
                    }
                }
            }
            return Ok(used_slots);
        }
    }
    Ok(0)
}

async fn detect_memory_slots_total() -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Memory Device")?;
            let total_slots = re.captures_iter(&output_str).count() as u32;
            return Ok(total_slots);
        }
    }
    Ok(0)
}

async fn detect_memory_manufacturer() -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Manufacturer:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(manufacturer) = caps.get(1) {
                    let mfg = manufacturer.as_str().trim();
                    if !mfg.is_empty() && mfg != "Not Specified" {
                        return Ok(mfg.to_string());
                    }
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_memory_part_number() -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("dmidecode").args(["-t", "memory"]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Part Number:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(part) = caps.get(1) {
                    let part_num = part.as_str().trim();
                    if !part_num.is_empty() && part_num != "Not Specified" {
                        return Ok(part_num.to_string());
                    }
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

// Storage Detection Functions
async fn detect_storage_manufacturer(device: &str) -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Model Family:\s*(.+)|Device Model:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(family) = caps.get(1) {
                    return Ok(family.as_str().trim().to_string());
                } else if let Some(model) = caps.get(2) {
                    return Ok(model.as_str().trim().to_string());
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_storage_model(device: &str) -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Device Model:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(model) = caps.get(1) {
                    return Ok(model.as_str().trim().to_string());
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_storage_serial(device: &str) -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Serial Number:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(serial) = caps.get(1) {
                    return Ok(serial.as_str().trim().to_string());
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_storage_interface(device: &str) -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Transport protocol:\s*(.+)|Interface:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(protocol) = caps.get(1) {
                    return Ok(protocol.as_str().trim().to_string());
                } else if let Some(interface) = caps.get(2) {
                    return Ok(interface.as_str().trim().to_string());
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_storage_form_factor(device: &str) -> SystemResult<String> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Form Factor:\s*(.+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(form_factor) = caps.get(1) {
                    return Ok(form_factor.as_str().trim().to_string());
                }
            }
        }
    }
    Ok("Unknown".to_string())
}

async fn detect_storage_rotation_speed(device: &str) -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-i", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Rotation Rate:\s*(\d+)\s*rpm")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(speed) = caps.get(1) {
                    if let Ok(rpm) = speed.as_str().parse::<u32>() {
                        return Ok(rpm);
                    }
                }
            }
        }
    }
    Ok(0)
}

async fn detect_storage_temperature(device: &str) -> SystemResult<f32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Temperature_Celsius\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(temp) = caps.get(1) {
                    if let Ok(t) = temp.as_str().parse::<f32>() {
                        return Ok(t);
                    }
                }
            }
        }
    }
    Ok(0.0)
}

async fn detect_storage_power_on_hours(device: &str) -> SystemResult<u64> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Power_On_Hours\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(hours) = caps.get(1) {
                    if let Ok(h) = hours.as_str().parse::<u64>() {
                        return Ok(h);
                    }
                }
            }
        }
    }
    Ok(0)
}

async fn detect_storage_power_cycles(device: &str) -> SystemResult<u64> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Power_Cycle_Count\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(cycles) = caps.get(1) {
                    if let Ok(c) = cycles.as_str().parse::<u64>() {
                        return Ok(c);
                    }
                }
            }
        }
    }
    Ok(0)
}

async fn detect_storage_bad_sectors(device: &str) -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Reallocated_Sector_Ct\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(sectors) = caps.get(1) {
                    if let Ok(s) = sectors.as_str().parse::<u32>() {
                        return Ok(s);
                    }
                }
            }
        }
    }
    Ok(0)
}

async fn detect_storage_reallocated_sectors(device: &str) -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Reallocated_Sector_Ct\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(sectors) = caps.get(1) {
                    if let Ok(s) = sectors.as_str().parse::<u32>() {
                        return Ok(s);
                    }
                }
            }
        }
    }
    Ok(0)
}

async fn detect_storage_pending_sectors(device: &str) -> SystemResult<u32> {
    if std::env::consts::OS == "linux" {
        if let Ok(output) = Command::new("smartctl").args(["-A", device]).output() {
            let output_str = String::from_utf8_lossy(&output.stdout);
            let re = Regex::new(r"Current_Pending_Sector\s+\d+\s+\d+\s+\d+\s+(\d+)")?;
            if let Some(caps) = re.captures(&output_str) {
                if let Some(sectors) = caps.get(1) {
                    if let Ok(s) = sectors.as_str().parse::<u32>() {
                        return Ok(s);
                    }
                }
            }
        }
    }
    Ok(0)
}
