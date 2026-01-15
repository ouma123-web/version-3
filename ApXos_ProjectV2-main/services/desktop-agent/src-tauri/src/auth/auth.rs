use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AuthError {
    #[error("Network error: {0}")]
    Network(String),
    #[error("Invalid credentials")]
    InvalidCredentials,
    #[error("Registration failed: {0}")]
    RegistrationFailed(String),
    #[error("Server error: {0}")]
    ServerError(String),
    #[error("Token error: {0}")]
    TokenError(String),
}

impl From<reqwest::Error> for AuthError {
    fn from(err: reqwest::Error) -> Self {
        AuthError::Network(err.to_string())
    }
}

impl From<serde_json::Error> for AuthError {
    fn from(err: serde_json::Error) -> Self {
        AuthError::ServerError(format!("JSON parsing error: {}", err))
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct RegisterRequest {
    pub first_name: String,
    pub last_name: String,
    pub username: String,
    pub email: String,
    pub password: String,
    pub confirm_password: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct User {
    pub id: String,
    pub email: String,
    pub username: String,
    #[serde(rename = "user_type")]
    pub user_type: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct LoginResponse {
    pub token: String,
    pub user: User,
    pub session_id: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub message: Option<String>,
    pub data: Option<T>,
    pub error: Option<String>,
    #[serde(rename = "fieldErrors")]
    pub field_errors: Option<HashMap<String, String>>,
}

pub struct AuthService {
    client: reqwest::Client,
    base_url: String,
}

impl AuthService {
    pub fn new() -> Self {
        Self {
            client: reqwest::Client::new(),
            base_url: "http://localhost:8080/api".to_string(),
        }
    }

    pub async fn register_agent(
        &self,
        data: RegisterRequest,
    ) -> Result<ApiResponse<User>, AuthError> {
        let url = format!("{}/auth/agent/register", self.base_url);

        let response = self.client.post(&url).json(&data).send().await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<User> = serde_json::from_str(&response_text)
                .map_err(|e| AuthError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // Try to parse error response with field errors
            if let Ok(error_response) = serde_json::from_str::<ApiResponse<Value>>(&response_text) {
                let response = ApiResponse::<User> {
                    success: false,
                    message: error_response.message,
                    data: None,
                    error: error_response.error,
                    field_errors: error_response.field_errors,
                };
                return Ok(response);
            } else {
                // If we can't parse the error response, return a generic error response
                let response = ApiResponse::<User> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                return Ok(response);
            }
        }
    }

    pub async fn login_agent(
        &self,
        data: LoginRequest,
    ) -> Result<ApiResponse<LoginResponse>, AuthError> {
        let url = format!("{}/auth/agent/login", self.base_url);

        let response = self.client.post(&url).json(&data).send().await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let api_response: ApiResponse<LoginResponse> = serde_json::from_str(&response_text)
                .map_err(|e| AuthError::ServerError(format!("Failed to parse response: {}", e)))?;
            Ok(api_response)
        } else {
            // For login, always return generic error for security
            let response = ApiResponse::<LoginResponse> {
                success: false,
                message: Some("Invalid username or password".to_string()),
                data: None,
                error: Some("invalid_credentials".to_string()),
                field_errors: None,
            };
            Ok(response)
        }
    }

    pub fn validate_token(&self, token: &str) -> Result<(), AuthError> {
        // Basic JWT validation - in a real app, you'd verify the signature
        if token.is_empty() {
            return Err(AuthError::TokenError("Token is empty".to_string()));
        }

        let parts: Vec<&str> = token.split('.').collect();
        if parts.len() != 3 {
            return Err(AuthError::TokenError("Invalid JWT format".to_string()));
        }

        Ok(())
    }

    pub async fn logout_agent(&self, token: &str) -> Result<ApiResponse<()>, AuthError> {
        let url = format!("{}/auth/agent/logout", self.base_url);

        let response = self.client
            .post(&url)
            .header("Authorization", format!("Bearer {}", token))
            .send()
            .await?;

        let status = response.status();
        let response_text = response.text().await?;

        if status.is_success() {
            let success_response: ApiResponse<()> = serde_json::from_str(&response_text)?;
            Ok(success_response)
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
                return Ok(response);
            } else {
                // If we can't parse the error response, return a generic error response
                let response = ApiResponse::<()> {
                    success: false,
                    message: Some(format!("HTTP {}: {}", status, response_text)),
                    data: None,
                    error: Some("server_error".to_string()),
                    field_errors: None,
                };
                return Ok(response);
            }
        }
    }
}

// Tauri commands
#[tauri::command]
pub async fn register_agent(data: RegisterRequest) -> Result<ApiResponse<User>, String> {
    let auth_service = AuthService::new();
    auth_service
        .register_agent(data)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn login_agent(data: LoginRequest) -> Result<ApiResponse<LoginResponse>, String> {
    let auth_service = AuthService::new();
    auth_service
        .login_agent(data)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn logout_agent(token: String) -> Result<ApiResponse<()>, String> {
    let auth_service = AuthService::new();
    auth_service
        .logout_agent(&token)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn validate_token(token: String) -> Result<(), String> {
    let auth_service = AuthService::new();
    auth_service
        .validate_token(&token)
        .map_err(|e| e.to_string())
}
