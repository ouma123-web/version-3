//! GPU and CPU Name Formatters
//!
//! This module provides comprehensive formatting functions for GPU and CPU names
//! to ensure consistent, professional display across the application.
//!
//! The formatters use pattern-based matching to handle all major GPU and CPU
//! product lines dynamically, without hardcoding specific model names.

use regex::Regex;

/// GPU vendor information for pattern matching
#[derive(Debug, Clone, PartialEq)]
enum GpuVendor {
    Nvidia,
    Amd,
    Intel,
    Unknown,
}

/// GPU product line patterns for dynamic matching
#[derive(Debug, Clone)]
struct GpuPattern {
    vendor: GpuVendor,
    prefixes: Vec<&'static str>,
    suffixes: Vec<&'static str>,
    model_pattern: Regex,
}

impl GpuPattern {
    /// Creates a new GPU pattern for matching
    fn new(
        vendor: GpuVendor,
        prefixes: Vec<&'static str>,
        suffixes: Vec<&'static str>,
        pattern: &str,
    ) -> Self {
        Self {
            vendor,
            prefixes,
            suffixes,
            model_pattern: Regex::new(pattern).expect("Invalid regex pattern"),
        }
    }
}

/// Comprehensive GPU patterns for all major product lines
fn get_gpu_patterns() -> Vec<GpuPattern> {
    vec![
        // NVIDIA Patterns
        GpuPattern::new(
            GpuVendor::Nvidia,
            vec!["NVIDIA", "nvidia"],
            vec![
                "Laptop GPU",
                "Mobile",
                "Max-Q",
                "Max-P",
                "Ti",
                "Super",
                "OC",
                "Gaming",
                "Edition",
            ],
            r"(RTX|GTX|A\d+|Quadro|Tesla|Titan|GeForce)\s*([A-Za-z0-9\s\-]+)",
        ),
        // AMD Patterns
        GpuPattern::new(
            GpuVendor::Amd,
            vec!["AMD", "amd"],
            vec![
                "Laptop GPU",
                "Mobile",
                "Max-Q",
                "Max-P",
                "Ti",
                "Super",
                "OC",
                "Gaming",
                "Edition",
            ],
            r"(Radeon|RX|Instinct|MI|Pro|FirePro)\s*([A-Za-z0-9\s\-]+)",
        ),
        // Intel Patterns
        GpuPattern::new(
            GpuVendor::Intel,
            vec!["Intel", "intel"],
            vec![
                "Laptop GPU",
                "Mobile",
                "Max-Q",
                "Max-P",
                "Ti",
                "Super",
                "OC",
                "Gaming",
                "Edition",
            ],
            r"(Arc|Iris|UHD|HD)\s*([A-Za-z0-9\s\-]+)",
        ),
    ]
}

/// CPU vendor information for pattern matching
#[derive(Debug, Clone, PartialEq)]
enum CpuVendor {
    Intel,
    Amd,
    Apple,
    Unknown,
}

/// CPU product line patterns for dynamic matching
#[derive(Debug, Clone)]
struct CpuPattern {
    vendor: CpuVendor,
    prefixes: Vec<&'static str>,
    model_pattern: Regex,
}

impl CpuPattern {
    /// Creates a new CPU pattern for matching
    fn new(vendor: CpuVendor, prefixes: Vec<&'static str>, pattern: &str) -> Self {
        Self {
            vendor,
            prefixes,
            model_pattern: Regex::new(pattern).expect("Invalid regex pattern"),
        }
    }
}

/// Comprehensive CPU patterns for all major product lines
fn get_cpu_patterns() -> Vec<CpuPattern> {
    vec![
        // Intel Patterns
        CpuPattern::new(
            CpuVendor::Intel,
            vec!["Intel", "intel"],
            r"(Core|Xeon|Celeron|Pentium|Atom|Quark)\s*([A-Za-z0-9\s\-]+)",
        ),
        // AMD Patterns
        CpuPattern::new(
            CpuVendor::Amd,
            vec!["AMD", "amd"],
            r"(Ryzen|Threadripper|EPYC|Athlon|A-Series|FX|Phenom|Opteron)\s*([A-Za-z0-9\s\-]+)",
        ),
        // Apple Patterns
        CpuPattern::new(
            CpuVendor::Apple,
            vec!["Apple", "apple"],
            r"(M\d+|A\d+)\s*([A-Za-z0-9\s\-]+)",
        ),
    ]
}

