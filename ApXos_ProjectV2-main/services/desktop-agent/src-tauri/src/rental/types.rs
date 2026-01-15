use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub message: Option<String>,
    pub data: Option<T>,
    pub error: Option<String>,
    #[serde(rename = "fieldErrors")]
    pub field_errors: Option<HashMap<String, String>>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RentalWithDetails {
    pub id: String,
    #[serde(rename = "provider_machine_id")]
    pub provider_machine_id: String,
    #[serde(rename = "provider_id")]
    pub provider_id: String,
    #[serde(rename = "user_id")]
    pub user_id: String,
    #[serde(rename = "template_id")]
    pub template_id: String,
    #[serde(rename = "docker_image")]
    pub docker_image: String,
    #[serde(rename = "created_at")]
    pub created_at: String,
    #[serde(rename = "updated_at")]
    pub updated_at: String,
    #[serde(rename = "started_at")]
    pub started_at: Option<String>,
    #[serde(rename = "ended_at")]
    pub ended_at: Option<String>,
    pub gpu: Option<String>,
    #[serde(rename = "cpu_type")]
    pub cpu_type: Option<String>,
    #[serde(rename = "cpu_cores")]
    pub cpu_cores: Option<i32>,
    #[serde(rename = "location_display")]
    pub location_display: Option<String>,
    #[serde(rename = "location_city")]
    pub location_city: Option<String>,
    #[serde(rename = "location_country")]
    pub location_country: Option<String>,
    #[serde(rename = "pricing_hourly")]
    pub pricing_hourly: Option<f64>,
    pub uptime: Option<f64>,
    #[serde(rename = "status_message")]
    pub status_message: Option<String>,
    #[serde(rename = "provider_username")]
    pub provider_username: Option<String>,
    #[serde(rename = "template_name")]
    pub template_name: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RentalsResponse {
    pub rentals: Vec<RentalWithDetails>,
    pub count: i32,
}
