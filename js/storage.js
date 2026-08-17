/**
 * WeatherNow - Storage Module
 * -------------------------------------------------------------
 * Encapsulates all interactions with browser LocalStorage for
 * recent searches, user preferences (theme & units), and custom API keys.
 */

const Storage = {
    /**
     * Get list of recent searches from LocalStorage.
     * @returns {Array<string>} List of city names.
     */
    getRecentSearches() {
        try {
            const data = localStorage.getItem(CONFIG.STORAGE_KEYS.RECENT_SEARCHES);
            return data ? JSON.parse(data) : ["New Delhi", "London", "Tokyo", "New York"];
        } catch (error) {
            console.warn("Error reading recent searches from localStorage:", error);
            return [];
        }
    },

    /**
     * Add a city to recent searches (avoids duplicates, keeps list within limit).
     * @param {string} city - Name of city to add.
     * @returns {Array<string>} Updated recent searches list.
     */
    addRecentSearch(city) {
        if (!city || typeof city !== "string") return this.getRecentSearches();
        
        const cleanCity = city.trim();
        if (!cleanCity) return this.getRecentSearches();

        let searches = this.getRecentSearches();
        // Remove existing occurrence to place it at the front
        searches = searches.filter(item => item.toLowerCase() !== cleanCity.toLowerCase());
        searches.unshift(cleanCity);

        // Keep within configured limit
        if (searches.length > CONFIG.MAX_RECENT_SEARCHES) {
            searches = searches.slice(0, CONFIG.MAX_RECENT_SEARCHES);
        }

        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(searches));
        } catch (error) {
            console.warn("Error saving recent searches to localStorage:", error);
        }

        return searches;
    },

    /**
     * Remove a single city from recent searches.
     * @param {string} city
     * @returns {Array<string>}
     */
    removeRecentSearch(city) {
        let searches = this.getRecentSearches();
        searches = searches.filter(item => item.toLowerCase() !== city.toLowerCase());
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(searches));
        } catch (error) {
            console.warn("Error updating recent searches:", error);
        }
        return searches;
    },

    /**
     * Clear all recent searches from LocalStorage.
     */
    clearRecentSearches() {
        try {
            localStorage.removeItem(CONFIG.STORAGE_KEYS.RECENT_SEARCHES);
        } catch (error) {
            console.warn("Error clearing recent searches:", error);
        }
    },

    /**
     * Get saved temperature unit ('celsius' or 'fahrenheit').
     * @returns {string} 'celsius' or 'fahrenheit'
     */
    getTempUnit() {
        try {
            const unit = localStorage.getItem(CONFIG.STORAGE_KEYS.TEMP_UNIT);
            return (unit === "fahrenheit") ? "fahrenheit" : "celsius";
        } catch (error) {
            return "celsius";
        }
    },

    /**
     * Save temperature unit preference.
     * @param {string} unit - 'celsius' or 'fahrenheit'
     */
    setTempUnit(unit) {
        try {
            const validUnit = (unit === "fahrenheit") ? "fahrenheit" : "celsius";
            localStorage.setItem(CONFIG.STORAGE_KEYS.TEMP_UNIT, validUnit);
        } catch (error) {
            console.warn("Error saving temperature unit:", error);
        }
    },

    /**
     * Get saved theme preference ('dark' or 'light').
     * Defaults to dark mode for modern visual appeal.
     * @returns {string} 'dark' or 'light'
     */
    getTheme() {
        try {
            const theme = localStorage.getItem(CONFIG.STORAGE_KEYS.THEME);
            if (theme === "light" || theme === "dark") {
                return theme;
            }
            // Check system preference
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
                return "light";
            }
            return "dark";
        } catch (error) {
            return "dark";
        }
    },

    /**
     * Save theme preference to LocalStorage.
     * @param {string} theme - 'dark' or 'light'
     */
    setTheme(theme) {
        try {
            const validTheme = (theme === "light") ? "light" : "dark";
            localStorage.setItem(CONFIG.STORAGE_KEYS.THEME, validTheme);
        } catch (error) {
            console.warn("Error saving theme:", error);
        }
    },

    /**
     * Get active API key (checks LocalStorage custom key first, then fallback to CONFIG.API_KEY).
     * @returns {string} Active API Key
     */
    getActiveApiKey() {
        try {
            const customKey = localStorage.getItem(CONFIG.STORAGE_KEYS.CUSTOM_API_KEY);
            if (customKey && customKey.trim().length > 0) {
                return customKey.trim();
            }
        } catch (e) {
            // ignore
        }
        return (CONFIG.API_KEY && CONFIG.API_KEY !== "YOUR_API_KEY") ? CONFIG.API_KEY : "";
    },

    /**
     * Save custom API key in LocalStorage.
     * @param {string} key
     */
    setCustomApiKey(key) {
        try {
            if (!key || key.trim() === "") {
                localStorage.removeItem(CONFIG.STORAGE_KEYS.CUSTOM_API_KEY);
            } else {
                localStorage.setItem(CONFIG.STORAGE_KEYS.CUSTOM_API_KEY, key.trim());
            }
        } catch (error) {
            console.warn("Error saving custom API key:", error);
        }
    }
};