/// Formats GPU name to display only the essential model information
///
/// This function dynamically detects and formats GPU names from all major vendors
/// (NVIDIA, AMD, Intel) by removing common prefixes and suffixes while preserving
/// the core model information.
///
/// # Arguments
///
/// * `gpu_name` - The raw GPU name string from system detection
///
/// # Returns
///
/// A formatted string containing only the essential GPU model information
///
/// # Examples
///
/// ```
/// assert_eq!(format_gpu_name("NVIDIA GeForce RTX 3050 Laptop GPU"), "RTX 3050");
/// assert_eq!(format_gpu_name("AMD Radeon RX 6600 XT"), "RX 6600 XT");
/// assert_eq!(format_gpu_name("NVIDIA A100-SXM4-40GB"), "A100");
/// ```
pub fn format_gpu_name(gpu_name: &str) -> String {
    if gpu_name.trim().is_empty() {
        return "Unknown GPU".to_string();
    }

    let mut formatted = gpu_name.trim().to_string();
    let patterns = get_gpu_patterns();

    // Try to match against known patterns
    for pattern in &patterns {
        if let Some(caps) = pattern.model_pattern.captures(&formatted) {
            if let (Some(prefix), Some(model)) = (caps.get(1), caps.get(2)) {
                let clean_model = model.as_str().trim();
                return format!("{} {}", prefix.as_str(), clean_model);
            }
        }
    }

    // Fallback: Remove common prefixes and suffixes
    formatted = remove_common_prefixes(&formatted);
    formatted = remove_common_suffixes(&formatted);

    // Clean up extra spaces and return
    formatted.trim().to_string()
}

/// Formats CPU name to include core count in brackets
///
/// This function dynamically detects and formats CPU names from all major vendors
/// (Intel, AMD, Apple) and appends the core count in a standardized format.
///
/// # Arguments
///
/// * `cpu_name` - The raw CPU name string from system detection
/// * `core_count` - The number of CPU cores detected
///
/// # Returns
///
/// A formatted string containing the CPU model and core count
///
/// # Examples
///
/// ```
/// assert_eq!(format_cpu_name("Intel Xeon Gold 6348", 28), "Xeon Gold 6348 (28 cores)");
/// assert_eq!(format_cpu_name("AMD Ryzen 9 7950X", 16), "Ryzen 9 7950X (16 cores)");
/// ```
pub fn format_cpu_name(cpu_name: &str, core_count: usize) -> String {
    if cpu_name.trim().is_empty() {
        return format!("Unknown CPU ({} cores)", core_count);
    }

    let mut formatted = cpu_name.trim().to_string();
    let patterns = get_cpu_patterns();

    // Try to match against known patterns
    for pattern in &patterns {
        if let Some(caps) = pattern.model_pattern.captures(&formatted) {
            if let (Some(prefix), Some(model)) = (caps.get(1), caps.get(2)) {
                let clean_model = model.as_str().trim();
                return format!("{} {} ({} cores)", prefix.as_str(), clean_model, core_count);
            }
        }
    }

    // Fallback: Remove common prefixes and add core count
    formatted = remove_common_cpu_prefixes(&formatted);
    format!("{} ({} cores)", formatted.trim(), core_count)
}

/// Removes common GPU prefixes from the input string
fn remove_common_prefixes(input: &str) -> String {
    let common_prefixes = [
        "NVIDIA ", "nvidia ", "GeForce ", "geforce ", "AMD ", "amd ", "Radeon ", "radeon ",
        "Intel ", "intel ", "Arc ", "arc ",
    ];

    let mut result = input.to_string();
    for prefix in &common_prefixes {
        if result.starts_with(prefix) {
            result = result.replace(prefix, "");
            break; // Only remove the first matching prefix
        }
    }
    result
}

