/**
 * WeatherNow - Chart.js Visualization Service
 * -------------------------------------------------------------
 * Manages responsive, theme-aware interactive charts for:
 * 1. 24-Hour Temperature Variation
 * 2. Rain / Precipitation Probability
 */

const WeatherCharts = {
    tempChartInstance: null,
    precipChartInstance: null,
    currentData: null,
    activeTab: 'temperature', // 'temperature' | 'precipitation'

    /**
     * Convert Celsius to Fahrenheit
     */
    cToF(celsius) {
        return Math.round((celsius * 9/5) + 32);
    },

    /**
     * Get theme-aware styling colors
     */
    getChartColors(isDark) {
        return {
            textColor: isDark ? 'rgba(255, 255, 255, 0.75)' : 'rgba(30, 41, 59, 0.8)',
            gridColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
            tooltipBg: isDark ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.95)',
            tooltipText: isDark ? '#ffffff' : '#0f172a',
            tooltipBorder: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)',
            tempLine: '#38bdf8',
            tempPoint: '#0284c7',
            precipBar: '#6366f1',
            precipBarHover: '#4f46e5'
        };
    },

    /**
     * Initialize or update charts with weather data
     * @param {Object} weatherData - Normalized weather payload
     * @param {string} unit - 'celsius' or 'fahrenheit'
     */
    renderCharts(weatherData, unit = 'celsius') {
        if (!weatherData || !weatherData.hourly || weatherData.hourly.length === 0) return;
        this.currentData = weatherData;

        const isDark = Storage.getTheme() === 'dark';
        const colors = this.getChartColors(isDark);

        const labels = weatherData.hourly.map(item => item.time);
        const rawTemps = weatherData.hourly.map(item => item.temp);
        const displayTemps = unit === 'fahrenheit' ? rawTemps.map(t => this.cToF(t)) : rawTemps;
        const pops = weatherData.hourly.map(item => item.pop);
        const unitSymbol = unit === 'fahrenheit' ? '°F' : '°C';

        this.renderTemperatureChart(labels, displayTemps, unitSymbol, colors);
        this.renderPrecipitationChart(labels, pops, colors);
    },

    /**
     * Render the 24h Temperature variation line chart
     */
    renderTemperatureChart(labels, temperatures, unitSymbol, colors) {
        const canvas = document.getElementById('temperatureChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (this.tempChartInstance) {
            this.tempChartInstance.destroy();
        }

        // Create elegant gradient background
        const gradient = ctx.createLinearGradient(0, 0, 0, 220);
        gradient.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        gradient.addColorStop(0.7, 'rgba(56, 189, 248, 0.08)');
        gradient.addColorStop(1, 'rgba(56, 189, 248, 0.0)');

        const minTemp = Math.min(...temperatures);
        const maxTemp = Math.max(...temperatures);
        const padding = Math.max(2, Math.round((maxTemp - minTemp) * 0.2));

        this.tempChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: `Temperature (${unitSymbol})`,
                    data: temperatures,
                    borderColor: colors.tempLine,
                    backgroundColor: gradient,
                    borderWidth: 3,
                    fill: true,
                    tension: 0.42,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: colors.tempPoint,
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 7,
                    pointHoverBackgroundColor: colors.tempLine,
                    pointHoverBorderColor: '#ffffff',
                    pointHoverBorderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: colors.tooltipBg,
                        titleColor: colors.tooltipText,
                        bodyColor: colors.tooltipText,
                        borderColor: colors.tooltipBorder,
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                return `Temperature: ${context.parsed.y}${unitSymbol}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: colors.gridColor,
                            drawBorder: false
                        },
                        ticks: {
                            color: colors.textColor,
                            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
                        }
                    },
                    y: {
                        min: minTemp - padding,
                        max: maxTemp + padding,
                        grid: {
                            color: colors.gridColor,
                            drawBorder: false
                        },
                        ticks: {
                            color: colors.textColor,
                            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 },
                            callback: function(value) {
                                return `${value}${unitSymbol}`;
                            }
                        }
                    }
                }
            }
        });
    },

    /**
     * Render the Precipitation probability chart
     */
    renderPrecipitationChart(labels, pops, colors) {
        const canvas = document.getElementById('precipitationChart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (this.precipChartInstance) {
            this.precipChartInstance.destroy();
        }

        const barGradient = ctx.createLinearGradient(0, 0, 0, 200);
        barGradient.addColorStop(0, 'rgba(99, 102, 241, 0.85)');
        barGradient.addColorStop(1, 'rgba(168, 85, 247, 0.4)');

        this.precipChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Precipitation Chance (%)',
                    data: pops,
                    backgroundColor: barGradient,
                    borderColor: 'rgba(99, 102, 241, 1)',
                    borderWidth: 1,
                    borderRadius: 8,
                    borderSkipped: false,
                    hoverBackgroundColor: 'rgba(99, 102, 241, 1)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: colors.tooltipBg,
                        titleColor: colors.tooltipText,
                        bodyColor: colors.tooltipText,
                        borderColor: colors.tooltipBorder,
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 10,
                        displayColors: false,
                        callbacks: {
                            label: function(context) {
                                return `Rain Chance: ${context.parsed.y}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: colors.textColor,
                            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
                        }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        grid: {
                            color: colors.gridColor,
                            drawBorder: false
                        },
                        ticks: {
                            stepSize: 20,
                            color: colors.textColor,
                            font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 },
                            callback: function(value) {
                                return `${value}%`;
                            }
                        }
                    }
                }
            }
        });
    },

    /**
     * Update unit locally without refetching
     */
    updateUnit(unit) {
        if (this.currentData) {
            this.renderCharts(this.currentData, unit);
        }
    },

    /**
     * Update theme for active charts
     */
    updateTheme() {
        if (this.currentData) {
            const unit = Storage.getTempUnit();
            this.renderCharts(this.currentData, unit);
        }
    }
};
