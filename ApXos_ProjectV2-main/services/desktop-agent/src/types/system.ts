export interface SystemInfo {
  os: OsInfo;
  cpu: CpuInfo;
  memory: MemoryInfo;
  storage: StorageInfo[];
  gpus: GpuInfo[];
  network: NetworkInfo;
  uptime?: UptimeInfo;
  network_speed?: NetworkSpeedInfo;
}

export interface OsInfo {
  platform: string;
  version: string;
  arch: string;
  kernel_version: string;
  hostname: string;
  boot_time: string;
}

export interface CpuInfo {
  model: string;
  cores: number;
  threads: number;
  frequency: string;
  usage_percent: number;
  temperature?: number;
  cache_l1?: string;
  cache_l2?: string;
  cache_l3?: string;
  architecture?: string;
  microarchitecture?: string;
  features: string[];
  max_frequency?: string;
  min_frequency?: string;
  current_frequency?: string;
}

export interface MemoryInfo {
  total: string;
  available: string;
  used: string;
  usage_percent: number;
  swap_total: string;
  swap_used: string;
  swap_usage_percent: number;
  memory_type?: string;
  memory_speed?: string;
  memory_channels?: number;
  memory_slots_used?: number;
  memory_slots_total?: number;
  memory_manufacturer?: string;
  memory_part_number?: string;
}

export interface StorageInfo {
  device: string;
  total: string;
  available: string;
  used: string;
  type_: string;
  usage_percent: number;
  read_speed?: string;
  write_speed?: string;
  health_status?: string;
  manufacturer?: string;
  model?: string;
  serial_number?: string;
  interface_type?: string;
  form_factor?: string;
  rotation_speed?: number;
  temperature?: number;
  power_on_hours?: number;
  power_cycle_count?: number;
  bad_sectors?: number;
  reallocated_sectors?: number;
  pending_sectors?: number;
}

export interface GpuInfo {
  name: string;
  vendor: string;
  pci_bus_id?: string;
  device_index?: number;
  memory: string;
  memory_used?: string;
  memory_usage_percent?: number;
  driver: string;
  cuda_version?: string;
  compute_capability?: string;
  temperature?: number;
  utilization?: number;
  power_usage?: number;
  power_limit?: number;
  health?: string;
  is_dedicated: boolean;
  memory_type?: string;
  memory_bandwidth?: string;
  base_clock?: number;
  boost_clock?: number;
  memory_clock?: number;
  shader_cores?: number;
  texture_units?: number;
  rop_units?: number;
  tmu_units?: number;
  l2_cache?: string;
  bus_width?: number;
  pci_slot?: string;
  bios_version?: string;
  vbios_version?: string;
  driver_date?: string;
  driver_branch?: string;
  rocm_version?: string;
  opencl_version?: string;
  vulkan_version?: string;
  directx_version?: string;
  opengl_version?: string;
}

export interface NetworkInfo {
  hostname: string;
  ip_address: string;
  public_ip: string;
  dns_servers: string;
  interfaces: NetworkInterface[];
  total_upload: number;
  total_download: number;
}

export interface NetworkInterface {
  name: string;
  ip_address: string;
  mac_address: string;
  connection_type: string;
  upload_speed: string;
  download_speed: string;
  is_active: boolean;
  bytes_sent: number;
  bytes_received: number;
}

export interface UptimeInfo {
  uptime_seconds: number;
  uptime_formatted: string;
  boot_time: string;
  reliability_score: number;
  uptime_category: string;
  last_reboot_reason?: string;
}

export interface NetworkSpeedInfo {
  download_speed_mbps: number;
  upload_speed_mbps: number;
  ping_ms: number;
  server_location: string;
  test_timestamp: string;
}