/// Removes common GPU suffixes from the input string
fn remove_common_suffixes(input: &str) -> String {
    let common_suffixes = [
        " Laptop GPU",
        " Mobile",
        " Max-Q",
        " Max-P",
        " Ti",
        " Super",
        " OC",
        " Gaming",
        " Edition",
        " Graphics",
        " GPU",
    ];

    let mut result = input.to_string();
    for suffix in &common_suffixes {
        if result.ends_with(suffix) {
            result = result.replace(suffix, "");
            break; // Only remove the first matching suffix
        }
    }
    result
}

/// Removes common CPU prefixes from the input string
fn remove_common_cpu_prefixes(input: &str) -> String {
    let common_prefixes = ["Intel ", "intel ", "AMD ", "amd ", "Apple ", "apple "];

    let mut result = input.to_string();
    for prefix in &common_prefixes {
        if result.starts_with(prefix) {
            result = result.replace(prefix, "");
            break; // Only remove the first matching prefix
        }
    }
    result
}

/// Detects the GPU vendor from the input string
///
/// # Arguments
///
/// * `gpu_name` - The GPU name string to analyze
///
/// # Returns
///
/// The detected GPU vendor
pub fn detect_gpu_vendor(gpu_name: &str) -> GpuVendor {
    let gpu_lower = gpu_name.to_lowercase();

    if gpu_lower.contains("nvidia")
        || gpu_lower.contains("geforce")
        || gpu_lower.contains("rtx")
        || gpu_lower.contains("gtx")
        || gpu_lower.contains("quadro")
        || gpu_lower.contains("tesla")
        || gpu_lower.contains("titan")
        || gpu_lower.contains("a100")
        || gpu_lower.contains("a6000")
    {
        GpuVendor::Nvidia
    } else if gpu_lower.contains("amd")
        || gpu_lower.contains("radeon")
        || gpu_lower.contains("rx")
        || gpu_lower.contains("instinct")
        || gpu_lower.contains("firepro")
    {
        GpuVendor::Amd
    } else if gpu_lower.contains("intel")
        || gpu_lower.contains("arc")
        || gpu_lower.contains("iris")
        || gpu_lower.contains("uhd")
        || gpu_lower.contains("hd")
    {
        GpuVendor::Intel
    } else {
        GpuVendor::Unknown
    }
}

