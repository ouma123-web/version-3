use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::error::Error;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum MachineError {
    #[error("Network error: {0}")]
    Network(String),
    #[error("Server error: {0}")]
    ServerError(String),
    #[error("Validation error: {0}")]
    ValidationError(String),
    #[error("Authentication error: {0}")]
    AuthError(String),
}

impl From<reqwest::Error> for MachineError {
    fn from(err: reqwest::Error) -> Self {
        MachineError::Network(err.to_string())
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct MachineRegistrationData {
    pub gpu: String,
    pub cpu_type: String,
    pub cpu_cores: i32,
    pub uptime: f64,
    pub location_country: String,
    pub location_country_code: String,
    pub location_city: String,
    pub location_district: String,
    pub location_timezone: String,
    pub location_display: String,
    pub pricing_hourly: f64,
    pub is_available: Option<bool>,
    pub status_message: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RegistrationResponse {
    pub success: bool,
    pub machine_id: Option<String>,
    pub message: String,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Machine {
    pub id: String,
    pub gpu: String,
    pub cpu_type: String,
    pub cpu_cores: i32,
    pub uptime: f64,
    pub location_country: String,
    pub location_country_code: String,
    pub location_city: String,
    pub location_district: String,
    pub location_timezone: String,
    pub location_display: String,
    pub pricing_hourly: f64,
    pub is_available: bool,
    pub last_heartbeat: String,
    pub status_message: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub message: Option<String>,
    pub data: Option<T>,
    pub error: Option<String>,
}

pub struct MachineService {
    client: Client,
    base_url: String,
}

impl MachineService {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
            base_url: "http://localhost:8080/api".to_string(),
        }
    }

    pub async fn register_machine(
        &self,
        data: MachineRegistrationData,
        provider_id: String,
    ) -> Result<RegistrationResponse, MachineError> {
        let url = format!("{}/machine/register", self.base_url);

        let response = self
            .client
            .post(&url)
            .header("X-Provider-ID", provider_id)
            .json(&data)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<serde_json::Value> = serde_json::from_str(&response_text)
                .map_err(|e| {
                    MachineError::ServerError(format!("Failed to parse response: {}", e))
                })?;

            if api_response.success {
                let machine_id = api_response
                    .data
                    .as_ref()
                    .and_then(|d| d.get("machine_id"))
                    .and_then(|v| v.as_str())
                    .map(|s| s.to_owned());

                Ok(RegistrationResponse {
                    success: true,
                    machine_id,
                    message: api_response
                        .message
                        .unwrap_or_else(|| "Machine registered successfully".to_string()),
                    error: None,
                })
            } else {
                Ok(RegistrationResponse {
                    success: false,
                    machine_id: None,
                    message: api_response
                        .message
                        .unwrap_or_else(|| "Registration failed".to_string()),
                    error: api_response.error,
                })
            }
        } else {
            // Try to parse error response
            if let Ok(error_response) =
                serde_json::from_str::<ApiResponse<serde_json::Value>>(&response_text)
            {
                Ok(RegistrationResponse {
                    success: false,
                    machine_id: None,
                    message: error_response
                        .message
                        .unwrap_or_else(|| "Registration failed".to_string()),
                    error: error_response.error,
                })
            } else {
                Ok(RegistrationResponse {
                    success: false,
                    machine_id: None,
                    message: format!("HTTP {}: {}", status, response_text),
                    error: Some("server_error".to_string()),
                })
            }
        }
    }

    pub async fn get_provider_machines(
        &self,
        provider_id: String,
    ) -> Result<Vec<Machine>, MachineError> {
        let url = format!("{}/machine/list", self.base_url);

        let response = self
            .client
            .get(&url)
            .header("X-Provider-ID", provider_id)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<serde_json::Value> = serde_json::from_str(&response_text)
                .map_err(|e| {
                    MachineError::ServerError(format!("Failed to parse response: {}", e))
                })?;

            if api_response.success {
                if let Some(data) = api_response.data {
                    if let Some(machines_array) = data.get("machines") {
                        let machines: Vec<Machine> = serde_json::from_value(machines_array.clone())
                            .map_err(|e| {
                                MachineError::ServerError(format!(
                                    "Failed to parse machines: {}",
                                    e
                                ))
                            })?;
                        Ok(machines)
                    } else {
                        Ok(vec![])
                    }
                } else {
                    Ok(vec![])
                }
            } else {
                Err(MachineError::ServerError(
                    api_response
                        .message
                        .unwrap_or_else(|| "Failed to fetch machines".to_string()),
                ))
            }
        } else {
            Err(MachineError::ServerError(format!(
                "HTTP {}: {}",
                status, response_text
            )))
        }
    }

