/**
 * WeatherNow - Main Application Controller
 * -------------------------------------------------------------
 * Initializes the application, registers DOM event listeners,
 * coordinates data fetching, handles user inputs, geolocation,
 * theme & unit switches, and the API configuration modal.
 */

document.addEventListener('DOMContentLoaded', () => {
    // =========================================================
    // DOM Element Selectors
    // =========================================================
    const searchForm = document.getElementById('searchForm');
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const geoBtn = document.getElementById('geoBtn');
    const unitToggleBtn = document.getElementById('unitToggleBtn');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    const chartTabTemp = document.getElementById('chartTabTemp');
    const chartTabPrecip = document.getElementById('chartTabPrecip');
    const tempChartWrapper = document.getElementById('tempChartWrapper');
    const precipChartWrapper = document.getElementById('precipChartWrapper');
    
    // API Modal Selectors
    const apiModal = document.getElementById('apiModal');
    const openApiModalBtn = document.getElementById('openApiModalBtn');
    const closeApiModalBtn = document.getElementById('closeApiModalBtn');
    const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const apiStatusMessage = document.getElementById('apiStatusMessage');

    // =========================================================
    // Application State
    // =========================================================
    let currentCity = CONFIG.DEFAULT_CITY;

    // =========================================================
    // Core Workflow: Fetch & Display Weather
    // =========================================================
    async function loadWeatherData(cityQuery, directCandidate = null) {
        if (!cityQuery || !cityQuery.trim()) return;

        const cleanQuery = cityQuery.trim();
        UI.hideSearchSuggestions();
        UI.setLoadingState(true);

        try {
            let data;
            if (directCandidate && directCandidate.lat != null && directCandidate.lon != null) {
                data = await WeatherAPI.getWeatherByCoordinates(
                    directCandidate.lat,
                    directCandidate.lon,
                    directCandidate.name,
                    directCandidate.countryCode || directCandidate.country,
                    directCandidate.state,
                    directCandidate.displayName
                );
            } else {
                data = await WeatherAPI.getCurrentWeather(cleanQuery);
            }

            currentCity = data.city.name;
            
            // Save to recent searches
            Storage.addRecentSearch(data.city.name);
            updateRecentSearchesUI();

            // Render complete weather dashboard
            UI.displayWeatherData(data);
        } catch (error) {
            UI.setLoadingState(false);
            console.error("Fetch weather error:", error);
            UI.showToast(error.message || "Failed to load weather data. Please try again.", "error");
        }
    }

    /**
     * Fetch weather using GPS coordinates
     */
    async function loadWeatherByLocation() {
        if (!navigator.geolocation) {
            UI.showToast("Geolocation is not supported by your browser.", "warning");
            return;
        }

        UI.hideSearchSuggestions();
        UI.setLoadingState(true);
        UI.showToast("Detecting your location...", "info");

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                try {
                    const data = await WeatherAPI.getWeatherByCoordinates(latitude, longitude);
                    currentCity = data.city.name;
                    
                    Storage.addRecentSearch(data.city.name);
                    updateRecentSearchesUI();

                    UI.displayWeatherData(data);
                    UI.showToast(`Location detected: ${data.city.name}`, "success");
                } catch (err) {
                    UI.setLoadingState(false);
                    console.error("Location weather error:", err);
                    UI.showToast(err.message || "Could not retrieve weather for your coordinates.", "error");
                }
            },
            (error) => {
                UI.setLoadingState(false);
                let message = "Unable to retrieve your location.";
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message = "Location access was denied. Please search for your city manually.";
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message = "Location information is currently unavailable.";
                        break;
                    case error.TIMEOUT:
                        message = "Location request timed out. Please try again.";
                        break;
                }
                UI.showToast(message, "warning");
            },
            { timeout: 10000, enableHighAccuracy: true }
        );
    }

    /**
     * Synchronize Recent Searches UI
     */
    function updateRecentSearchesUI() {
        UI.renderRecentSearches(
            // On click city chip
            (selectedCity) => {
                searchInput.value = selectedCity;
                loadWeatherData(selectedCity);
            },
            // On remove single city chip
            (cityToRemove) => {
                Storage.removeRecentSearch(cityToRemove);
                updateRecentSearchesUI();
            },
            // On clear all
            () => {
                Storage.clearRecentSearches();
                updateRecentSearchesUI();
            }
        );
    }

    // =========================================================
    // Theme Management (Dark / Light Mode)
    // =========================================================
    function applyTheme(theme) {
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
            themeToggleBtn.setAttribute('title', 'Switch to Dark Mode');
            themeToggleBtn.setAttribute('aria-label', 'Switch to Dark Mode');
            themeToggleBtn.innerHTML = `<i data-lucide="moon"></i>`;
        } else {
            document.documentElement.removeAttribute('data-theme');
            themeToggleBtn.setAttribute('title', 'Switch to Light Mode');
            themeToggleBtn.setAttribute('aria-label', 'Switch to Light Mode');
            themeToggleBtn.innerHTML = `<i data-lucide="sun"></i>`;
        }
        Storage.setTheme(theme);
        WeatherCharts.updateTheme();
        UI.refreshIcons();
    }

    function toggleTheme() {
        const currentTheme = Storage.getTheme();
        const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
        applyTheme(nextTheme);
    }

    // =========================================================
    // Temperature Unit Management (°C / °F)
    // =========================================================
    function applyUnit(unit) {
        Storage.setTempUnit(unit);
        if (unitToggleBtn) {
            const celsiusSpan = unitToggleBtn.querySelector('.unit-c');
            const fahrSpan = unitToggleBtn.querySelector('.unit-f');
            if (celsiusSpan && fahrSpan) {
                if (unit === 'fahrenheit') {
                    celsiusSpan.classList.remove('active');
                    fahrSpan.classList.add('active');
                } else {
                    fahrSpan.classList.remove('active');
                    celsiusSpan.classList.add('active');
                }
            }
        }
        UI.updateUnits(unit);
    }

    function toggleUnit() {
        const currentUnit = Storage.getTempUnit();
        const nextUnit = currentUnit === 'fahrenheit' ? 'celsius' : 'fahrenheit';
        applyUnit(nextUnit);
    }

    // =========================================================
    // Chart Tabs Switching
    // =========================================================
    function switchChartTab(tab) {
        if (tab === 'temperature') {
            chartTabTemp.classList.add('active');
            chartTabPrecip.classList.remove('active');
            tempChartWrapper.classList.remove('hidden');
            precipChartWrapper.classList.add('hidden');
        } else {
            chartTabPrecip.classList.add('active');
            chartTabTemp.classList.remove('active');
            precipChartWrapper.classList.remove('hidden');
            tempChartWrapper.classList.add('hidden');
        }
    }

    // =========================================================
    // API Configuration Modal Logic
    // =========================================================
    function openApiModal() {
        if (!apiModal) return;
        const currentKey = Storage.getActiveApiKey();
        if (apiKeyInput) apiKeyInput.value = currentKey;
        apiModal.classList.remove('hidden');
        apiModal.setAttribute('aria-hidden', 'false');
    }

    function closeApiModal() {
        if (!apiModal) return;
        apiModal.classList.add('hidden');
        apiModal.setAttribute('aria-hidden', 'true');
    }

    function handleSaveApiKey() {
        const newKey = apiKeyInput.value.trim();
        Storage.setCustomApiKey(newKey);
        closeApiModal();
        UI.showToast(newKey ? "OpenWeatherMap API Key saved!" : "API Key cleared. Using live meteorological fallback.", "success");
        // Reload current weather with new key
        if (currentCity) loadWeatherData(currentCity);
    }

    // =========================================================
    // Live Search Autocomplete Logic
    // =========================================================
    let searchDebounceTimer = null;
    let activeSuggestionIndex = -1;
    let currentSuggestions = [];

    function handleSearchInput(e) {
        const query = e.target.value.trim();
        clearTimeout(searchDebounceTimer);
        activeSuggestionIndex = -1;

        if (query.length < 2) {
            currentSuggestions = [];
            UI.hideSearchSuggestions();
            return;
        }

        searchDebounceTimer = setTimeout(async () => {
            try {
                const results = await WeatherAPI.searchLocations(query, 6);
                currentSuggestions = results;
                if (results && results.length > 0 && searchInput.value.trim() === query) {
                    UI.renderSearchSuggestions(results, (selected) => {
                        searchInput.value = selected.displayName || selected.name;
                        UI.hideSearchSuggestions();
                        loadWeatherData(selected.name, selected);
                    });
                } else {
                    UI.hideSearchSuggestions();
                }
            } catch (err) {
                console.warn("Autocomplete fetch error:", err);
            }
        }, 220);
    }

    function handleSearchKeydown(e) {
        const suggestionsContainer = document.getElementById('searchSuggestions');
        if (!suggestionsContainer || suggestionsContainer.classList.contains('hidden') || currentSuggestions.length === 0) {
            return;
        }

        const items = suggestionsContainer.querySelectorAll('.suggestion-item');
        if (items.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            activeSuggestionIndex = (activeSuggestionIndex + 1) % items.length;
            updateHighlightedSuggestion(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            activeSuggestionIndex = (activeSuggestionIndex - 1 + items.length) % items.length;
            updateHighlightedSuggestion(items);
        } else if (e.key === 'Enter') {
            if (activeSuggestionIndex >= 0 && activeSuggestionIndex < currentSuggestions.length) {
                e.preventDefault();
                const selected = currentSuggestions[activeSuggestionIndex];
                searchInput.value = selected.displayName || selected.name;
                UI.hideSearchSuggestions();
                loadWeatherData(selected.name, selected);
            }
        } else if (e.key === 'Escape') {
            UI.hideSearchSuggestions();
        }
    }

    function updateHighlightedSuggestion(items) {
        items.forEach((item, idx) => {
            if (idx === activeSuggestionIndex) {
                item.classList.add('selected');
                item.scrollIntoView({ block: 'nearest' });
            } else {
                item.classList.remove('selected');
            }
        });
    }

    // =========================================================
    // Event Listeners Registration
    // =========================================================
    if (searchInput) {
        searchInput.addEventListener('input', handleSearchInput);
        searchInput.addEventListener('keydown', handleSearchKeydown);
    }

    // Close suggestions on click outside
    document.addEventListener('click', (e) => {
        const searchWrapper = document.querySelector('.search-wrapper');
        if (searchWrapper && !searchWrapper.contains(e.target)) {
            UI.hideSearchSuggestions();
        }
    });

    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            UI.hideSearchSuggestions();
            const query = searchInput.value.trim();
            if (query) {
                loadWeatherData(query);
            } else {
                UI.showToast("Please enter a city name to search.", "info");
            }
        });
    }

    if (geoBtn) {
        geoBtn.addEventListener('click', () => {
            loadWeatherByLocation();
        });
    }

    if (unitToggleBtn) {
        unitToggleBtn.addEventListener('click', () => {
            toggleUnit();
        });
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            toggleTheme();
        });
    }

    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            Storage.clearRecentSearches();
            updateRecentSearchesUI();
            UI.showToast("Search history cleared.", "info");
        });
    }

    if (chartTabTemp) {
        chartTabTemp.addEventListener('click', () => switchChartTab('temperature'));
    }

    if (chartTabPrecip) {
        chartTabPrecip.addEventListener('click', () => switchChartTab('precipitation'));
    }

    // API Key Modal Events
    if (openApiModalBtn) openApiModalBtn.addEventListener('click', openApiModal);
    if (closeApiModalBtn) closeApiModalBtn.addEventListener('click', closeApiModal);
    if (saveApiKeyBtn) saveApiKeyBtn.addEventListener('click', handleSaveApiKey);
    if (apiModal) {
        apiModal.addEventListener('click', (e) => {
            if (e.target === apiModal) closeApiModal();
        });
    }

    // Auto-refresh periodically (e.g. 30 mins) if visible
    setInterval(() => {
        if (!document.hidden && currentCity) {
            console.log("Auto-refreshing weather data for:", currentCity);
            loadWeatherData(currentCity);
        }
    }, CONFIG.AUTO_REFRESH_INTERVAL);

    // =========================================================
    // Application Initialization
    // =========================================================
    function init() {
        // 1. Initialize Theme
        const savedTheme = Storage.getTheme();
        applyTheme(savedTheme);

        // 2. Initialize Units
        const savedUnit = Storage.getTempUnit();
        applyUnit(savedUnit);

        // 3. Render Recent Searches
        updateRecentSearchesUI();

        // 4. Load Default City (New Delhi, India)
        loadWeatherData(CONFIG.DEFAULT_CITY);

        // 5. Initial Icon Hydration
        UI.refreshIcons();
    }

    init();
});
