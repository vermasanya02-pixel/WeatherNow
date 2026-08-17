/**
 * WeatherNow - Configuration Module
 * -------------------------------------------------------------
 * Centralized configuration for API keys, default values,
 * local storage keys, and API endpoints.
 */

const CONFIG = {
    // =========================================================
    // API KEY CONFIGURATION
    // Replace "YOUR_API_KEY" with your actual OpenWeatherMap API key.
    // Obtain a free key from: https://openweathermap.org/api
    // =========================================================
    API_KEY: "YOUR_API_KEY",

    // Default City when application loads for the first time
    DEFAULT_CITY: "New Delhi, India",
    DEFAULT_COORDS: {
        lat: 28.6139,
        lon: 77.2090,
        name: "New Delhi",
        country: "IN"
    },

    // OpenWeatherMap API Endpoints (Base URLs)
    OPENWEATHER: {
        CURRENT_URL: "https://api.openweathermap.org/data/2.5/weather",
        FORECAST_URL: "https://api.openweathermap.org/data/2.5/forecast",
        GEOCODING_URL: "https://api.openweathermap.org/geo/1.0/direct",
        REVERSE_GEO_URL: "https://api.openweathermap.org/geo/1.0/reverse",
        AIR_POLLUTION_URL: "https://api.openweathermap.org/data/2.5/air_pollution",
        ICON_BASE_URL: "https://openweathermap.org/img/wn/"
    },

    // Open-Meteo Fallback API (Zero-config, no API key needed, high reliability fallback)
    OPENMETEO: {
        BASE_URL: "https://api.open-meteo.com/v1/forecast",
        GEOCODING_URL: "https://geocoding-api.open-meteo.com/v1/search"
    },

    // Local Storage Keys
    STORAGE_KEYS: {
        RECENT_SEARCHES: "weathernow_recent_searches",
        TEMP_UNIT: "weathernow_temp_unit", // 'celsius' or 'fahrenheit'
        THEME: "weathernow_theme", // 'dark' or 'light'
        CUSTOM_API_KEY: "weathernow_user_api_key"
    },

    // Maximum number of recent searches to store
    MAX_RECENT_SEARCHES: 6,

    // Auto-refresh interval in milliseconds (e.g., every 30 minutes)
    AUTO_REFRESH_INTERVAL: 30 * 60 * 1000
};

// Freeze configuration to prevent accidental runtime mutations
Object.freeze(CONFIG.OPENWEATHER);
Object.freeze(CONFIG.OPENMETEO);
Object.freeze(CONFIG.STORAGE_KEYS);
