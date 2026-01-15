pub mod auth;
pub mod charts;
pub mod docker;
pub mod machine;
pub mod rental;
pub mod system;
pub mod websocket;

use crate::auth::auth::*;
use crate::charts::generators::*;
use crate::docker::docker_status::*;
use crate::machine::location::*;
use crate::machine::registration::*;
use crate::rental::service::*;
use crate::rental::container_manager::*;
use tauri::Emitter;
use crate::system::types::*;
use std::sync::Arc;
use tokio_util::sync::CancellationToken;
use std::sync::Mutex;

// Global state for AppHandle
static APP_HANDLE: Mutex<Option<tauri::AppHandle>> = Mutex::new(None);

// Tauri command to get current Docker status
#[tauri::command]
async fn get_docker_status(
    monitor: tauri::State<'_, Arc<DockerMonitor>>,
) -> Result<DockerStatus, String> {
    Ok(monitor.get_current_status().await)
}

// Container management commands
#[tauri::command]
async fn setup_rental_container_command(
    image_name: String,
    rental_id: String,
    provider_token: String,
) -> Result<serde_json::Value, String> {
    let container_manager = ContainerManager::new().map_err(|e| e.to_string())?;
    
    // Get AppHandle from global state
    let app_handle = {
        let handle_guard = APP_HANDLE.lock().unwrap();
        handle_guard.clone().ok_or("AppHandle not initialized")?
    };
    
    // Create progress channel
    let (progress_tx, mut progress_rx) = tokio::sync::mpsc::unbounded_channel::<ProgressUpdate>();
    
    // Spawn progress handler - sends to both frontend (Tauri event) and backend (API)
    let app_handle_clone = app_handle.clone();
    let provider_token_clone = provider_token.clone();
    let rental_id_clone = rental_id.clone();
    tokio::spawn(async move {
        while let Some(progress) = progress_rx.recv().await {
            // Send to frontend (desktop-agent UI)
            let _ = app_handle_clone.emit("container-progress", &progress);
            
            // Send to backend (for web-portal consumers) - fire and forget
            let progress_value = progress.progress.map(|p| p as f64);
            let provider_token_clone2 = provider_token_clone.clone();
            let rental_id_clone2 = rental_id_clone.clone();
            let stage_clone = progress.stage.clone();
            let message_clone = progress.message.clone();
            tokio::spawn(async move {
                let rental_service = rental::service::RentalService::new();
                let _ = rental_service.update_rental_progress(
                    &provider_token_clone2,
                    &rental_id_clone2,
                    &stage_clone,
                    &message_clone,
                    progress_value
                ).await;
            });
        }
    });
    
    // Setup container (token extraction and storage happens automatically)
    let container_id = container_manager
        .setup_rental_container(&image_name, &rental_id, &provider_token, &progress_tx)
        .await
        .map_err(|e| e.to_string())?;
    
    // Return proper API response format
    let response = serde_json::json!({
        "success": true,
        "data": container_id
    });
    
    Ok(response)
}

#[tauri::command]
async fn cleanup_rental_container_command(
    container_id: String, 
    image_name: String,
    rental_id: String,
    provider_token: String,
) -> Result<(), String> {
    let container_manager = ContainerManager::new().map_err(|e| e.to_string())?;
    
    // Get AppHandle from global state for progress updates
    let app_handle = {
        let handle_guard = APP_HANDLE.lock().unwrap();
        handle_guard.clone().ok_or("AppHandle not initialized")?
    };
    
    // Create progress channel for stopping updates
    let (progress_tx, mut progress_rx) = tokio::sync::mpsc::unbounded_channel::<ProgressUpdate>();
    
    // Spawn progress handler - sends to both frontend (Tauri event) and backend (API)
    let app_handle_clone = app_handle.clone();
    let provider_token_clone = provider_token.clone();
    let rental_id_clone = rental_id.clone();
    tokio::spawn(async move {
        while let Some(progress) = progress_rx.recv().await {
            // Send to frontend (desktop-agent UI)
            let _ = app_handle_clone.emit("container-progress", &progress);
            
            // Send to backend (for web-portal consumers) - fire and forget
            let progress_value = progress.progress.map(|p| p as f64);
            let provider_token_clone2 = provider_token_clone.clone();
            let rental_id_clone2 = rental_id_clone.clone();
            let stage_clone = progress.stage.clone();
            let message_clone = progress.message.clone();
            tokio::spawn(async move {
                let rental_service = rental::service::RentalService::new();
                let _ = rental_service.update_rental_progress(
                    &provider_token_clone2,
                    &rental_id_clone2,
                    &stage_clone,
                    &message_clone,
                    progress_value
                ).await;
            });
        }
    });
    
    // Send initial stopping progress
    let progress = ProgressUpdate {
        rental_id: rental_id.clone(),
        stage: "stopping".to_string(),
        message: "Stopping Container".to_string(),
        progress: Some(0.0),
        timestamp: chrono::Utc::now(),
    };
    let _ = progress_tx.send(progress);
    
    // Perform cleanup
    container_manager
        .cleanup_rental_container(&container_id, &image_name, &rental_id, &progress_tx)
        .await
        .map_err(|e| e.to_string())?;
    
    // Send completion progress
    let progress = ProgressUpdate {
        rental_id: rental_id.clone(),
        stage: "stopped".to_string(),
        message: "Container Stopped".to_string(),
        progress: Some(1.0),
        timestamp: chrono::Utc::now(),
    };
    let _ = progress_tx.send(progress);
    
    Ok(())
}


