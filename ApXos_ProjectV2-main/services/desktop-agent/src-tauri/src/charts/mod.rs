//! Charts module for generating data visualizations
//! Provides functionality to create charts for performance metrics and trends

use plotters::prelude::*;
use std::error::Error;
use std::fmt;

pub mod generators;
pub mod types;

use types::*;

#[derive(Debug)]
pub enum ChartError {
    PlotError(String),
    DataError(String),
    IoError(std::io::Error),
}

impl fmt::Display for ChartError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            ChartError::PlotError(msg) => write!(f, "Plot error: {}", msg),
            ChartError::DataError(msg) => write!(f, "Data error: {}", msg),
            ChartError::IoError(err) => write!(f, "IO error: {}", err),
        }
    }
}

impl Error for ChartError {}

impl From<std::io::Error> for ChartError {
    fn from(error: std::io::Error) -> Self {
        ChartError::IoError(error)
    }
}

impl From<Box<dyn Error + Send + Sync>> for ChartError {
    fn from(error: Box<dyn Error + Send + Sync>) -> Self {
        ChartError::PlotError(error.to_string())
    }
}

// Generic implementation for any plotters drawing area error
impl<T: std::error::Error + Send + Sync + 'static> From<plotters::drawing::DrawingAreaErrorKind<T>>
    for ChartError
{
    fn from(error: plotters::drawing::DrawingAreaErrorKind<T>) -> Self {
        ChartError::PlotError(format!("Drawing area error: {:?}", error))
    }
}

pub type ChartResult<T> = Result<T, ChartError>;

/// Chart generator for system performance metrics
pub struct ChartGenerator {
    width: u32,
    height: u32,
}

impl ChartGenerator {
    /// Create a new chart generator with specified dimensions
    pub fn new(width: u32, height: u32) -> Self {
        Self { width, height }
    }

    /// Generate a line chart for time series data
    pub fn generate_line_chart(
        &self,
        data: &TimeSeriesData,
        title: &str,
        y_axis_label: &str,
        output_path: &str,
    ) -> ChartResult<()> {
        let root = BitMapBackend::new(output_path, (self.width, self.height)).into_drawing_area();
        root.fill(&WHITE)?;

        if data.points.is_empty() {
            return Err(ChartError::DataError("No data points provided".to_string()));
        }

        let mut chart = ChartBuilder::on(&root)
            .caption(title, ("sans-serif", 40).into_font())
            .margin(20)
            .x_label_area_size(40)
            .y_label_area_size(60)
            .build_cartesian_2d(
                0f32..data.points.len() as f32,
                data.min_value..data.max_value,
            )?;

        chart
            .configure_mesh()
            .y_desc(y_axis_label)
            .x_desc("Time")
            .draw()?;

        chart
            .draw_series(LineSeries::new(
                data.points
                    .iter()
                    .enumerate()
                    .map(|(i, point)| (i as f32, point.value)),
                &BLUE,
            ))?
            .label("Value")
            .legend(|(x, y)| PathElement::new(vec![(x, y), (x + 10, y)], &BLUE));

        chart.configure_series_labels().draw()?;
        root.present()?;

        Ok(())
    }

    /// Generate a bar chart for categorical data
    pub fn generate_bar_chart(
        &self,
        data: &BarChartData,
        title: &str,
        y_axis_label: &str,
        output_path: &str,
    ) -> ChartResult<()> {
        let root = BitMapBackend::new(output_path, (self.width, self.height)).into_drawing_area();
        root.fill(&WHITE)?;

        if data.bars.is_empty() {
            return Err(ChartError::DataError("No bar data provided".to_string()));
        }

        let max_value = data.bars.iter().map(|bar| bar.value).fold(0.0f32, f32::max);
        let min_value = data
            .bars
            .iter()
            .map(|bar| bar.value)
            .fold(f32::INFINITY, f32::min)
            .min(0.0);

        let mut chart = ChartBuilder::on(&root)
            .caption(title, ("sans-serif", 40).into_font())
            .margin(20)
            .x_label_area_size(40)
            .y_label_area_size(60)
            .build_cartesian_2d(0f32..data.bars.len() as f32, min_value..max_value * 1.1)?;

        chart
            .configure_mesh()
            .y_desc(y_axis_label)
            .x_desc("Categories")
            .draw()?;

        chart.draw_series(data.bars.iter().enumerate().map(|(i, bar)| {
            Rectangle::new(
                [(i as f32, 0.0), (i as f32 + 0.8, bar.value)],
                BLUE.filled(),
            )
        }))?;

        root.present()?;
        Ok(())
    }