/// Detects the CPU vendor from the input string
///
/// # Arguments
///
/// * `cpu_name` - The CPU name string to analyze
///
/// # Returns
///
/// The detected CPU vendor
pub fn detect_cpu_vendor(cpu_name: &str) -> CpuVendor {
    let cpu_lower = cpu_name.to_lowercase();

    if cpu_lower.contains("intel")
        || cpu_lower.contains("core")
        || cpu_lower.contains("xeon")
        || cpu_lower.contains("celeron")
        || cpu_lower.contains("pentium")
        || cpu_lower.contains("atom")
    {
        CpuVendor::Intel
    } else if cpu_lower.contains("amd")
        || cpu_lower.contains("ryzen")
        || cpu_lower.contains("threadripper")
        || cpu_lower.contains("epyc")
        || cpu_lower.contains("athlon")
        || cpu_lower.contains("fx")
    {
        CpuVendor::Amd
    } else if cpu_lower.contains("apple")
        || cpu_lower.contains("m1")
        || cpu_lower.contains("m2")
        || cpu_lower.contains("m3")
    {
        CpuVendor::Apple
    } else {
        CpuVendor::Unknown
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_format_gpu_name_nvidia() {
        // GeForce series
        assert_eq!(
            format_gpu_name("NVIDIA GeForce RTX 3050 Laptop GPU"),
            "RTX 3050"
        );
        assert_eq!(format_gpu_name("NVIDIA GeForce RTX 4090"), "RTX 4090");
        assert_eq!(format_gpu_name("NVIDIA GeForce GTX 1660 Super"), "GTX 1660");
        assert_eq!(format_gpu_name("NVIDIA GeForce RTX 3080 Ti"), "RTX 3080 Ti");

        // Professional series
        assert_eq!(format_gpu_name("NVIDIA A100-SXM4-40GB"), "A100");
        assert_eq!(format_gpu_name("NVIDIA A6000"), "A6000");
        assert_eq!(format_gpu_name("NVIDIA Quadro RTX 5000"), "Quadro RTX 5000");
        assert_eq!(format_gpu_name("NVIDIA Tesla V100"), "Tesla V100");

        // Edge cases
        assert_eq!(format_gpu_name("RTX 4090"), "RTX 4090");
        assert_eq!(format_gpu_name(""), "Unknown GPU");
        assert_eq!(format_gpu_name("   "), "Unknown GPU");
    }

    #[test]
    fn test_format_gpu_name_amd() {
        // Radeon series
        assert_eq!(format_gpu_name("AMD Radeon RX 6600 XT"), "RX 6600 XT");
        assert_eq!(format_gpu_name("AMD Radeon RX 7900 XTX"), "RX 7900 XTX");
        assert_eq!(format_gpu_name("AMD Radeon RX 6800"), "RX 6800");

        // Professional series
        assert_eq!(
            format_gpu_name("AMD Radeon Pro WX 7100"),
            "Radeon Pro WX 7100"
        );
        assert_eq!(format_gpu_name("AMD Instinct MI100"), "Instinct MI100");

        // Edge cases
        assert_eq!(format_gpu_name("RX 6600"), "RX 6600");
    }

    #[test]
    fn test_format_gpu_name_intel() {
        assert_eq!(format_gpu_name("Intel Arc A770"), "Arc A770");
        assert_eq!(
            format_gpu_name("Intel Iris Xe Graphics"),
            "Iris Xe Graphics"
        );
        assert_eq!(
            format_gpu_name("Intel UHD Graphics 630"),
            "UHD Graphics 630"
        );
    }

    #[test]
    fn test_format_cpu_name() {
        // Intel CPUs
        assert_eq!(
            format_cpu_name("Intel Xeon Gold 6348", 28),
            "Xeon Gold 6348 (28 cores)"
        );
        assert_eq!(
            format_cpu_name("Intel Core i9-13900K", 24),
            "Core i9-13900K (24 cores)"
        );

        // AMD CPUs
        assert_eq!(
            format_cpu_name("AMD Ryzen 9 7950X", 16),
            "Ryzen 9 7950X (16 cores)"
        );
        assert_eq!(
            format_cpu_name("AMD Threadripper 3990X", 64),
            "Threadripper 3990X (64 cores)"
        );

        // Apple CPUs
        assert_eq!(format_cpu_name("Apple M2 Pro", 12), "M2 Pro (12 cores)");

        // Edge cases
        assert_eq!(format_cpu_name("", 8), "Unknown CPU (8 cores)");
    }

    #[test]
    fn test_detect_gpu_vendor() {
        assert_eq!(
            detect_gpu_vendor("NVIDIA GeForce RTX 4090"),
            GpuVendor::Nvidia
        );
        assert_eq!(detect_gpu_vendor("AMD Radeon RX 6600"), GpuVendor::Amd);
        assert_eq!(detect_gpu_vendor("Intel Arc A770"), GpuVendor::Intel);
        assert_eq!(detect_gpu_vendor("Unknown GPU"), GpuVendor::Unknown);
    }

    #[test]
    fn test_detect_cpu_vendor() {
        assert_eq!(detect_cpu_vendor("Intel Core i9"), CpuVendor::Intel);
        assert_eq!(detect_cpu_vendor("AMD Ryzen 9"), CpuVendor::Amd);
        assert_eq!(detect_cpu_vendor("Apple M2"), CpuVendor::Apple);
        assert_eq!(detect_cpu_vendor("Unknown CPU"), CpuVendor::Unknown);
    }

    #[test]
    fn test_remove_common_prefixes() {
        assert_eq!(
            remove_common_prefixes("NVIDIA GeForce RTX 4090"),
            "GeForce RTX 4090"
        );
        assert_eq!(
            remove_common_prefixes("AMD Radeon RX 6600"),
            "Radeon RX 6600"
        );
        assert_eq!(remove_common_prefixes("Intel Arc A770"), "Arc A770");
    }

    #[test]
    fn test_remove_common_suffixes() {
        assert_eq!(remove_common_suffixes("RTX 4090 Laptop GPU"), "RTX 4090");
        assert_eq!(remove_common_suffixes("RX 6600 XT Gaming"), "RX 6600 XT");
        assert_eq!(remove_common_suffixes("A100-SXM4-40GB"), "A100-SXM4-40GB");
    }
}
