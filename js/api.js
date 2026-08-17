/**
 * WeatherNow - API Service Module
 * -------------------------------------------------------------
 * Handles asynchronous weather data retrieval, coordinate resolution,
 * data normalization, and dual-provider support (OpenWeatherMap + Open-Meteo fallback).
 */

const WeatherAPI = {
    /**
     * Get cardinal direction string from degrees (e.g. 180 -> 'S')
     * @param {number} deg - Wind direction in degrees
     * @returns {string} Cardinal direction
     */
    getWindDirection(deg) {
        if (typeof deg !== 'number') return 'N/A';
        const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 
                            'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
        const index = Math.round(deg / 22.5) % 16;
        return directions[index];
    },

    /**
     * Calculate approximate dew point in Celsius using Magnus formula
     * @param {number} tempC - Temperature in Celsius
     * @param {number} humidity - Relative humidity percentage (0-100)
     * @returns {number} Dew point in Celsius
     */
    calculateDewPoint(tempC, humidity) {
        if (tempC == null || humidity == null) return tempC;
        const a = 17.27;
        const b = 237.7;
        const alpha = ((a * tempC) / (b + tempC)) + Math.log(humidity / 100);
        const dewPoint = (b * alpha) / (a - alpha);
        return Math.round(dewPoint * 10) / 10;
    },

    /**
     * Calculate UV index rating category
     * @param {number} uvi
     * @returns {string} UV Category label
     */
    getUvCategory(uvi) {
        if (uvi == null) return "Moderate";
        if (uvi < 3) return "Low";
        if (uvi < 6) return "Moderate";
        if (uvi < 8) return "High";
        if (uvi < 11) return "Very High";
        return "Extreme";
    },

    /**
     * Map WMO weather interpretation code (Open-Meteo) to standard weather conditions
     * @param {number} code
     * @param {boolean} isDay
     */
    mapWmoCode(code, isDay = true) {
        // WMO Code mappings
        const codeMap = {
            0: { main: "Clear", desc: "Clear sky", icon: isDay ? "sun" : "moon" },
            1: { main: "Mainly Clear", desc: "Mainly clear", icon: isDay ? "sun" : "moon" },
            2: { main: "Partly Cloudy", desc: "Partly cloudy", icon: isDay ? "cloud-sun" : "cloud-moon" },
            3: { main: "Overcast", desc: "Overcast", icon: "cloud" },
            45: { main: "Fog", desc: "Foggy", icon: "cloud-fog" },
            48: { main: "Fog", desc: "Depositing rime fog", icon: "cloud-fog" },
            51: { main: "Drizzle", desc: "Light drizzle", icon: "cloud-drizzle" },
            53: { main: "Drizzle", desc: "Moderate drizzle", icon: "cloud-drizzle" },
            55: { main: "Drizzle", desc: "Dense drizzle", icon: "cloud-drizzle" },
            61: { main: "Rain", desc: "Slight rain", icon: "cloud-rain" },
            63: { main: "Rain", desc: "Moderate rain", icon: "cloud-rain" },
            65: { main: "Rain", desc: "Heavy rain", icon: "cloud-rain-heavy" },
            71: { main: "Snow", desc: "Slight snow fall", icon: "snowflake" },
            73: { main: "Snow", desc: "Moderate snow fall", icon: "snowflake" },
            75: { main: "Snow", desc: "Heavy snow fall", icon: "snowflake" },
            80: { main: "Rain", desc: "Rain showers", icon: "cloud-rain" },
            81: { main: "Rain", desc: "Heavy rain showers", icon: "cloud-rain-heavy" },
            82: { main: "Rain", desc: "Violent rain showers", icon: "cloud-lightning" },
            95: { main: "Thunderstorm", desc: "Thunderstorm", icon: "cloud-lightning" },
            96: { main: "Thunderstorm", desc: "Thunderstorm with hail", icon: "cloud-lightning" },
            99: { main: "Thunderstorm", desc: "Severe thunderstorm with hail", icon: "cloud-lightning" }
        };

        return codeMap[code] || { main: "Clouds", desc: "Cloudy", icon: "cloud" };
    },

    /**
     * Map OpenWeather icon code to Lucide icon name and condition
     * @param {string} iconCode
     * @param {string} mainCondition
     */
    mapOpenWeatherIcon(iconCode, mainCondition) {
        const isNight = iconCode ? iconCode.includes('n') : false;
        const main = (mainCondition || "").toLowerCase();

        if (main.includes("thunderstorm")) return "cloud-lightning";
        if (main.includes("drizzle")) return "cloud-drizzle";
        if (main.includes("rain")) return iconCode === "10d" || iconCode === "10n" ? "cloud-rain" : "cloud-rain-heavy";
        if (main.includes("snow")) return "snowflake";
        if (main.includes("clear")) return isNight ? "moon" : "sun";
        if (main.includes("clouds")) {
            if (iconCode === "02d" || iconCode === "02n") return isNight ? "cloud-moon" : "cloud-sun";
            return "cloud";
        }
        if (["mist", "smoke", "haze", "dust", "fog", "sand", "ash", "squall", "tornado"].includes(main)) {
            return "cloud-fog";
        }
        return isNight ? "moon" : "sun";
    },

    /**
     * Parse raw location search query into main term and geographic hints (state, country)
     * e.g. "assam,india" -> mainTerm: "assam", hints: ["india"]
     * @param {string} query
     */
    parseLocationQuery(query) {
        if (!query || typeof query !== 'string') return null;
        const clean = query.trim();
        if (!clean) return null;

        const parts = clean.split(/[,;/]+/).map(p => p.trim()).filter(Boolean);
        const mainTerm = parts[0] || clean;
        const hints = parts.slice(1).map(p => p.toLowerCase());

        return {
            raw: clean,
            mainTerm: mainTerm,
            hints: hints,
            parts: parts
        };
    },

    /**
     * Score a location candidate against parsed user query for relevance ranking
     * @param {object} candidate
     * @param {object} parsed
     * @returns {number} Score
     */
    scoreCandidate(candidate, parsed) {
        let score = 0;
        const candName = (candidate.name || '').trim().toLowerCase();
        const candCountry = (candidate.country || '').trim().toLowerCase();
        const candCountryCode = (candidate.countryCode || candidate.country_code || '').trim().toLowerCase();
        const candState = (candidate.state || candidate.admin1 || '').trim().toLowerCase();
        const main = parsed.mainTerm.toLowerCase();
        const raw = parsed.raw.toLowerCase();

        // 1. Name Match
        if (candName === main) {
            score += 160; // Exact match on main search term (e.g. "assam" === "assam")
        } else if (candName === raw) {
            score += 190; // Exact match on full raw string
        } else if (candName.startsWith(main)) {
            // Partial prefix match (e.g. "assamannur" when searching "assam")
            const extraChars = candName.length - main.length;
            score += Math.max(10, 70 - (extraChars * 7));
        } else if (candName.includes(main)) {
            score += 25;
        }

        // 2. Geographic Hints Match (State / Country / Admin)
        if (parsed.hints.length > 0) {
            let matchedHint = false;

            for (const hint of parsed.hints) {
                const is2Letter = hint.length === 2;

                // Country code match (e.g. "in", "us", "uk", "gb", "ca", "de", "fr")
                if (is2Letter && (candCountryCode === hint || (hint === 'uk' && candCountryCode === 'gb'))) {
                    score += 130;
                    matchedHint = true;
                } else if (!is2Letter && (candCountry === hint || candCountry.includes(hint))) {
                    score += 120;
                    matchedHint = true;
                }

                // State / Admin1 match (e.g. "assam", "texas", "california", "ontario")
                if (candState === hint || candState.includes(hint)) {
                    score += 95;
                    matchedHint = true;
                }
            }

            // Penalty if user specified a country/state hint and this candidate does not match
            if (!matchedHint) {
                const knownCountries = ['india', 'in', 'usa', 'us', 'uk', 'gb', 'united kingdom', 'canada', 'ca', 'australia', 'au', 'germany', 'de', 'france', 'fr', 'japan', 'jp', 'china', 'cn', 'brazil', 'br'];
                if (parsed.hints.some(h => knownCountries.includes(h) || h.length === 2)) {
                    score -= 180;
                }
            }
        }

        // 3. Administrative Importance & Feature Code
        const fCode = candidate.featureCode || candidate.feature_code || '';
        if (fCode.startsWith('PPLC')) score += 35; // Capital city
        else if (fCode.startsWith('ADM1')) score += 30; // State / Region (e.g. Assam state)
        else if (fCode.startsWith('PPLA')) score += 20; // Major seat
        else if (fCode.startsWith('PPL')) score += 10;

        // 4. Population Weighting (Logarithmic)
        const pop = candidate.population || 0;
        if (pop > 0) {
            score += Math.min(30, Math.log10(pop) * 4);
        }

        return score;
    },

    /**
     * Search and retrieve ranked location candidates across providers
     * @param {string} query - Raw search query (e.g. "assam,india", "London, UK", "Tokyo")
     * @param {number} limit - Maximum number of candidates to return
     * @returns {Promise<Array<object>>}
     */
    async searchLocations(query, limit = 6) {
        const parsed = this.parseLocationQuery(query);
        if (!parsed) return [];

        const candidates = [];
        const apiKey = Storage.getActiveApiKey();

        // 1. OpenWeather Direct Geocoding (if API key available)
        if (apiKey) {
            try {
                const geoUrl = `${CONFIG.OPENWEATHER.GEOCODING_URL}?q=${encodeURIComponent(parsed.raw)}&limit=5&appid=${apiKey}`;
                const res = await fetch(geoUrl);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        data.forEach(item => {
                            candidates.push({
                                name: item.name,
                                state: item.state || '',
                                country: item.country || '',
                                countryCode: (item.country || '').toUpperCase(),
                                lat: item.lat,
                                lon: item.lon,
                                population: 0,
                                source: 'openweather'
                            });
                        });
                    }
                }
            } catch (err) {
                console.warn("OpenWeather geocoding error:", err);
            }
        }

        // 2. Open-Meteo Geocoding (Primary intelligent provider)
        try {
            // Search primary term first (e.g. "assam" for "assam,india")
            const searchPromises = [
                fetch(`${CONFIG.OPENMETEO.GEOCODING_URL}?name=${encodeURIComponent(parsed.mainTerm)}&count=20&language=en&format=json`)
            ];

            // If query contains spaces or commas, also search the full sanitized term
            if (parsed.hints.length > 0) {
                const sanitized = parsed.raw.replace(/[,;/]+/g, ' ').trim();
                if (sanitized.toLowerCase() !== parsed.mainTerm.toLowerCase()) {
                    searchPromises.push(
                        fetch(`${CONFIG.OPENMETEO.GEOCODING_URL}?name=${encodeURIComponent(sanitized)}&count=10&language=en&format=json`)
                    );
                }
            }

            const responses = await Promise.all(searchPromises);
            for (const res of responses) {
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.results)) {
                        data.results.forEach(item => {
                            candidates.push({
                                name: item.name,
                                state: item.admin1 || '',
                                country: item.country || '',
                                countryCode: (item.country_code || '').toUpperCase(),
                                lat: item.latitude,
                                lon: item.longitude,
                                population: item.population || 0,
                                featureCode: item.feature_code || '',
                                source: 'openmeteo'
                            });
                        });
                    }
                }
            }
        } catch (err) {
            console.warn("Open-Meteo geocoding query error:", err);
        }

        // 3. Fallback to Photon (OpenStreetMap) if few or no candidates found
        if (candidates.length === 0) {
            try {
                const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(parsed.raw)}&limit=6&lang=en`;
                const res = await fetch(photonUrl);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.features)) {
                        data.features.forEach(feat => {
                            const p = feat.properties || {};
                            const coords = feat.geometry && feat.geometry.coordinates ? feat.geometry.coordinates : null;
                            if (coords && coords.length >= 2) {
                                candidates.push({
                                    name: p.name || p.city || p.locality || parsed.mainTerm,
                                    state: p.state || '',
                                    country: p.country || '',
                                    countryCode: (p.countrycode || '').toUpperCase(),
                                    lat: coords[1],
                                    lon: coords[0],
                                    population: 0,
                                    source: 'photon'
                                });
                            }
                        });
                    }
                }
            } catch (err) {
                console.warn("Photon fallback geocoding error:", err);
            }
        }

        // 4. Deduplicate candidates by coordinates (~5km proximity)
        const unique = [];
        for (const cand of candidates) {
            if (cand.lat == null || cand.lon == null) continue;
            const exists = unique.some(u => 
                Math.abs(u.lat - cand.lat) < 0.08 && 
                Math.abs(u.lon - cand.lon) < 0.08 &&
                u.name.toLowerCase() === cand.name.toLowerCase()
            );
            if (!exists) {
                // Compute relevance score
                cand.score = this.scoreCandidate(cand, parsed);
                
                // Format display names
                const statePart = cand.state && cand.state.toLowerCase() !== cand.name.toLowerCase() ? cand.state : '';
                const secondaryParts = [statePart, cand.countryCode || cand.country].filter(Boolean);
                cand.secondaryName = secondaryParts.join(', ');
                cand.displayName = secondaryParts.length > 0 ? `${cand.name}, ${cand.secondaryName}` : cand.name;

                unique.push(cand);
            }
        }

        // 5. Sort by descending relevance score
        unique.sort((a, b) => b.score - a.score);

        return unique.slice(0, limit);
    },

    /**
     * 1. Get City Coordinates by name (Geocoding with intelligent matching)
     * @param {string} city
     * @returns {Promise<{lat: number, lon: number, name: string, country: string, state: string, displayName: string}>}
     */
    async getCityCoordinates(city) {
        if (!city || !city.trim()) {
            throw new Error("Please enter a valid city name.");
        }

        const cleanCity = city.trim();
        const candidates = await this.searchLocations(cleanCity, 5);

        if (candidates.length === 0) {
            throw new Error(`Location "${cleanCity}" not found. Please check the spelling and try again.`);
        }

        const bestMatch = candidates[0];
        return {
            lat: bestMatch.lat,
            lon: bestMatch.lon,
            name: bestMatch.name,
            country: bestMatch.countryCode || bestMatch.country || "",
            state: bestMatch.state || "",
            displayName: bestMatch.displayName
        };
    },

    /**
     * 2. Reverse Geocode Coordinates to City Name
     * @param {number} lat
     * @param {number} lon
     * @returns {Promise<{name: string, country: string}>}
     */
    async reverseGeocode(lat, lon) {
        const apiKey = Storage.getActiveApiKey();

        if (apiKey) {
            try {
                const url = `${CONFIG.OPENWEATHER.REVERSE_GEO_URL}?lat=${lat}&lon=${lon}&limit=1&appid=${apiKey}`;
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.length > 0) {
                        return {
                            name: data[0].name,
                            country: data[0].country || ""
                        };
                    }
                }
            } catch (e) {
                console.warn("OpenWeather reverse geocode error:", e);
            }
        }

        // BigDataCloud or Open-Meteo reverse geocode fallback
        try {
            const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                return {
                    name: data.city || data.locality || data.principalSubdivision || "Current Location",
                    country: data.countryCode || ""
                };
            }
        } catch (e) {
            console.warn("Reverse geocode fallback error:", e);
        }

        return { name: "Current Location", country: "" };
    },

    /**
     * Fetch complete weather payload via OpenWeatherMap APIs
     * @param {number} lat
     * @param {number} lon
     * @param {string} cityName
     * @param {string} countryCode
     */
    async fetchFromOpenWeather(lat, lon, cityName, countryCode) {
        const apiKey = Storage.getActiveApiKey();
        if (!apiKey) throw new Error("No API key available");

        // Concurrent fetch for Current Weather + 5-day/3-hour Forecast
        const currentWeatherUrl = `${CONFIG.OPENWEATHER.CURRENT_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;
        const forecastUrl = `${CONFIG.OPENWEATHER.FORECAST_URL}?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;

        const [currRes, forecastRes] = await Promise.all([
            fetch(currentWeatherUrl),
            fetch(forecastUrl)
        ]);

        if (currRes.status === 401 || forecastRes.status === 401) {
            throw new Error("Invalid or inactive OpenWeather API Key. Please verify your key.");
        }
        if (currRes.status === 429 || forecastRes.status === 429) {
            throw new Error("API rate limit exceeded. Please wait a moment or try again later.");
        }
        if (!currRes.ok || !forecastRes.ok) {
            throw new Error("Error retrieving data from OpenWeather service.");
        }

        const currData = await currRes.json();
        const forecastData = await forecastRes.json();

        // Calculate UV / Sunrise / Sunset / Dew Point
        const temp = Math.round(currData.main.temp);
        const feelsLike = Math.round(currData.main.feels_like);
        const humidity = currData.main.humidity;
        const pressure = currData.main.pressure;
        const windSpeed = Math.round(currData.wind.speed * 3.6); // Convert m/s to km/h
        const windDeg = currData.wind.deg || 0;
        const windDir = this.getWindDirection(windDeg);
        const visibilityKm = currData.visibility ? Math.round((currData.visibility / 1000) * 10) / 10 : 10;
        const clouds = currData.clouds ? currData.clouds.all : 0;
        const dewPoint = this.calculateDewPoint(currData.main.temp, humidity);

        const weatherObj = currData.weather && currData.weather[0] ? currData.weather[0] : { main: "Clear", description: "Clear sky", icon: "01d" };
        const iconName = this.mapOpenWeatherIcon(weatherObj.icon, weatherObj.main);

        const sunriseTime = currData.sys.sunrise ? new Date(currData.sys.sunrise * 1000) : new Date();
        const sunsetTime = currData.sys.sunset ? new Date(currData.sys.sunset * 1000) : new Date();
        
        // Approximate UV Index from clouds and sun angle if direct UVI not in standard free tier
        const now = Date.now() / 1000;
        const isDaytime = now >= currData.sys.sunrise && now <= currData.sys.sunset;
        let estimatedUv = 0;
        if (isDaytime) {
            const solarZenithProgress = Math.sin(((now - currData.sys.sunrise) / (currData.sys.sunset - currData.sys.sunrise)) * Math.PI);
            estimatedUv = Math.max(0, Math.round((solarZenithProgress * 9 * (1 - (clouds / 150))) * 10) / 10);
        }

        // Process Hourly Forecast (first 8 slots = 24 hours)
        const hourlyList = (forecastData.list || []).slice(0, 8).map(item => {
            const itemDate = new Date(item.dt * 1000);
            const hours = itemDate.getHours();
            const timeStr = itemDate.toLocaleTimeString([], { hour: 'numeric', hour12: true });
            const itemWeather = item.weather[0] || { main: "Clear", icon: "01d" };
            return {
                time: timeStr,
                timestamp: item.dt,
                temp: Math.round(item.main.temp),
                icon: this.mapOpenWeatherIcon(itemWeather.icon, itemWeather.main),
                condition: itemWeather.main,
                description: itemWeather.description,
                pop: Math.round((item.pop || 0) * 100) // Precipitation probability %
            };
        });

        // Process 7-day (or 5-day) Forecast by aggregating 3h slots into distinct days
        const dailyMap = {};
        (forecastData.list || []).forEach(item => {
            const dateObj = new Date(item.dt * 1000);
            const dayKey = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
            
            if (!dailyMap[dayKey]) {
                dailyMap[dayKey] = {
                    dayName: dayName,
                    dateFormatted: dayKey,
                    temps: [],
                    icons: [],
                    conditions: [],
                    pops: []
                };
            }
            dailyMap[dayKey].temps.push(item.main.temp);
            dailyMap[dayKey].icons.push(item.weather[0].icon);
            dailyMap[dayKey].conditions.push(item.weather[0].main);
            dailyMap[dayKey].pops.push(item.pop || 0);
        });

        const dailyList = Object.keys(dailyMap).map(key => {
            const day = dailyMap[key];
            const maxTemp = Math.round(Math.max(...day.temps));
            const minTemp = Math.round(Math.min(...day.temps));
            const avgPop = Math.round((day.pops.reduce((a, b) => a + b, 0) / day.pops.length) * 100);
            const dominantIcon = day.icons[Math.floor(day.icons.length / 2)] || "01d";
            const dominantCond = day.conditions[Math.floor(day.conditions.length / 2)] || "Clear";
            
            return {
                dayName: day.dayName,
                dateFormatted: day.dateFormatted,
                tempMax: maxTemp,
                tempMin: minTemp,
                icon: this.mapOpenWeatherIcon(dominantIcon, dominantCond),
                condition: dominantCond,
                pop: avgPop
            };
        });

        return {
            city: {
                name: cityName || currData.name,
                country: countryCode || currData.sys.country || "",
                lat: lat,
                lon: lon,
                timezoneOffset: currData.timezone || 0
            },
            current: {
                temp: temp,
                feelsLike: feelsLike,
                tempMin: Math.round(currData.main.temp_min),
                tempMax: Math.round(currData.main.temp_max),
                condition: weatherObj.main,
                description: weatherObj.description.charAt(0).toUpperCase() + weatherObj.description.slice(1),
                icon: iconName,
                iconCode: weatherObj.icon,
                humidity: humidity,
                windSpeed: windSpeed,
                windDeg: windDeg,
                windDir: windDir,
                pressure: pressure,
                visibility: visibilityKm,
                uvIndex: estimatedUv,
                uvCategory: this.getUvCategory(estimatedUv),
                clouds: clouds,
                dewPoint: dewPoint,
                sunrise: sunriseTime,
                sunset: sunsetTime,
                isDaytime: isDaytime
            },
            hourly: hourlyList,
            daily: dailyList,
            provider: "OpenWeatherMap"
        };
    },

    /**
     * Fetch complete weather payload via Open-Meteo (Zero-key instant fallback)
     * @param {number} lat
     * @param {number} lon
     * @param {string} cityName
     * @param {string} countryCode
     */
    async fetchFromOpenMeteo(lat, lon, cityName, countryCode) {
        const params = new URLSearchParams({
            latitude: lat,
            longitude: lon,
            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "is_day",
                "weather_code",
                "surface_pressure",
                "wind_speed_10m",
                "wind_direction_10m",
                "cloud_cover",
                "visibility"
            ].join(","),
            hourly: [
                "temperature_2m",
                "weather_code",
                "precipitation_probability"
            ].join(","),
            daily: [
                "weather_code",
                "temperature_2m_max",
                "temperature_2m_min",
                "sunrise",
                "sunset",
                "uv_index_max",
                "precipitation_probability_max"
            ].join(","),
            timezone: "auto",
            forecast_days: 7
        });

        const url = `${CONFIG.OPENMETEO.BASE_URL}?${params.toString()}`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`Weather service error (${res.status})`);
        }

        const data = await res.json();
        const curr = data.current;
        const isDay = curr.is_day === 1;
        const wmo = this.mapWmoCode(curr.weather_code, isDay);

        const temp = Math.round(curr.temperature_2m);
        const feelsLike = Math.round(curr.apparent_temperature);
        const humidity = curr.relative_humidity_2m;
        const pressure = Math.round(curr.surface_pressure);
        const windSpeed = Math.round(curr.wind_speed_10m); // km/h
        const windDeg = curr.wind_direction_10m;
        const windDir = this.getWindDirection(windDeg);
        const visibilityKm = curr.visibility ? Math.round((curr.visibility / 1000) * 10) / 10 : 10;
        const clouds = curr.cloud_cover;
        const dewPoint = this.calculateDewPoint(temp, humidity);

        // Daily sunrise, sunset, UV
        const todaySunriseStr = data.daily.sunrise[0];
        const todaySunsetStr = data.daily.sunset[0];
        const sunriseTime = todaySunriseStr ? new Date(todaySunriseStr) : new Date();
        const sunsetTime = todaySunsetStr ? new Date(todaySunsetStr) : new Date();
        const uvIndex = data.daily.uv_index_max && data.daily.uv_index_max[0] != null ? data.daily.uv_index_max[0] : 4.5;

        // Process 24-hour forecast from hourly data
        const hourlyList = [];
        const currentIsoHour = new Date().toISOString().slice(0, 13);
        let startIndex = data.hourly.time.findIndex(t => t.startsWith(currentIsoHour));
        if (startIndex === -1) startIndex = 0;

        for (let i = startIndex; i < startIndex + 24 && i < data.hourly.time.length; i += 2) {
            const tDate = new Date(data.hourly.time[i]);
            const wCode = data.hourly.weather_code[i];
            const hWmo = this.mapWmoCode(wCode, tDate.getHours() >= 6 && tDate.getHours() < 19);
            
            hourlyList.push({
                time: tDate.toLocaleTimeString([], { hour: 'numeric', hour12: true }),
                timestamp: Math.floor(tDate.getTime() / 1000),
                temp: Math.round(data.hourly.temperature_2m[i]),
                icon: hWmo.icon,
                condition: hWmo.main,
                description: hWmo.desc,
                pop: data.hourly.precipitation_probability ? data.hourly.precipitation_probability[i] : 0
            });
        }

        // Process 7-Day Forecast
        const dailyList = [];
        for (let i = 0; i < (data.daily.time || []).length; i++) {
            const dDate = new Date(data.daily.time[i]);
            const dWmo = this.mapWmoCode(data.daily.weather_code[i], true);
            const isToday = i === 0;
            
            dailyList.push({
                dayName: isToday ? "Today" : dDate.toLocaleDateString('en-US', { weekday: 'long' }),
                dateFormatted: dDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
                tempMax: Math.round(data.daily.temperature_2m_max[i]),
                tempMin: Math.round(data.daily.temperature_2m_min[i]),
                icon: dWmo.icon,
                condition: dWmo.main,
                pop: data.daily.precipitation_probability_max ? data.daily.precipitation_probability_max[i] : 10
            });
        }

        return {
            city: {
                name: cityName || "Target Location",
                country: countryCode || "",
                lat: lat,
                lon: lon,
                timezoneOffset: data.utc_offset_seconds || 0
            },
            current: {
                temp: temp,
                feelsLike: feelsLike,
                tempMin: Math.round(data.daily.temperature_2m_min[0]),
                tempMax: Math.round(data.daily.temperature_2m_max[0]),
                condition: wmo.main,
                description: wmo.desc,
                icon: wmo.icon,
                iconCode: isDay ? "01d" : "01n",
                humidity: humidity,
                windSpeed: windSpeed,
                windDeg: windDeg,
                windDir: windDir,
                pressure: pressure,
                visibility: visibilityKm,
                uvIndex: uvIndex,
                uvCategory: this.getUvCategory(uvIndex),
                clouds: clouds,
                dewPoint: dewPoint,
                sunrise: sunriseTime,
                sunset: sunsetTime,
                isDaytime: isDay
            },
            hourly: hourlyList,
            daily: dailyList,
            provider: "Open-Meteo (Real-Time Live Met)"
        };
    },

    /**
     * 3. Main function: Get Weather by Coordinates
     * Tries OpenWeather first if API key configured; automatically falls back to Open-Meteo.
     * @param {number} lat
     * @param {number} lon
     * @param {string} cityName
     * @param {string} countryCode
     * @param {string} stateName
     * @param {string} displayName
     */
    async getWeatherByCoordinates(lat, lon, cityName = "", countryCode = "", stateName = "", displayName = "") {
        if (lat == null || lon == null) {
            throw new Error("Latitude and longitude coordinates are required.");
        }

        // If city name is not provided, attempt reverse geocode
        if (!cityName) {
            try {
                const geo = await this.reverseGeocode(lat, lon);
                cityName = geo.name;
                countryCode = countryCode || geo.country;
            } catch (e) {
                cityName = "Current Location";
            }
        }

        let weatherResult;
        const apiKey = Storage.getActiveApiKey();

        if (apiKey) {
            try {
                weatherResult = await this.fetchFromOpenWeather(lat, lon, cityName, countryCode);
            } catch (err) {
                console.warn("OpenWeatherMap fetch failed, falling back to Open-Meteo engine:", err.message);
            }
        }

        if (!weatherResult) {
            weatherResult = await this.fetchFromOpenMeteo(lat, lon, cityName, countryCode);
        }

        // Attach enriched city metadata
        if (weatherResult && weatherResult.city) {
            weatherResult.city.state = stateName || weatherResult.city.state || "";
            weatherResult.city.displayName = displayName || `${cityName}${countryCode ? ', ' + countryCode : ''}`;
        }

        return weatherResult;
    },

    /**
     * 4. Main function: Get Current Weather & Forecast by City Name
     * @param {string} city - e.g. "assam,india", "Delhi", "London", "Tokyo"
     */
    async getCurrentWeather(city) {
        const coords = await this.getCityCoordinates(city);
        return await this.getWeatherByCoordinates(
            coords.lat,
            coords.lon,
            coords.name,
            coords.country,
            coords.state,
            coords.displayName
        );
    },

    /**
     * 5. Alias for getting full forecast for a city
     * @param {string} city
     */
    async getForecast(city) {
        return await this.getCurrentWeather(city);
    }
};