// Tauri command to handle WebSocket messages from frontend
#[tauri::command]
async fn handle_websocket_message(
    message: serde_json::Value,
    _app_handle: tauri::AppHandle,
) -> Result<(), String> {
    // Create a temporary WebSocket service to handle the message
    let machine_id = "temp".to_string(); // This should be the actual machine ID
    let ws_service = crate::websocket::service::WebSocketService::new(machine_id);
    
    // Handle the message and get any status updates
    ws_service
        .handle_message(&message)
        .await
        .map_err(|e| e.to_string())?;
    
    // Check if we need to emit any status updates
    // This is a simplified approach - in a real implementation, we'd track pending status updates
    Ok(())
}


// Tauri command to get system information
#[tauri::command]
async fn get_system_info() -> Result<SystemInfo, String> {
    match crate::system::info::get_system_info().await {
        Ok(info) => Ok(info),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to generate charts
#[tauri::command]
async fn generate_chart_svg(chart_type: String, _data_type: String) -> Result<String, String> {
    let chart_generator = SystemPerformanceCharts::new(800, 400);

    match chart_type.as_str() {
        "earnings" => {
            let earnings_data = generate_sample_earnings_data();
            chart_generator
                .generate_svg_earnings_chart(&earnings_data)
                .map_err(|e| e.to_string())
        }
        "performance" => {
            let _metrics = generate_sample_performance_data();
            // For now, return a simple message since SVG multi-line chart needs more work
            Ok("<svg>Performance chart placeholder</svg>".to_string())
        }
        _ => Err("Unknown chart type".to_string()),
    }
}

// Tauri command to get geographical location
#[tauri::command]
async fn get_geographical_location() -> Result<LocationInfo, String> {
    match get_location().await {
        Ok(location) => Ok(location),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to register machine
#[tauri::command]
async fn register_machine_command(
    data: MachineRegistrationData,
    provider_id: String,
) -> Result<RegistrationResponse, String> {
    match register_machine(data, provider_id).await {
        Ok(response) => Ok(response),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to get provider machines
#[tauri::command]
async fn get_provider_machines_command(provider_id: String) -> Result<Vec<Machine>, String> {
    match get_provider_machines(provider_id).await {
        Ok(machines) => Ok(machines),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to toggle machine availability
#[tauri::command]
async fn toggle_machine_availability_command(
    machine_id: String,
    provider_id: String,
    token: String,
) -> Result<crate::machine::registration::ApiResponse<serde_json::Value>, String> {
    match toggle_machine_availability(machine_id, provider_id, token).await {
        Ok(response) => Ok(response),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to update machine
#[tauri::command]
async fn update_machine_command(
    machine_id: String,
    provider_id: String,
    update_data: serde_json::Value,
    token: String,
) -> Result<crate::machine::registration::ApiResponse<serde_json::Value>, String> {
    let machine_service = crate::machine::registration::MachineService::new();
    match machine_service
        .update_machine(machine_id, provider_id, update_data, token)
        .await
    {
        Ok(response) => Ok(response),
        Err(e) => Err(e.to_string()),
    }
}

// Tauri command to unregister machine
#[tauri::command]
async fn unregister_machine_command(
    machine_id: String,
    provider_id: String,
    token: String,
) -> Result<crate::machine::registration::ApiResponse<serde_json::Value>, String> {
    match unregister_machine(machine_id, provider_id, token).await {
        Ok(response) => Ok(response),
        Err(e) => Err(e.to_string()),
    }
}


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() -> Result<(), Box<dyn std::error::Error>> {
    // Initialize tracing with minimal output
    tracing_subscriber::fmt()
        .with_max_level(tracing::Level::WARN)
        .init();

    // Create Docker monitor
    let cancellation_token = CancellationToken::new();
    let docker_monitor = Arc::new(DockerMonitor::new(cancellation_token.clone()));


    tauri::Builder::default()
        .plugin(tauri_plugin_websocket::init())
        .manage(docker_monitor.clone())
        .invoke_handler(tauri::generate_handler![
            register_agent,
            login_agent,
            logout_agent,
            validate_token,
            get_docker_status,
            get_system_info,
            generate_chart_svg,
            get_geographical_location,
            register_machine_command,
            get_provider_machines_command,
            toggle_machine_availability_command,
            update_machine_command,
            unregister_machine_command,
            get_provider_rentals_command,
            get_provider_rental_details_command,
            stop_rental_execution_command,
            start_rental_execution_command,
            setup_rental_container_command,
            cleanup_rental_container_command,
            handle_websocket_message
        ])
        .setup(move |app| {
            let app_handle = app.handle().clone();
            let monitor = docker_monitor.clone();

            // Store AppHandle in global state
            {
                let mut handle_guard = APP_HANDLE.lock().unwrap();
                *handle_guard = Some(app_handle.clone());
            }

            // Start Docker monitoring in background using Tauri's async runtime
            tauri::async_runtime::spawn(async move {
                monitor.start_monitoring(app_handle).await;
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
    
    Ok(())
}
