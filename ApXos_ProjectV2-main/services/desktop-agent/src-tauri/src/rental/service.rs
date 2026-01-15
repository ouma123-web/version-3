use crate::rental::types::{ApiResponse, RentalWithDetails, RentalsResponse};
use reqwest::Client;
use serde_json::Value;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum RentalError {
    #[error("Network error: {0}")]
    Network(String),
    #[error("Server error: {0}")]
    ServerError(String),
    #[error("Authentication error: {0}")]
    AuthError(String),
    #[error("Validation error: {0}")]
    ValidationError(String),
}

impl From<reqwest::Error> for RentalError {
    fn from(err: reqwest::Error) -> Self {
        RentalError::Network(err.to_string())
    }
}

impl From<serde_json::Error> for RentalError {
    fn from(err: serde_json::Error) -> Self {
        RentalError::ServerError(format!("JSON parsing error: {}", err))
    }
}

pub struct RentalService {
    client: Client,
    base_url: String,
}

impl RentalService {
    pub fn new() -> Self {
        Self {
            client: Client::new(),
            base_url: "http://localhost:8080/api".to_string(),
        }
    }

    /// Get all rentals for a provider (current + history)
    pub async fn get_provider_rentals(&self, token: &str) -> Result<ApiResponse<RentalsResponse>, RentalError> {
        let url = format!("{}/rental/agent/rentals", self.base_url);

        let response = self
            .client
            .get(&url)
            .header("Authorization", format!("Bearer {}", token))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<RentalsResponse> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<Value>>(&response_text) {
                let response = ApiResponse::<RentalsResponse> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<RentalsResponse> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    /// Get detailed information about a specific rental
    pub async fn get_provider_rental_details(&self, token: &str, rental_id: &str) -> Result<ApiResponse<RentalWithDetails>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}", self.base_url, rental_id);

        let response = self
            .client
            .get(&url)
            .header("Authorization", format!("Bearer {}", token))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<RentalWithDetails> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<Value>>(&response_text) {
                let response = ApiResponse::<RentalWithDetails> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<RentalWithDetails> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    /// Start a rental execution (set started_at timestamp)
    pub async fn start_rental_execution(&self, token: &str, rental_id: &str) -> Result<ApiResponse<RentalWithDetails>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}/start", self.base_url, rental_id);

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<RentalWithDetails> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<()>>(&response_text) {
                let response = ApiResponse::<RentalWithDetails> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<RentalWithDetails> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    /// Stop a rental execution (set ended_at timestamp)
    pub async fn stop_rental_execution(&self, token: &str, rental_id: &str) -> Result<ApiResponse<()>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}/stop", self.base_url, rental_id);

        let response = self
            .client
            .delete(&url)
            .header("Authorization", format!("Bearer {}", token))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<()> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<()>>(&response_text) {
                let response = ApiResponse::<()> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<()> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    /// Update rental Jupyter token (called after container setup)
    /// Update rental FRP URL (called after FRP client starts)
    pub async fn update_rental_frp_url(&self, token: &str, rental_id: &str, frp_url: &str) -> Result<ApiResponse<()>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}/frp-url", self.base_url, rental_id);

        let mut payload = serde_json::Map::new();
        payload.insert("frp_url".to_string(), serde_json::Value::String(frp_url.to_string()));

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("Content-Type", "application/json")
            .json(&payload)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<()> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<Value>>(&response_text) {
                let response = ApiResponse::<()> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<()> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    /// Update rental container setup progress (called during container setup)
    pub async fn update_rental_progress(&self, token: &str, rental_id: &str, stage: &str, message: &str, progress: Option<f64>) -> Result<ApiResponse<()>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}/progress", self.base_url, rental_id);

        let mut request_body = serde_json::Map::new();
        request_body.insert("stage".to_string(), serde_json::Value::String(stage.to_string()));
        request_body.insert("message".to_string(), serde_json::Value::String(message.to_string()));
        if let Some(prog) = progress {
            request_body.insert("progress".to_string(), serde_json::Value::Number(serde_json::Number::from_f64(prog).unwrap()));
        }

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("Content-Type", "application/json")
            .json(&request_body)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<()> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<()>>(&response_text) {
                let response = ApiResponse::<()> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<()> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }

    pub async fn update_rental_jupyter_token(&self, token: &str, rental_id: &str, jupyter_token: &str) -> Result<ApiResponse<()>, RentalError> {
        let url = format!("{}/rental/agent/rentals/{}/jupyter-token", self.base_url, rental_id);

        let request_body = serde_json::json!({
            "jupyter_token": jupyter_token
        });

        let response = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .header("Content-Type", "application/json")
            .json(&request_body)
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<()> = serde_json::from_str(&response_text)
                .map_err(|e| RentalError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<()>>(&response_text) {
                let response = ApiResponse::<()> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                Ok(response)
            } else {
                let response = ApiResponse::<()> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                Ok(response)
            }
        }
    }
}

// Tauri commands
#[tauri::command]
pub async fn get_provider_rentals_command(token: String) -> Result<ApiResponse<RentalsResponse>, String> {
    let rental_service = RentalService::new();
    rental_service
        .get_provider_rentals(&token)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_provider_rental_details_command(token: String, rental_id: String) -> Result<ApiResponse<RentalWithDetails>, String> {
    let rental_service = RentalService::new();
    rental_service
        .get_provider_rental_details(&token, &rental_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn start_rental_execution_command(token: String, rental_id: String) -> Result<ApiResponse<RentalWithDetails>, String> {
    let rental_service = RentalService::new();
    rental_service
        .start_rental_execution(&token, &rental_id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn stop_rental_execution_command(token: String, rental_id: String) -> Result<ApiResponse<()>, String> {
    let rental_service = RentalService::new();
    rental_service
        .stop_rental_execution(&token, &rental_id)
        .await
        .map_err(|e| e.to_string())
}
