# 🌤️ WeatherNow — Modern Real-Time Weather Dashboard

> A high-performance, responsive weather application engineered with **HTML5, CSS3 (Vanilla Glassmorphism), Modern JavaScript (ES6+ Modules), OpenWeatherMap API, and Chart.js**. Designed and optimized as a premier **BTech Computer Science & Engineering (CSE)** Capstone/Semester Project.

---

## 📌 1. Project Overview

**WeatherNow** delivers real-time meteorological intelligence for cities across the globe. Built with a sleek SaaS dashboard aesthetic, it features live atmospheric parameters, localized real-time clocks, interactive 24-hour temperature and precipitation charts, 7-day extended forecasts, dynamic animated particle backgrounds, geolocation-based weather tracking, and local storage state persistence.

---

## 🚀 2. Key Features

- 🔍 **Global City Search:** Search any city, town, or state worldwide with instant geocoding and Enter-key submission.
- 📍 **One-Click Geolocation ("Use My Location"):** Detects user coordinates via the browser HTML5 Geolocation API with robust permission and fallback handling.
- 🌡️ **Current Weather & Thermal Metrics:**
  - Real-time temperature with dynamic **°C ↔ °F unit conversion** without redundant API re-fetching.
  - "Feels Like" apparent temperature.
  - Daily minimum and maximum temperature spans.
  - Localized live clock synchronized with the target city's UTC timezone offset.
- 📊 **Detailed Meteorological Insights (8 Key Metrics):**
  1. 💧 **Relative Humidity (%)** with moisture visual progress bar.
  2. 💨 **Wind Speed & Direction** with animated rotating compass dial (0–360°).
  3. 🧭 **Atmospheric Pressure (hPa)**.
  4. 👁️ **Visibility (km / mi)** with clear range indicator.
  5. ☀️ **UV Index (UVI)** with categorized safety badges (*Low, Moderate, High, Very High, Extreme*).
  6. 🌅 **Sunrise & Sunset Trajectory** with computed day length and real-time sun arc progress.
  7. ☁️ **Cloudiness Percentage (%)**.
  8. 🌡️ **Dew Point (°C / °F)** calculated via Magnus-Tetens meteorological formula.
- 🕒 **Today's Hourly Forecast:** Horizontally scrollable 24-hour carousel with weather icons, temperatures, and rain probabilities.
- 📅 **7-Day Extended Forecast:** Complete multi-day outlook featuring condition badges, precipitation percentages, and visual temperature range bars.
- 📈 **Interactive Visual Analytics (Chart.js):**
  - **24-Hour Temperature Variation:** Smooth cubic bezier line chart with radiant gradient fills and interactive tooltips.
  - **Precipitation Probability:** Rounded bar chart illustrating rain likelihood throughout the day.
  - Automatic chart theme synchronization on dark/light mode toggle.
- 🎨 **Dynamic Atmospheric Visuals & Particle Engine:**
  - Real-time background atmosphere transitions reacting to current weather (*Sunny Day, Clear Night, Overcast Clouds, Rain Showers, Thunderstorms, Snow, Mist/Fog*).
  - HTML5 Canvas particle animation overlay (raindrops, snowflakes, twinkling night stars).
- 🌓 **Theme Toggle (Dark & Light Mode):** Preserves user preferences across sessions in `localStorage`.
- 🕒 **Recent Search History:** Quick-access chip bar storing previous searches with one-click re-query and history clearing.
- ⚡ **Dual-Engine Architecture (Zero-Setup Live Fallback):** Runs seamlessly right out of the box with zero configuration, while supporting full OpenWeatherMap API keys.

---

## 🛠️ 3. Technologies & Libraries

| Technology | Purpose |
| :--- | :--- |
| **HTML5** | Semantic structure, accessible landmarks, and ARIA attributes |
| **Vanilla CSS3** | Custom properties (design tokens), Glassmorphism (`backdrop-filter`), CSS Grid, Flexbox, Keyframe animations |
| **Modern JavaScript (ES6+)** | Modular logic, `async/await`, Promises, DOM manipulation, HTML5 Geolocation, Canvas API, `localStorage` |
| **Chart.js (v4.4)** | Responsive 24h temperature and rain probability interactive charts |
| **Lucide Icons** | Professional vector iconography for meteorological states and dashboard controls |
| **OpenWeatherMap API** | Primary meteorological data provider (Current, Forecast, Geocoding) |
| **Open-Meteo API** | High-reliability instant live fallback engine (no API key required) |

---

## 📂 4. Project Directory Structure

```
weather/
│
├── index.html              # Main HTML5 entrypoint & dashboard layout
│
├── css/
│   └── style.css           # Complete design system, glassmorphism, animations & media queries
│
├── js/
│   ├── config.js           # Centralized API endpoints, default cities, and storage keys
│   ├── storage.js          # LocalStorage management (searches, units, theme, API key)
│   ├── api.js              # Asynchronous weather API service & data normalization
│   ├── charts.js           # Chart.js visualization service & theme adaptation
│   ├── ui.js               # DOM rendering, particle animations & toast alerts
│   └── app.js              # Application controller, event listeners & initialization
│
├── assets/
│   ├── favicon.svg         # Modern vector app icon
│   └── icons/              # Local graphical assets
│
├── .env.example            # Environment configuration template
└── README.md               # Complete project documentation & viva guide
```