    /// Generate a multi-line chart for comparing multiple metrics
    pub fn generate_multi_line_chart(
        &self,
        data: &MultiLineData,
        title: &str,
        y_axis_label: &str,
        output_path: &str,
    ) -> ChartResult<()> {
        let root = BitMapBackend::new(output_path, (self.width, self.height)).into_drawing_area();
        root.fill(&WHITE)?;

        if data.series.is_empty() {
            return Err(ChartError::DataError("No series data provided".to_string()));
        }

        let max_points = data
            .series
            .iter()
            .map(|s| s.points.len())
            .max()
            .unwrap_or(0);
        if max_points == 0 {
            return Err(ChartError::DataError(
                "No data points in any series".to_string(),
            ));
        }

        let y_min = data
            .series
            .iter()
            .flat_map(|s| s.points.iter())
            .map(|p| p.value)
            .fold(f32::INFINITY, f32::min);
        let y_max = data
            .series
            .iter()
            .flat_map(|s| s.points.iter())
            .map(|p| p.value)
            .fold(0.0f32, f32::max);

        let mut chart = ChartBuilder::on(&root)
            .caption(title, ("sans-serif", 40).into_font())
            .margin(20)
            .x_label_area_size(40)
            .y_label_area_size(60)
            .build_cartesian_2d(0f32..max_points as f32, y_min..y_max * 1.1)?;

        chart
            .configure_mesh()
            .y_desc(y_axis_label)
            .x_desc("Time")
            .draw()?;

        let colors = [&BLUE, &RED, &GREEN, &MAGENTA, &CYAN];

        for (series_idx, series) in data.series.iter().enumerate() {
            let color = colors[series_idx % colors.len()];

            chart
                .draw_series(LineSeries::new(
                    series
                        .points
                        .iter()
                        .enumerate()
                        .map(|(i, point)| (i as f32, point.value)),
                    color,
                ))?
                .label(&series.name)
                .legend(move |(x, y)| PathElement::new(vec![(x, y), (x + 10, y)], color));
        }

        chart.configure_series_labels().draw()?;
        root.present()?;

        Ok(())
    }

    /// Generate an SVG chart instead of bitmap for web display
    pub fn generate_svg_line_chart(
        &self,
        data: &TimeSeriesData,
        title: &str,
        y_axis_label: &str,
    ) -> ChartResult<String> {
        let mut svg_buffer = String::new();

        {
            let root = SVGBackend::with_string(&mut svg_buffer, (self.width, self.height))
                .into_drawing_area();
            root.fill(&WHITE)?;

            if data.points.is_empty() {
                return Err(ChartError::DataError("No data points provided".to_string()));
            }

            let mut chart = ChartBuilder::on(&root)
                .caption(title, ("sans-serif", 30).into_font())
                .margin(20)
                .x_label_area_size(40)
                .y_label_area_size(60)
                .build_cartesian_2d(
                    0f32..data.points.len() as f32,
                    data.min_value..data.max_value,
                )?;

            chart
                .configure_mesh()
                .y_desc(y_axis_label)
                .x_desc("Time")
                .draw()?;

            chart
                .draw_series(LineSeries::new(
                    data.points
                        .iter()
                        .enumerate()
                        .map(|(i, point)| (i as f32, point.value)),
                    &BLUE,
                ))?
                .label("Value")
                .legend(|(x, y)| PathElement::new(vec![(x, y), (x + 10, y)], &BLUE));

            chart.configure_series_labels().draw()?;
            root.present()?;
        }

        Ok(svg_buffer)
    }
}

/// Helper function to create sample time series data for testing
pub fn create_sample_data() -> TimeSeriesData {
    use rand::Rng;
    let mut rng = rand::thread_rng();

    let points = (0..50)
        .map(|i| DataPoint {
            timestamp: chrono::Utc::now() + chrono::Duration::minutes(i),
            value: 50.0 + 30.0 * (i as f32 * 0.1).sin() + 10.0 * rng.gen::<f32>(),
        })
        .collect();

    TimeSeriesData::new(points)
}