    pub async fn toggle_machine_availability(
        &self,
        machine_id: String,
        provider_id: String,
        token: String,
    ) -> Result<ApiResponse<serde_json::Value>, MachineError> {
        let url = format!(
            "{}/machine/{}/toggle-availability",
            self.base_url, machine_id
        );

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("X-Provider-ID", provider_id.clone())
            .json(&serde_json::json!({"provider_id": provider_id}))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<serde_json::Value> = serde_json::from_str(&response_text)
                .map_err(|e| {
                    MachineError::ServerError(format!("Failed to parse response: {}", e))
                })?;
            Ok(api_response)
        } else {
            Err(MachineError::ServerError(format!(
                "HTTP {}: {}",
                status, response_text
            )))
        }
    }

    pub async fn update_machine(
        &self,
        machine_id: String,
        provider_id: String,
        update_data: serde_json::Value,
        token: String,
    ) -> Result<ApiResponse<serde_json::Value>, MachineError> {
        let url = format!("{}/machine/{}", self.base_url, machine_id);

        let response = self
            .client
            .put(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("X-Provider-ID", provider_id)
            .header("Content-Type", "application/json")
            .json(&update_data)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<serde_json::Value> = serde_json::from_str(&response_text)
                .map_err(|e| {
                    MachineError::ServerError(format!("Failed to parse response: {}", e))
                })?;
            Ok(api_response)
        } else {
            Err(MachineError::ServerError(format!(
                "HTTP {}: {}",
                status, response_text
            )))
        }
    }

    pub async fn unregister_machine(
        &self,
        machine_id: String,
        provider_id: String,
        token: String,
    ) -> Result<ApiResponse<serde_json::Value>, MachineError> {
        let url = format!("{}/machine/{}", self.base_url, machine_id);

        let response = self
            .client
            .delete(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("X-Provider-ID", provider_id)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<serde_json::Value> = serde_json::from_str(&response_text)
                .map_err(|e| {
                    MachineError::ServerError(format!("Failed to parse response: {}", e))
                })?;
            Ok(api_response)
        } else {
            Err(MachineError::ServerError(format!(
                "HTTP {}: {}",
                status, response_text
            )))
        }
    }
}

pub async fn register_machine(
    data: MachineRegistrationData,
    provider_id: String,
) -> Result<RegistrationResponse, Box<dyn Error>> {
    let machine_service = MachineService::new();
    machine_service
        .register_machine(data, provider_id)
        .await
        .map_err(|e| e.into())
}

pub async fn get_provider_machines(provider_id: String) -> Result<Vec<Machine>, Box<dyn Error>> {
    let machine_service = MachineService::new();
    machine_service
        .get_provider_machines(provider_id)
        .await
        .map_err(|e| e.into())
}

pub async fn toggle_machine_availability(
    machine_id: String,
    provider_id: String,
    token: String,
) -> Result<ApiResponse<serde_json::Value>, Box<dyn Error>> {
    let machine_service = MachineService::new();
    machine_service
        .toggle_machine_availability(machine_id, provider_id, token)
        .await
        .map_err(|e| e.into())
}

pub async fn unregister_machine(
    machine_id: String,
    provider_id: String,
    token: String,
) -> Result<ApiResponse<serde_json::Value>, Box<dyn Error>> {
    let machine_service = MachineService::new();
    machine_service
        .unregister_machine(machine_id, provider_id, token)
        .await
        .map_err(|e| e.into())
}
