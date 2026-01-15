use std::sync::Arc;
use tokio::sync::Mutex;
use std::time::Duration;
use tokio::time::sleep;
use serde_json::Value;

pub struct WebSocketService {
    machine_id: String,
    base_url: String,
    is_connected: Arc<Mutex<bool>>,
}

impl WebSocketService {
    pub fn new(machine_id: String) -> Self {
        Self {
            machine_id,
            base_url: "ws://localhost:8080".to_string(),
            is_connected: Arc::new(Mutex::new(false)),
        }
    }

    pub async fn connect(&self) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let url = format!("{}/ws/machines?machine_id={}", self.base_url, self.machine_id);

        // Note: The actual WebSocket connection will be handled by the frontend
        // using the Tauri WebSocket plugin. This is just a placeholder for the
        // Rust side to track the connection state.
        
        // Mark as connected
        {
            let mut connected = self.is_connected.lock().await;
            *connected = true;
        }


        // Start heartbeat task
        self.start_heartbeat().await;

        Ok(())
    }

    pub async fn disconnect(&self) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {

        // Mark as disconnected
        {
            let mut connected = self.is_connected.lock().await;
            *connected = false;
        }

        Ok(())
    }

    pub async fn is_connected(&self) -> bool {
        let connected = self.is_connected.lock().await;
        *connected
    }

    /// Handle incoming WebSocket messages
    pub async fn handle_message(&self, message: &Value) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        
        let message_type = message.get("type")
            .and_then(|v| v.as_str())
            .ok_or("Missing message type")?;

        match message_type {
            "machine_registered" | "machine_unregistered" | "machine_updated" | "user_status_changed" | "subscription_confirmed" | "pong" => {
                // Handle non-rental WebSocket messages
            }
            _ => {
                // Ignore other message types (including rental-related ones)
            }
        }

        Ok(())
    }



    async fn start_heartbeat(&self) {
        let machine_id = self.machine_id.clone();
        let is_connected = self.is_connected.clone();

        tokio::spawn(async move {
            loop {
                sleep(Duration::from_secs(30)).await;

                let connected = is_connected.lock().await;
                if !*connected {
                    break;
                }

                // Send heartbeat message
                // Note: In a real implementation, you'd send a ping message here
            }
        });
    }
}