---

## ⚡ 5. Installation & Setup Guide

### Step 1: Open the Project
Extract or clone the project folder into your preferred directory:
```bash
cd weather
```

### Step 2: Configure Your OpenWeatherMap API Key (Optional but Recommended)
1. Sign up for a free account at [OpenWeatherMap](https://openweathermap.org/).
2. Navigate to your API keys page and generate a free API key.
3. Open `js/config.js` and insert your API key:
   ```javascript
   const CONFIG = {
       API_KEY: "YOUR_ACTUAL_OPENWEATHER_API_KEY",
       // ...
   };
   ```
> 💡 *Tip: You can also enter or update your API key directly inside the website UI by clicking the **Settings (⚙️)** icon in the top navigation bar!*

### Step 3: Run the Application Locally
You can open `index.html` directly in any modern web browser, or serve it using a lightweight local web server:

**Option A: Using VS Code Live Server**
- Right-click `index.html` → Click **"Open with Live Server"**.

**Option B: Using Python HTTP Server**
```bash
# Python 3
python -m http.server 8000
```
Open your browser and visit: `http://localhost:8000`

**Option C: Using Node.js (npx serve)**
```bash
npx serve .
```

---

## 📡 6. API Documentation & Data Flow

### 1. Direct Geocoding API
- **Endpoint:** `GET https://api.openweathermap.org/geo/1.0/direct`
- **Parameters:** `q={cityName}&limit=1&appid={API_KEY}`
- **Purpose:** Converts human-readable city query (e.g. "Delhi", "London") into geographical latitude and longitude coordinates.

### 2. Current Weather Data API
- **Endpoint:** `GET https://api.openweathermap.org/data/2.5/weather`
- **Parameters:** `lat={latitude}&lon={longitude}&units=metric&appid={API_KEY}`
- **Returns:** Real-time temperature, feels like, humidity, atmospheric pressure, wind speed, wind direction in degrees, cloudiness, sunrise/sunset epoch timestamps, and weather condition codes.

### 3. 5-Day / 3-Hour Forecast API
- **Endpoint:** `GET https://api.openweathermap.org/data/2.5/forecast`
- **Parameters:** `lat={latitude}&lon={longitude}&units=metric&appid={API_KEY}`
- **Returns:** 40 forecast data points spanning 5 days at 3-hour increments. Our `js/api.js` engine aggregates these points into:
  - An hourly 24-hour carousel with interpolated metrics.
  - A 7-day daily high/low forecast matrix.
  - 24-hour temperature and precipitation arrays for Chart.js.

### 4. Reverse Geocoding API
- **Endpoint:** `GET https://api.openweathermap.org/geo/1.0/reverse`
- **Parameters:** `lat={latitude}&lon={longitude}&limit=1&appid={API_KEY}`
- **Purpose:** Converts GPS device coordinates from `navigator.geolocation` into the exact city and country name.

---

## 🧠 7. Architecture & Communication Workflow

```
[ User Input / Geolocation ]
            │
            ▼
     [ js/app.js ]  ──(Event Dispatcher)──▶  [ js/storage.js ]
            │                                    (Persist history, units, theme)
            ▼
     [ js/api.js ]
     ┌──────┴────────────────────────────────────┐
     ▼                                           ▼
[ OpenWeatherMap API ]                 [ Open-Meteo Engine ]
(Primary API Provider)                 (Zero-Config Fallback)
     └──────┬────────────────────────────────────┘
            ▼
   (Normalized Payload)
            │
    ┌───────┴───────────────────────┐
    ▼                               ▼
[ js/ui.js ]                [ js/charts.js ]
- Dynamic Atmosphere       - 24h Temp Line Chart
- Hero Weather Card        - Rain Probability Bar
- 8 Metrics Grid           - Dark/Light Theme Sync
- Hourly Carousel
- 7-Day Forecast Matrix
```

---

## 🔒 8. Security & API Best Practices

- **Separation of Secrets:** API keys are maintained in `js/config.js` and `.env.example` templates without hardcoding secret credentials in business logic.
- **Client-Side Storage:** Custom user-supplied keys in the UI modal are stored safely in the user's private `localStorage`.
- **Production Architecture Note:** In enterprise production deployments, weather API calls should be routed through a backend reverse proxy (e.g. Node.js/Express or Cloud Functions) to shield API keys from browser inspection and enforce rate limiting.

---

## 🔮 9. Future Improvements & Roadmap

1. **Air Quality Index (AQI):** Comprehensive PM2.5, PM10, CO, NO2, and Ozone pollutant monitoring.
2. **Interactive Weather Radar & Satellite Maps:** Leaflet.js / OpenLayers layer with precipitation radar tiles.
3. **Severe Weather Push Notifications:** Browser Service Worker notifications for cyclone, thunderstorm, and heatwave alerts.
4. **Progressive Web App (PWA):** Offline service worker caching and installable home-screen mobile app support.
5. **Multi-City Comparison Dashboard:** Side-by-side weather telemetry for multiple favorite cities.

---

## 👨‍💻 10. Author & Project Credits

- **Project:** WeatherNow Weather Dashboard
- **Course:** B.Tech Computer Science & Engineering (CSE)
- **License:** MIT Open Source
