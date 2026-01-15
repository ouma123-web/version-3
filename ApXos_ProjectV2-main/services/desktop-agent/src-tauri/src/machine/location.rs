use ipgeolocate::{Locator, Service};
use serde::{Deserialize, Serialize};
use std::error::Error;
use std::time::Duration;
use iso_country::Country;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LocationInfo {
    pub city: String,
    pub country: String,
    pub country_code: String,
    pub region: String,
    pub timezone: String,
}

/// Get geographical location using IP geolocation with multiple service fallbacks.
///
/// This function attempts to get the public IP and then uses various geolocation
/// services to determine the machine's location. It prioritizes region over city
/// for a more general location display.
pub async fn get_location() -> Result<LocationInfo, Box<dyn Error>> {
    tracing::info!("[LOCATION] Starting location detection process.");

    // Step 1: Get public IP address
    tracing::info!("[LOCATION] Attempting to retrieve public IP address.");
    let public_ip = get_public_ip().await.map_err(|e| {
        tracing::error!("[LOCATION] Failed to get public IP: {}", e);
        e
    })?;
    tracing::info!("[LOCATION] Successfully retrieved public IP: {}", public_ip);

    // Step 2: Get location from IP using multiple geolocation services
    tracing::info!("[LOCATION] Attempting to get location from IP using geolocation services.");
    let location = get_location_from_ip(&public_ip).await.map_err(|e| {
        tracing::error!("[LOCATION] Failed to get location from IP: {}", e);
        e
    })?;
    tracing::info!("[LOCATION] Successfully determined location: {:?}", location);

    Ok(location)
}

/// Get the public IP address of the current machine from ipify.org.
async fn get_public_ip() -> Result<String, Box<dyn Error>> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .build()?;

    let response = client.get("https://api.ipify.org").send().await?;

    if response.status().is_success() {
        let ip = response.text().await?;
        Ok(ip.trim().to_string())
    } else {
        Err(format!("Failed to get public IP: HTTP status {}", response.status()).into())
    }
}

/// Get location information from IP address using ipgeolocate with service fallbacks.
async fn get_location_from_ip(ip: &str) -> Result<LocationInfo, Box<dyn Error>> {
    // Prioritize more reliable services or those with higher limits if known
    let services = vec![
        Service::IpApi,    // Good balance, 45 req/min
        Service::IpApiCo,  // 1000 req/day
        Service::IpWhois,  // 10000 req/month
    ];

    for (i, service) in services.iter().enumerate() {
        tracing::info!("[LOCATION] Trying geolocation service {}: {:?}", i + 1, service);
        match Locator::get(ip, *service).await {
            Ok(ip_info) => {
                tracing::info!("[LOCATION] Service {:?} succeeded. Raw data: city='{}', region='{}', country='{}', timezone='{}'",
                    service, ip_info.city, ip_info.region, ip_info.country, ip_info.timezone);

                // Get country code from country name using iso_country crate
                let country_code = get_country_code(&ip_info.country);

                // Use the raw city from the API for location_city
                let city_name = if !ip_info.city.is_empty() {
                    ip_info.city.clone()
                } else {
                    "Unknown".to_string()
                };

                // Use region for location_district
                let region_name = if !ip_info.region.is_empty() {
                    ip_info.region.clone()
                } else {
                    "Unknown".to_string()
                };

                let country_name = if !ip_info.country.is_empty() {
                    ip_info.country.clone()
                } else {
                    "Unknown".to_string()
                };

                let timezone_name = if !ip_info.timezone.is_empty() {
                    ip_info.timezone.clone()
                } else {
                    "UTC".to_string()
                };

                let location = LocationInfo {
                    city: city_name,
                    country: country_name,
                    country_code,
                    region: region_name,
                    timezone: timezone_name,
                };

                tracing::info!("[LOCATION] Final processed location data: {:?}", location);
                return Ok(location);
            }
            Err(e) => {
                tracing::warn!("[LOCATION] Geolocation service {:?} failed: {}", service, e);
                // Continue to try the next service
            }
        }
    }

    Err("Failed to get location from any available service.".into())
}

