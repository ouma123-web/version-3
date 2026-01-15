use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemInfo {
    pub os: OsInfo,
    pub cpu: CpuInfo,
    pub memory: MemoryInfo,
    pub storage: Vec<StorageInfo>,
    pub gpus: Vec<GpuInfo>,
    pub network: NetworkInfo,
    pub uptime: Option<UptimeInfo>,
    pub network_speed: Option<NetworkSpeedInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OsInfo {
    pub platform: String,
    pub version: String,
    pub arch: String,
    pub kernel_version: String,
    pub hostname: String,
    pub boot_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CpuInfo {
    pub model: String,
    pub cores: usize,
    pub threads: usize,
    pub frequency: String,
    pub usage_percent: f32,
    pub temperature: Option<f32>,
    pub cache_l1: Option<String>,
    pub cache_l2: Option<String>,
    pub cache_l3: Option<String>,
    pub architecture: Option<String>,
    pub microarchitecture: Option<String>,
    pub features: Vec<String>,
    pub max_frequency: Option<String>,
    pub min_frequency: Option<String>,
    pub current_frequency: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryInfo {
    pub total: String,
    pub available: String,
    pub used: String,
    pub usage_percent: f32,
    pub swap_total: String,
    pub swap_used: String,
    pub swap_usage_percent: f32,
    pub memory_type: Option<String>,
    pub memory_speed: Option<String>,
    pub memory_channels: Option<u32>,
    pub memory_slots_used: Option<u32>,
    pub memory_slots_total: Option<u32>,
    pub memory_manufacturer: Option<String>,
    pub memory_part_number: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StorageInfo {
    pub device: String,
    pub total: String,
    pub available: String,
    pub used: String,
    pub type_: String,
    pub usage_percent: f32,
    pub read_speed: Option<String>,
    pub write_speed: Option<String>,
    pub health_status: Option<String>,
    pub manufacturer: Option<String>,
    pub model: Option<String>,
    pub serial_number: Option<String>,
    pub interface_type: Option<String>,
    pub form_factor: Option<String>,
    pub rotation_speed: Option<u32>,
    pub temperature: Option<f32>,
    pub power_on_hours: Option<u64>,
    pub power_cycle_count: Option<u64>,
    pub bad_sectors: Option<u32>,
    pub reallocated_sectors: Option<u32>,
    pub pending_sectors: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuInfo {
    pub name: String,
    pub vendor: String,
    pub pci_bus_id: Option<String>,
    pub device_index: Option<u32>,
    pub memory: String,
    pub memory_used: Option<String>,
    pub memory_usage_percent: Option<f32>,
    pub driver: String,
    pub cuda_version: Option<String>,
    pub compute_capability: Option<String>,
    pub temperature: Option<f32>,
    pub utilization: Option<f32>,
    pub power_usage: Option<f32>,
    pub power_limit: Option<f32>,
    pub health: Option<String>,
    pub is_dedicated: bool,
    pub memory_type: Option<String>,
    pub memory_bandwidth: Option<String>,
    pub base_clock: Option<f32>,
    pub boost_clock: Option<f32>,
    pub memory_clock: Option<f32>,
    pub shader_cores: Option<u32>,
    pub texture_units: Option<u32>,
    pub rop_units: Option<u32>,
    pub tmu_units: Option<u32>,
    pub l2_cache: Option<String>,
    pub bus_width: Option<u32>,
    pub pci_slot: Option<String>,
    pub bios_version: Option<String>,
    pub vbios_version: Option<String>,
    pub driver_date: Option<String>,
    pub driver_branch: Option<String>,
    pub rocm_version: Option<String>,
    pub opencl_version: Option<String>,
    pub vulkan_version: Option<String>,
    pub directx_version: Option<String>,
    pub opengl_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInfo {
    pub hostname: String,
    pub ip_address: String,
    pub public_ip: String,
    pub dns_servers: String,
    pub interfaces: Vec<NetworkInterface>,
    pub total_upload: u64,
    pub total_download: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInterface {
    pub name: String,
    pub ip_address: String,
    pub mac_address: String,
    pub connection_type: String,
    pub upload_speed: String,
    pub download_speed: String,
    pub is_active: bool,
    pub bytes_sent: u64,
    pub bytes_received: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UptimeInfo {
    pub uptime_seconds: u64,
    pub uptime_formatted: String,
    pub boot_time: String,
    pub reliability_score: f32,
    pub uptime_category: String,
    pub last_reboot_reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkSpeedInfo {
    pub download_speed_mbps: f32,
    pub upload_speed_mbps: f32,
    pub ping_ms: f32,
    pub server_location: String,
    pub test_timestamp: String,
}
