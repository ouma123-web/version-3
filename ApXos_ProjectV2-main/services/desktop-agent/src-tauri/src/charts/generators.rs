//! Chart generators for specific use cases

use super::types::*;
use super::{ChartGenerator, ChartResult};
use crate::system::types::{CpuInfo, GpuInfo, MemoryInfo};
use chrono::{DateTime, Duration, Utc};

/// Generate charts specifically for system performance monitoring
pub struct SystemPerformanceCharts {
    generator: ChartGenerator,
}

impl SystemPerformanceCharts {
    /// Create a new system performance chart generator
    pub fn new(width: u32, height: u32) -> Self {
        Self {
            generator: ChartGenerator::new(width, height),
        }
    }

    /// Generate a GPU utilization trend chart
    pub fn generate_gpu_utilization_chart(
        &self,
        _gpu_data: &[GpuInfo],
        historical_data: &[(DateTime<Utc>, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let points: Vec<DataPoint> = historical_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator.generate_line_chart(
            &time_series,
            "GPU Utilization Trend",
            "Usage (%)",
            output_path,
        )
    }

    /// Generate a memory usage chart
    pub fn generate_memory_usage_chart(
        &self,
        _memory_info: &MemoryInfo,
        historical_data: &[(DateTime<Utc>, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let points: Vec<DataPoint> = historical_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator.generate_line_chart(
            &time_series,
            "Memory Usage Trend",
            "Usage (%)",
            output_path,
        )
    }

    /// Generate a CPU usage chart
    pub fn generate_cpu_usage_chart(
        &self,
        _cpu_info: &CpuInfo,
        historical_data: &[(DateTime<Utc>, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let points: Vec<DataPoint> = historical_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator.generate_line_chart(
            &time_series,
            "CPU Usage Trend",
            "Usage (%)",
            output_path,
        )
    }

    /// Generate a comprehensive system overview chart
    pub fn generate_system_overview_chart(
        &self,
        metrics: &PerformanceMetrics,
        output_path: &str,
    ) -> ChartResult<()> {
        let multi_line_data = metrics.to_multi_line_data();

        self.generator.generate_multi_line_chart(
            &multi_line_data,
            "System Performance Overview",
            "Usage (%)",
            output_path,
        )
    }

    /// Generate earnings trend chart
    pub fn generate_earnings_trend_chart(
        &self,
        earnings_data: &[(DateTime<Utc>, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let points: Vec<DataPoint> = earnings_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator.generate_line_chart(
            &time_series,
            "Earnings Trend",
            "Earnings ($)",
            output_path,
        )
    }

    /// Generate job type distribution chart
    pub fn generate_job_distribution_chart(
        &self,
        job_types: &[(String, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let bars: Vec<BarData> = job_types
            .iter()
            .map(|(label, value)| BarData {
                label: label.clone(),
                value: *value,
            })
            .collect();

        let bar_chart_data = BarChartData::new(bars);

        self.generator.generate_bar_chart(
            &bar_chart_data,
            "Job Type Distribution",
            "Count",
            output_path,
        )
    }

    /// Generate temperature monitoring chart
    pub fn generate_temperature_chart(
        &self,
        temperature_data: &[(DateTime<Utc>, f32)],
        component_name: &str,
        output_path: &str,
    ) -> ChartResult<()> {
        let points: Vec<DataPoint> = temperature_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator.generate_line_chart(
            &time_series,
            &format!("{} Temperature Trend", component_name),
            "Temperature (°C)",
            output_path,
        )
    }

    /// Generate network throughput chart
    pub fn generate_network_throughput_chart(
        &self,
        upload_data: &[(DateTime<Utc>, f32)],
        download_data: &[(DateTime<Utc>, f32)],
        output_path: &str,
    ) -> ChartResult<()> {
        let upload_points: Vec<DataPoint> = upload_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let download_points: Vec<DataPoint> = download_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let series = vec![
            DataSeries::new("Upload".to_string(), upload_points),
            DataSeries::new("Download".to_string(), download_points),
        ];

        let multi_line_data = MultiLineData::new(series);

        self.generator.generate_multi_line_chart(
            &multi_line_data,
            "Network Throughput",
            "Throughput (Mbps)",
            output_path,
        )
    }

    /// Generate SVG chart for web display
    pub fn generate_svg_earnings_chart(
        &self,
        earnings_data: &[(DateTime<Utc>, f32)],
    ) -> ChartResult<String> {
        let points: Vec<DataPoint> = earnings_data
            .iter()
            .map(|(timestamp, value)| DataPoint {
                timestamp: *timestamp,
                value: *value,
            })
            .collect();

        let time_series = TimeSeriesData::new(points);

        self.generator
            .generate_svg_line_chart(&time_series, "Earnings Trend", "Earnings ($)")
    }
}

/// Generate sample data for testing and demonstration
pub fn generate_sample_performance_data() -> PerformanceMetrics {
    let mut metrics = PerformanceMetrics::new();
    let now = Utc::now();
    let mut rng = rand::thread_rng();

    // Generate 100 data points over the last 100 minutes
    for i in 0..100 {
        let timestamp = now - Duration::minutes(100 - i);

        // CPU usage with some randomness and patterns
        let cpu_base = 40.0 + 20.0 * ((i as f32) / 10.0).sin();
        let cpu_noise = 10.0 * (rng.gen::<f32>() - 0.5);
        metrics.add_cpu_usage(timestamp, cpu_base + cpu_noise);

        // Memory usage with gradual increase
        let memory_base = 30.0 + (i as f32) * 0.3;
        let memory_noise = 5.0 * (rng.gen::<f32>() - 0.5);
        metrics.add_memory_usage(timestamp, memory_base + memory_noise);

        // GPU usage with workload spikes
        let gpu_base = if i % 20 < 10 { 80.0 } else { 20.0 };
        let gpu_noise = 15.0 * (rng.gen::<f32>() - 0.5);
        metrics.add_gpu_usage(timestamp, gpu_base + gpu_noise);
    }

    metrics
}

/// Generate sample earnings data
pub fn generate_sample_earnings_data() -> Vec<(DateTime<Utc>, f32)> {
    let now = Utc::now();
    let mut earnings = Vec::new();
    let mut rng = rand::thread_rng();

    // Generate daily earnings for the last 30 days
    for i in 0..30 {
        let timestamp = now - Duration::days(30 - i);
        let base_earnings = 50.0 + 30.0 * ((i as f32) / 5.0).sin();
        let earnings_variation = 20.0 * rng.gen::<f32>();
        earnings.push((timestamp, base_earnings + earnings_variation));
    }

    earnings
}

/// Generate sample job distribution data
pub fn generate_sample_job_distribution() -> Vec<(String, f32)> {
    vec![
        ("AI Training".to_string(), 35.0),
        ("Rendering".to_string(), 25.0),
        ("Crypto Mining".to_string(), 20.0),
        ("Scientific Computing".to_string(), 15.0),
        ("Machine Learning".to_string(), 5.0),
    ]
}

use rand::Rng;
