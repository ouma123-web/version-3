use thiserror::Error;

#[derive(Error, Debug, Clone, serde::Serialize, serde::Deserialize)]
pub enum SystemError {
    #[error("Hardware detection failed: {component} - {reason}")]
    HardwareDetectionFailed { component: String, reason: String },

    #[error("GPU detection error: {vendor} - {reason}")]
    GpuDetectionError { vendor: String, reason: String },

    #[error("CUDA detection failed: {reason}")]
    CudaDetectionError { reason: String },

    #[error("ROCm detection failed: {reason}")]
    RocmDetectionError { reason: String },

    #[error("Storage detection failed: {device} - {reason}")]
    StorageDetectionError { device: String, reason: String },

    #[error("Network detection failed: {interface} - {reason}")]
    NetworkDetectionError { interface: String, reason: String },

    #[error("CPU information collection failed: {reason}")]
    CpuInfoError { reason: String },

    #[error("Memory information collection failed: {reason}")]
    MemoryInfoError { reason: String },

    #[error("Command execution failed: {command} - {reason}")]
    CommandExecutionError { command: String, reason: String },

    #[error("File system access failed: {path} - {reason}")]
    FileSystemError { path: String, reason: String },

    #[error("Permission denied: {operation} - {resource}")]
    PermissionDenied { operation: String, resource: String },

    #[error("Platform-specific error: {platform} - {reason}")]
    PlatformError { platform: String, reason: String },

    #[error("Data parsing failed: {data_type} - {reason}")]
    DataParsingError { data_type: String, reason: String },

    #[error("Network connectivity failed: {operation} - {reason}")]
    NetworkError { operation: String, reason: String },

    #[error("System resource exhausted: {resource} - {reason}")]
    ResourceExhausted { resource: String, reason: String },

    #[error("Operation timed out: {operation} - {duration}ms")]
    TimeoutError { operation: String, duration: u64 },

    #[error("Configuration error: {setting} - {reason}")]
    ConfigurationError { setting: String, reason: String },

    #[error("System error: {reason}")]
    SystemError { reason: String },

    #[error("Unknown error: {reason}")]
    UnknownError { reason: String },

    #[error("Regex error: {0}")]
    Regex(String),
}

pub type SystemResult<T> = Result<T, SystemError>;

impl SystemError {
    pub fn gpu_detection(vendor: &str, reason: &str) -> Self {
        Self::GpuDetectionError {
            vendor: vendor.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn cuda_detection(reason: &str) -> Self {
        Self::CudaDetectionError {
            reason: reason.to_string(),
        }
    }

    pub fn rocm_detection(reason: &str) -> Self {
        Self::RocmDetectionError {
            reason: reason.to_string(),
        }
    }

    pub fn hardware_detection(component: &str, reason: &str) -> Self {
        Self::HardwareDetectionFailed {
            component: component.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn command_execution(command: &str, reason: &str) -> Self {
        Self::CommandExecutionError {
            command: command.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn file_system(path: &str, reason: &str) -> Self {
        Self::FileSystemError {
            path: path.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn permission_denied(operation: &str, resource: &str) -> Self {
        Self::PermissionDenied {
            operation: operation.to_string(),
            resource: resource.to_string(),
        }
    }

    pub fn platform(platform: &str, reason: &str) -> Self {
        Self::PlatformError {
            platform: platform.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn data_parsing(data_type: &str, reason: &str) -> Self {
        Self::DataParsingError {
            data_type: data_type.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn network(operation: &str, reason: &str) -> Self {
        Self::NetworkError {
            operation: operation.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn timeout(operation: &str, duration_ms: u64) -> Self {
        Self::TimeoutError {
            operation: operation.to_string(),
            duration: duration_ms,
        }
    }

    pub fn configuration(setting: &str, reason: &str) -> Self {
        Self::ConfigurationError {
            setting: setting.to_string(),
            reason: reason.to_string(),
        }
    }

    pub fn system(reason: &str) -> Self {
        Self::SystemError {
            reason: reason.to_string(),
        }
    }

    pub fn unknown(reason: &str) -> Self {
        Self::UnknownError {
            reason: reason.to_string(),
        }
    }
}

impl From<regex::Error> for SystemError {
    fn from(err: regex::Error) -> Self {
        Self::Regex(err.to_string())
    }
}
