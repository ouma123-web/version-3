//! Chart data types and structures

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

/// A single data point in a time series
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DataPoint {
    pub timestamp: DateTime<Utc>,
    pub value: f32,
}

/// Time series data for line charts
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TimeSeriesData {
    pub points: Vec<DataPoint>,
    pub min_value: f32,
    pub max_value: f32,
}

impl TimeSeriesData {
    /// Create new time series data from a vector of data points
    pub fn new(points: Vec<DataPoint>) -> Self {
        let min_value = points.iter().map(|p| p.value).fold(f32::INFINITY, f32::min);
        let max_value = points
            .iter()
            .map(|p| p.value)
            .fold(f32::NEG_INFINITY, f32::max);

        Self {
            points,
            min_value: if min_value.is_finite() {
                min_value
            } else {
                0.0
            },
            max_value: if max_value.is_finite() {
                max_value
            } else {
                100.0
            },
        }
    }

    /// Add a new data point to the series
    pub fn add_point(&mut self, point: DataPoint) {
        self.min_value = self.min_value.min(point.value);
        self.max_value = self.max_value.max(point.value);
        self.points.push(point);
    }

    /// Keep only the last N points (useful for sliding window)
    pub fn truncate_to_last_n(&mut self, n: usize) {
        if self.points.len() > n {
            self.points.drain(0..self.points.len() - n);
            // Recalculate min/max after truncation
            self.min_value = self
                .points
                .iter()
                .map(|p| p.value)
                .fold(f32::INFINITY, f32::min);
            self.max_value = self
                .points
                .iter()
                .map(|p| p.value)
                .fold(f32::NEG_INFINITY, f32::max);
        }
    }
}

/// A single bar in a bar chart
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BarData {
    pub label: String,
    pub value: f32,
}

/// Bar chart data
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BarChartData {
    pub bars: Vec<BarData>,
}

impl BarChartData {
    /// Create new bar chart data
    pub fn new(bars: Vec<BarData>) -> Self {
        Self { bars }
    }

    /// Add a new bar to the chart
    pub fn add_bar(&mut self, label: String, value: f32) {
        self.bars.push(BarData { label, value });
    }
}

/// A named series of data points for multi-line charts
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DataSeries {
    pub name: String,
    pub points: Vec<DataPoint>,
}

impl DataSeries {
    /// Create a new data series
    pub fn new(name: String, points: Vec<DataPoint>) -> Self {
        Self { name, points }
    }

    /// Add a data point to the series
    pub fn add_point(&mut self, point: DataPoint) {
        self.points.push(point);
    }
}

/// Multi-line chart data
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MultiLineData {
    pub series: Vec<DataSeries>,
}

impl MultiLineData {
    /// Create new multi-line chart data
    pub fn new(series: Vec<DataSeries>) -> Self {
        Self { series }
    }

    /// Add a new data series
    pub fn add_series(&mut self, series: DataSeries) {
        self.series.push(series);
    }
}

/// Chart configuration options
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ChartConfig {
    pub width: u32,
    pub height: u32,
    pub title: String,
    pub x_axis_label: String,
    pub y_axis_label: String,
    pub show_legend: bool,
    pub show_grid: bool,
}

impl Default for ChartConfig {
    fn default() -> Self {
        Self {
            width: 800,
            height: 400,
            title: "Chart".to_string(),
            x_axis_label: "X Axis".to_string(),
            y_axis_label: "Y Axis".to_string(),
            show_legend: true,
            show_grid: true,
        }
    }
}

/// Performance metrics for system monitoring
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceMetrics {
    pub cpu_usage: Vec<DataPoint>,
    pub memory_usage: Vec<DataPoint>,
    pub gpu_usage: Vec<DataPoint>,
    pub network_throughput: Vec<DataPoint>,
    pub storage_usage: Vec<DataPoint>,
}

impl PerformanceMetrics {
    /// Create new empty performance metrics
    pub fn new() -> Self {
        Self {
            cpu_usage: Vec::new(),
            memory_usage: Vec::new(),
            gpu_usage: Vec::new(),
            network_throughput: Vec::new(),
            storage_usage: Vec::new(),
        }
    }

    /// Add CPU usage data point
    pub fn add_cpu_usage(&mut self, timestamp: DateTime<Utc>, usage: f32) {
        self.cpu_usage.push(DataPoint {
            timestamp,
            value: usage.clamp(0.0, 100.0),
        });
    }

    /// Add memory usage data point
    pub fn add_memory_usage(&mut self, timestamp: DateTime<Utc>, usage: f32) {
        self.memory_usage.push(DataPoint {
            timestamp,
            value: usage.clamp(0.0, 100.0),
        });
    }

    /// Add GPU usage data point
    pub fn add_gpu_usage(&mut self, timestamp: DateTime<Utc>, usage: f32) {
        self.gpu_usage.push(DataPoint {
            timestamp,
            value: usage.clamp(0.0, 100.0),
        });
    }

    /// Convert to multi-line chart data
    pub fn to_multi_line_data(&self) -> MultiLineData {
        let mut series = Vec::new();

        if !self.cpu_usage.is_empty() {
            series.push(DataSeries::new(
                "CPU Usage".to_string(),
                self.cpu_usage.clone(),
            ));
        }

        if !self.memory_usage.is_empty() {
            series.push(DataSeries::new(
                "Memory Usage".to_string(),
                self.memory_usage.clone(),
            ));
        }

        if !self.gpu_usage.is_empty() {
            series.push(DataSeries::new(
                "GPU Usage".to_string(),
                self.gpu_usage.clone(),
            ));
        }

        MultiLineData::new(series)
    }
}

impl Default for PerformanceMetrics {
    fn default() -> Self {
        Self::new()
    }
}
