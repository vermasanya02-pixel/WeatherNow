/**
 * WeatherNow - UI Renderer & Interaction Module
 * -------------------------------------------------------------
 * Manages all DOM rendering, animations, dynamic atmospheric backgrounds,
 * time updates, unit transformations, recent search chips, and toast alerts.
 */

const UI = {
    currentWeatherData: null,
    clockInterval: null,

    /**
     * Temperature conversion utilities
     */
    toFahrenheit(celsius) {
        return Math.round((celsius * 9/5) + 32);
    },

    formatTemp(celsius, unit) {
        if (celsius == null) return "--";
        const val = unit === 'fahrenheit' ? this.toFahrenheit(celsius) : celsius;
        return `${val}°${unit === 'fahrenheit' ? 'F' : 'C'}`;
    },

    /**
     * Re-render all Lucide icons in the DOM
     */
    refreshIcons() {
        if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
        }
    },

    /**
     * Show Toast Notification
     * @param {string} message - Message text
     * @param {string} type - 'error' | 'success' | 'info' | 'warning'
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type} animate-slide-in`;

        const iconMap = {
            error: 'alert-circle',
            success: 'check-circle',
            warning: 'alert-triangle',
            info: 'info'
        };

        toast.innerHTML = `
            <div class="toast-content">
                <i data-lucide="${iconMap[type] || 'info'}" class="toast-icon"></i>
                <span class="toast-text">${message}</span>
            </div>
            <button class="toast-close" aria-label="Close notification">&times;</button>
        `;

        const closeBtn = toast.querySelector('.toast-close');
        const removeToast = () => {
            toast.classList.add('animate-slide-out');
            setTimeout(() => toast.remove(), 300);
        };

        closeBtn.addEventListener('click', removeToast);
        setTimeout(removeToast, 5000);

        container.appendChild(toast);
        this.refreshIcons();
    },

    /**
     * Show / Hide Skeleton Loading State
     * @param {boolean} isLoading
     */
    setLoadingState(isLoading) {
        const dashboard = document.getElementById('weatherDashboard');
        const skeleton = document.getElementById('skeletonLoader');
        const searchBtn = document.getElementById('searchBtn');
        const geoBtn = document.getElementById('geoBtn');

        if (isLoading) {
            if (dashboard) dashboard.classList.add('hidden');
            if (skeleton) skeleton.classList.remove('hidden');
            if (searchBtn) searchBtn.setAttribute('disabled', 'true');
            if (geoBtn) geoBtn.setAttribute('disabled', 'true');
        } else {
            if (skeleton) skeleton.classList.add('hidden');
            if (dashboard) dashboard.classList.remove('hidden');
            if (searchBtn) searchBtn.removeAttribute('disabled');
            if (geoBtn) geoBtn.removeAttribute('disabled');
        }
    },

    /**
     * Dynamically update application atmosphere & background based on weather
     */
    updateAtmosphere(condition, isDaytime) {
        const body = document.body;
        const main = (condition || '').toLowerCase();
        
        // Remove existing weather background classes
        body.classList.remove(
            'bg-clear-day', 'bg-clear-night', 'bg-clouds-day', 'bg-clouds-night',
            'bg-rain', 'bg-thunderstorm', 'bg-snow', 'bg-mist'
        );

        let bgClass = 'bg-clear-day';

        if (main.includes('thunderstorm')) {
            bgClass = 'bg-thunderstorm';
        } else if (main.includes('rain') || main.includes('drizzle')) {
            bgClass = 'bg-rain';
        } else if (main.includes('snow')) {
            bgClass = 'bg-snow';
        } else if (['mist', 'fog', 'haze', 'smoke', 'dust'].some(term => main.includes(term))) {
            bgClass = 'bg-mist';
        } else if (main.includes('cloud') || main.includes('overcast')) {
            bgClass = isDaytime ? 'bg-clouds-day' : 'bg-clouds-night';
        } else {
            bgClass = isDaytime ? 'bg-clear-day' : 'bg-clear-night';
        }

        body.classList.add(bgClass);
        this.renderWeatherParticles(bgClass);
    },

    /**
     * Render dynamic canvas particle animation (rain, snow, stars)
     */
    renderWeatherParticles(bgClass) {
        const canvas = document.getElementById('weatherParticleCanvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        window.onresize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };

        if (window._weatherAnimFrame) {
            cancelAnimationFrame(window._weatherAnimFrame);
        }

        const particles = [];
        let particleType = 'none';

        if (bgClass === 'bg-rain' || bgClass === 'bg-thunderstorm') {
            particleType = 'rain';
            const count = bgClass === 'bg-thunderstorm' ? 90 : 50;
            for (let i = 0; i < count; i++) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    length: Math.random() * 20 + 10,
                    speed: Math.random() * 10 + 14,
                    opacity: Math.random() * 0.4 + 0.2
                });
            }
        } else if (bgClass === 'bg-snow') {
            particleType = 'snow';
            for (let i = 0; i < 60; i++) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    radius: Math.random() * 3 + 1,
                    speed: Math.random() * 1.5 + 0.8,
                    wind: Math.random() * 1 - 0.5,
                    opacity: Math.random() * 0.6 + 0.3
                });
            }
        } else if (bgClass === 'bg-clear-night' || bgClass === 'bg-clouds-night') {
            particleType = 'stars';
            for (let i = 0; i < 40; i++) {
                particles.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    radius: Math.random() * 1.5 + 0.5,
                    alpha: Math.random(),
                    speed: Math.random() * 0.02 + 0.005
                });
            }
        }

        const draw = () => {
            ctx.clearRect(0, 0, width, height);

            if (particleType === 'rain') {
                ctx.strokeStyle = 'rgba(186, 230, 253, 0.4)';
                ctx.lineWidth = 1.5;
                particles.forEach(p => {
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(p.x - 2, p.y + p.length);
                    ctx.stroke();

                    p.y += p.speed;
                    p.x -= 2;
                    if (p.y > height) {
                        p.y = -p.length;
                        p.x = Math.random() * width;
                    }
                });
            } else if (particleType === 'snow') {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                particles.forEach(p => {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fill();

                    p.y += p.speed;
                    p.x += p.wind;
                    if (p.y > height) {
                        p.y = -p.radius;
                        p.x = Math.random() * width;
                    }
                });
            } else if (particleType === 'stars') {
                particles.forEach(p => {
                    p.alpha += p.speed;
                    const opacity = Math.abs(Math.sin(p.alpha)) * 0.8 + 0.2;
                    ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            if (particleType !== 'none') {
                window._weatherAnimFrame = requestAnimationFrame(draw);
            }
        };

        if (particleType !== 'none') {
            draw();
        }
    },

    /**
     * Start live localized clock for the selected city
     */
    startLocalClock(timezoneOffset) {
        if (this.clockInterval) clearInterval(this.clockInterval);

        const updateClock = () => {
            const timeEl = document.getElementById('currentLocalTime');
            const dateEl = document.getElementById('currentLocalDate');
            if (!timeEl || !dateEl) return;

            const now = new Date();
            // Calculate UTC timestamp and add timezone offset in seconds
            const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
            const targetTime = new Date(utcTime + (timezoneOffset * 1000));

            timeEl.textContent = targetTime.toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit', 
                second: '2-digit', 
                hour12: true 
            });
            dateEl.textContent = targetTime.toLocaleDateString([], { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
            });
        };

        updateClock();
        this.clockInterval = setInterval(updateClock, 1000);
    },

    /**
     * Render the Main Weather Hero Card
     */
    renderMainCard(weatherData, unit) {
        const { city, current } = weatherData;

        document.getElementById('cityName').textContent = city.name;

        let locationSuffix = '';
        if (city.state && city.state.toLowerCase() !== city.name.toLowerCase()) {
            locationSuffix = city.country ? `, ${city.state}, ${city.country}` : `, ${city.state}`;
        } else if (city.country) {
            locationSuffix = `, ${city.country}`;
        }

        document.getElementById('countryName').textContent = locationSuffix;
        document.getElementById('weatherCondition').textContent = current.description;
        document.getElementById('currentTemp').textContent = this.formatTemp(current.temp, unit);
        document.getElementById('feelsLikeTemp').textContent = `Feels like ${this.formatTemp(current.feelsLike, unit)}`;
        document.getElementById('tempHighLow').textContent = `H: ${this.formatTemp(current.tempMax, unit)}  •  L: ${this.formatTemp(current.tempMin, unit)}`;
        
        const mainIconContainer = document.getElementById('mainWeatherIcon');
        if (mainIconContainer) {
            mainIconContainer.innerHTML = `<i data-lucide="${current.icon}" class="hero-icon"></i>`;
        }

        const providerBadge = document.getElementById('dataProviderBadge');
        if (providerBadge && weatherData.provider) {
            providerBadge.textContent = `Source: ${weatherData.provider}`;
        }
    },

    /**
     * Render Autocomplete Search Suggestions Dropdown
     * @param {Array<object>} suggestions - Array of location candidates
     * @param {Function} onSelect - Callback when candidate is clicked/chosen
     */
    renderSearchSuggestions(suggestions, onSelect) {
        const container = document.getElementById('searchSuggestions');
        if (!container) return;

        if (!suggestions || suggestions.length === 0) {
            container.innerHTML = '';
            container.classList.add('hidden');
            return;
        }

        container.innerHTML = suggestions.map((item, index) => {
            const statePart = item.state && item.state.toLowerCase() !== item.name.toLowerCase() ? item.state : '';
            const subLocation = [statePart, item.country || item.countryCode].filter(Boolean).join(', ');
            const badge = item.countryCode ? `<span class="suggestion-badge">${item.countryCode}</span>` : '';

            return `
                <div class="suggestion-item" data-index="${index}" role="option" tabindex="0">
                    <div class="suggestion-icon-wrapper">
                        <i data-lucide="map-pin" class="suggestion-icon"></i>
                    </div>
                    <div class="suggestion-info">
                        <span class="suggestion-name">${item.name}</span>
                        ${subLocation ? `<span class="suggestion-sub">${subLocation}</span>` : ''}
                    </div>
                    ${badge}
                </div>
            `;
        }).join('');

        container.classList.remove('hidden');
        this.refreshIcons();

        // Attach click listener to each suggestion item
        const items = container.querySelectorAll('.suggestion-item');
        items.forEach((elem, idx) => {
            elem.addEventListener('click', (e) => {
                e.stopPropagation();
                if (typeof onSelect === 'function') {
                    onSelect(suggestions[idx]);
                }
            });
        });
    },

    /**
     * Hide Autocomplete Suggestions Dropdown
     */
    hideSearchSuggestions() {
        const container = document.getElementById('searchSuggestions');
        if (container) {
            container.classList.add('hidden');
        }
    },

    /**
     * Render 8 Detailed Metric Cards
     */
    renderWeatherMetrics(current, unit) {
        // 1. Humidity
        document.getElementById('metricHumidity').textContent = `${current.humidity}%`;
        const humidBar = document.getElementById('humidityBar');
        if (humidBar) humidBar.style.width = `${current.humidity}%`;

        // 2. Wind
        const windUnit = unit === 'fahrenheit' ? 'mph' : 'km/h';
        const windVal = unit === 'fahrenheit' ? Math.round(current.windSpeed * 0.621371) : current.windSpeed;
        document.getElementById('metricWindSpeed').textContent = `${windVal} ${windUnit}`;
        document.getElementById('metricWindDirection').textContent = `${current.windDir} (${current.windDeg}°)`;
        const compassNeedle = document.getElementById('compassNeedle');
        if (compassNeedle) {
            compassNeedle.style.transform = `rotate(${current.windDeg}deg)`;
        }

        // 3. Pressure
        document.getElementById('metricPressure').textContent = `${current.pressure} hPa`;

        // 4. Visibility
        const visUnit = unit === 'fahrenheit' ? 'mi' : 'km';
        const visVal = unit === 'fahrenheit' ? Math.round((current.visibility * 0.621371) * 10) / 10 : current.visibility;
        document.getElementById('metricVisibility').textContent = `${visVal} ${visUnit}`;

        // 5. UV Index
        document.getElementById('metricUvIndex').textContent = current.uvIndex != null ? current.uvIndex : '--';
        const uvBadge = document.getElementById('metricUvCategory');
        if (uvBadge) {
            uvBadge.textContent = current.uvCategory || 'Moderate';
            uvBadge.className = `uv-badge uv-${(current.uvCategory || 'moderate').toLowerCase().replace(' ', '-')}`;
        }

        // 6. Sunrise & Sunset
        const formatTime = (d) => d instanceof Date ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }) : '--:--';
        document.getElementById('metricSunrise').textContent = formatTime(current.sunrise);
        document.getElementById('metricSunset').textContent = formatTime(current.sunset);
        
        // Calculate day length
        if (current.sunrise && current.sunset) {
            const diffMs = current.sunset.getTime() - current.sunrise.getTime();
            const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
            const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            const dayLengthEl = document.getElementById('metricDayLength');
            if (dayLengthEl) dayLengthEl.textContent = `Day length: ${diffHrs}h ${diffMins}m`;

            // Calculate Sun position % along arc
            const now = new Date();
            const totalDayMs = current.sunset - current.sunrise;
            const elapsedMs = now - current.sunrise;
            const progress = Math.min(100, Math.max(0, (elapsedMs / totalDayMs) * 100));
            const sunProgressEl = document.getElementById('sunProgressPoint');
            if (sunProgressEl) {
                // Arc formula: x = progress%, y = 100 - sin(progress * pi) * 100
                const radian = (progress / 100) * Math.PI;
                const topPercent = 100 - (Math.sin(radian) * 75);
                sunProgressEl.style.left = `${progress}%`;
                sunProgressEl.style.top = `${topPercent}%`;
            }
        }

        // 7. Cloudiness
        document.getElementById('metricCloudiness').textContent = `${current.clouds}%`;
        const cloudBar = document.getElementById('cloudinessBar');
        if (cloudBar) cloudBar.style.width = `${current.clouds}%`;

        // 8. Dew Point
        document.getElementById('metricDewPoint').textContent = this.formatTemp(current.dewPoint, unit);
    },

    /**
     * Render Horizontal Hourly Forecast List
     */
    renderHourlyForecast(hourlyList, unit) {
        const container = document.getElementById('hourlyForecastContainer');
        if (!container) return;

        if (!hourlyList || hourlyList.length === 0) {
            container.innerHTML = `<p class="empty-state">No hourly data available.</p>`;
            return;
        }

        container.innerHTML = hourlyList.map(item => `
            <div class="hourly-card">
                <span class="hourly-time">${item.time}</span>
                <div class="hourly-icon-wrap">
                    <i data-lucide="${item.icon}" class="hourly-icon"></i>
                </div>
                <span class="hourly-temp">${this.formatTemp(item.temp, unit)}</span>
                <div class="hourly-pop" title="Precipitation Probability">
                    <i data-lucide="droplet" class="pop-icon"></i>
                    <span>${item.pop}%</span>
                </div>
            </div>
        `).join('');
    },

    /**
     * Render 7-Day Forecast Section
     */
    renderDailyForecast(dailyList, unit) {
        const container = document.getElementById('dailyForecastContainer');
        if (!container) return;

        if (!dailyList || dailyList.length === 0) {
            container.innerHTML = `<p class="empty-state">No forecast data available.</p>`;
            return;
        }

        // Find min and max of whole week for proportional range bar
        const weekMin = Math.min(...dailyList.map(d => d.tempMin));
        const weekMax = Math.max(...dailyList.map(d => d.tempMax));
        const rangeSpan = Math.max(1, weekMax - weekMin);

        container.innerHTML = dailyList.map(item => {
            const leftPercent = Math.max(0, ((item.tempMin - weekMin) / rangeSpan) * 100);
            const widthPercent = Math.max(15, ((item.tempMax - item.tempMin) / rangeSpan) * 100);

            return `
                <div class="daily-row">
                    <div class="daily-date-col">
                        <span class="daily-day-name">${item.dayName}</span>
                        <span class="daily-date-sub">${item.dateFormatted}</span>
                    </div>

                    <div class="daily-condition-col">
                        <i data-lucide="${item.icon}" class="daily-icon"></i>
                        <span class="daily-condition-text">${item.condition}</span>
                    </div>

                    <div class="daily-pop-col" title="Rain probability">
                        <i data-lucide="cloud-rain" class="pop-icon-sub"></i>
                        <span>${item.pop}%</span>
                    </div>

                    <div class="daily-temp-col">
                        <span class="temp-min">${this.formatTemp(item.tempMin, unit)}</span>
                        <div class="temp-range-bar-bg">
                            <div class="temp-range-bar-fill" style="left: ${leftPercent}%; width: ${widthPercent}%;"></div>
                        </div>
                        <span class="temp-max">${this.formatTemp(item.tempMax, unit)}</span>
                    </div>
                </div>
            `;
        }).join('');
    },

    /**
     * Render Recent Search Chips
     */
    renderRecentSearches(onSelectCity, onRemoveCity, onClearAll) {
        const container = document.getElementById('recentSearchesContainer');
        const clearBtn = document.getElementById('clearHistoryBtn');
        if (!container) return;

        const searches = Storage.getRecentSearches();

        if (!searches || searches.length === 0) {
            container.innerHTML = `<span class="no-history-text">No recent searches yet.</span>`;
            if (clearBtn) clearBtn.classList.add('hidden');
            return;
        }

        if (clearBtn) clearBtn.classList.remove('hidden');

        container.innerHTML = searches.map(city => `
            <div class="recent-chip" data-city="${city}">
                <i data-lucide="clock" class="chip-icon"></i>
                <span class="chip-label">${city}</span>
                <button class="chip-remove" data-remove="${city}" aria-label="Remove ${city}">&times;</button>
            </div>
        `).join('');

        // Attach chip event listeners
        container.querySelectorAll('.recent-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                if (e.target.classList.contains('chip-remove')) return;
                const targetCity = chip.getAttribute('data-city');
                if (targetCity && typeof onSelectCity === 'function') {
                    onSelectCity(targetCity);
                }
            });
        });

        container.querySelectorAll('.chip-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const removeCity = btn.getAttribute('data-remove');
                if (removeCity && typeof onRemoveCity === 'function') {
                    onRemoveCity(removeCity);
                }
            });
        });

        this.refreshIcons();
    },

    /**
     * Complete Display Update for All Weather Sections
     */
    displayWeatherData(weatherData) {
        this.currentWeatherData = weatherData;
        const unit = Storage.getTempUnit();

        this.setLoadingState(false);
        this.updateAtmosphere(weatherData.current.condition, weatherData.current.isDaytime);
        this.startLocalClock(weatherData.city.timezoneOffset);
        
        this.renderMainCard(weatherData, unit);
        this.renderWeatherMetrics(weatherData.current, unit);
        this.renderHourlyForecast(weatherData.hourly, unit);
        this.renderDailyForecast(weatherData.daily, unit);
        
        // Render Chart.js Analytics
        WeatherCharts.renderCharts(weatherData, unit);

        this.refreshIcons();
    },

    /**
     * Switch temperature unit across all UI elements locally
     */
    updateUnits(unit) {
        if (!this.currentWeatherData) return;
        
        this.renderMainCard(this.currentWeatherData, unit);
        this.renderWeatherMetrics(this.currentWeatherData.current, unit);
        this.renderHourlyForecast(this.currentWeatherData.hourly, unit);
        this.renderDailyForecast(this.currentWeatherData.daily, unit);
        WeatherCharts.updateUnit(unit);
        this.refreshIcons();
    }
};