/// Get country code from country name using iso_country crate
fn get_country_code(country_name: &str) -> String {
    // Try to find the country by name using iso_country crate
    if let Some(country) = Country::from_name(country_name) {
        return country.to_string();
    }
    
    // Try some common variations if direct lookup fails
    let no_spaces = country_name.replace(" ", "");
    let underscore = country_name.replace(" ", "_");
    let lowercase = country_name.to_lowercase();
    let uppercase = country_name.to_uppercase();
    
    let variations = vec![
        country_name,
        &no_spaces,
        &underscore,
        &lowercase,
        &uppercase,
    ];
    
    for variation in variations {
        if let Some(country) = Country::from_name(variation) {
            return country.to_string();
        }
    }
    
    // Fallback to "XX" if no match found
    "XX".to_string()
}

/// Get location information with fallback to mock data (for development/testing if all services fail)
pub async fn get_location_with_fallback() -> Result<LocationInfo, Box<dyn Error>> {
    match get_location().await {
        Ok(location) => Ok(location),
        Err(e) => {
            tracing::warn!("[LOCATION] All geolocation services failed: {}. Using fallback data.", e);
            Ok(LocationInfo {
                city: "Unknown".to_string(),
                country: "Unknown".to_string(),
                country_code: "XX".to_string(),
                region: "Unknown".to_string(),
                timezone: "UTC".to_string(),
            })
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_get_public_ip_success() {
        let result = get_public_ip().await;
        assert!(result.is_ok(), "Failed to get public IP: {:?}", result.err());
        let ip = result.unwrap();
        assert!(!ip.is_empty());
        // Basic IP format validation (e.g., contains dots for IPv4)
        assert!(ip.contains('.'));
    }

    #[tokio::test]
    async fn test_get_location_from_ip_success() {
        // Use a known public IP for testing
        let test_ip = "8.8.8.8"; // Google DNS IP, usually resolves to Mountain View, CA, US
        let result = get_location_from_ip(test_ip).await;
        assert!(result.is_ok(), "Failed to get location for {}: {:?}", test_ip, result.err());
        let location = result.unwrap();
        assert!(!location.city.is_empty());
        assert!(!location.country.is_empty());
        assert!(!location.country_code.is_empty());
        assert!(!location.region.is_empty());
        assert!(!location.timezone.is_empty());

        // Example assertions for a known IP (may vary slightly based on service)
        // assert_eq!(location.country_code, "US");
        // assert_eq!(location.region, "California");
    }

    #[tokio::test]
    async fn test_get_location_with_fallback_success() {
        // This test will always succeed, either with real data or fallback
        let result = get_location_with_fallback().await;
        assert!(result.is_ok());
        let location = result.unwrap();
        assert!(!location.city.is_empty());
        assert!(!location.country.is_empty());
        assert!(!location.country_code.is_empty());
    }

    #[tokio::test]
    async fn test_location_info_serialization() {
        let location = LocationInfo {
            city: "Mountain View".to_string(),
            country: "United States".to_string(),
            country_code: "US".to_string(),
            region: "California".to_string(),
            timezone: "America/Los_Angeles".to_string(),
        };

        let json = serde_json::to_string(&location).unwrap();
        let deserialized: LocationInfo = serde_json::from_str(&json).unwrap();

        assert_eq!(location.city, deserialized.city);
        assert_eq!(location.country, deserialized.country);
        assert_eq!(location.country_code, deserialized.country_code);
        assert_eq!(location.region, deserialized.region);
        assert_eq!(location.timezone, deserialized.timezone);
    }

    #[test]
    fn test_country_code_mapping() {
        assert_eq!(get_country_code("Tunisia"), "TN");
        assert_eq!(get_country_code("United States"), "US");
        assert_eq!(get_country_code("United Kingdom"), "GB");
        assert_eq!(get_country_code("France"), "FR");
        assert_eq!(get_country_code("Germany"), "DE");
        assert_eq!(get_country_code("Unknown Country"), "XX");
    }
}