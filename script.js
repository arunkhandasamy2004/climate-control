const weatherForm = document.getElementById('weather-form');
const searchInput = document.getElementById('location-input');
const currentLocationEl = document.getElementById('current-location');
const currentDateEl = document.getElementById('current-date');
const currentTempEl = document.getElementById('current-temp');
const currentConditionEl = document.getElementById('current-condition');
const currentIconEl = document.getElementById('current-icon');
const feelsLikeEl = document.getElementById('feels-like');
const humidityEl = document.getElementById('humidity');
const windEl = document.getElementById('wind');
const precipitationEl = document.getElementById('precipitation');
const dailyListEl = document.getElementById('daily-list');
const daySelectorEl = document.getElementById('day-selector');
const hourlyListEl = document.getElementById('hourly-list');
const unitsSelect = document.getElementById('units-select');
const statusEl = document.getElementById('status-message');

const iconMap = {
  0: 'icon-sunny.webp',
  1: 'icon-partly-cloudy.webp',
  2: 'icon-partly-cloudy.webp',
  3: 'icon-overcast.webp',
  45: 'icon-fog.webp',
  48: 'icon-fog.webp',
  51: 'icon-drizzle.webp',
  53: 'icon-drizzle.webp',
  55: 'icon-drizzle.webp',
  56: 'icon-drizzle.webp',
  57: 'icon-drizzle.webp',
  61: 'icon-rain.webp',
  63: 'icon-rain.webp',
  65: 'icon-rain.webp',
  66: 'icon-rain.webp',
  67: 'icon-rain.webp',
  71: 'icon-snow.webp',
  73: 'icon-snow.webp',
  75: 'icon-snow.webp',
  77: 'icon-snow.webp',
  80: 'icon-rain.webp',
  81: 'icon-rain.webp',
  82: 'icon-rain.webp',
  85: 'icon-snow.webp',
  86: 'icon-snow.webp',
  95: 'icon-storm.webp',
  96: 'icon-storm.webp',
  99: 'icon-storm.webp'
};

let currentWeatherData = null;
let selectedDayIndex = 0;
let unitSystem = 'metric';

function getWeatherIcon(code) {
  return iconMap[code] || 'icon-overcast.webp';
}

function formatTemperature(value) {
  if (unitSystem === 'imperial') {
    return `${Math.round(value * 9 / 5 + 32)}°F`;
  }
  return `${Math.round(value)}°C`;
}

function formatWind(value) {
  if (unitSystem === 'imperial') {
    return `${Math.round(value / 1.609)} mph`;
  }
  return `${Math.round(value)} km/h`;
}

function formatPrecipitation(value) {
  if (unitSystem === 'imperial') {
    return `${(value / 25.4).toFixed(1)} in`;
  }
  return `${value.toFixed(1)} mm`;
}

function formatDateLabel(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatShortDay(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function formatTimeLabel(dateTime) {
  const [date, time] = dateTime.split('T');
  const [hour, minute] = time.split(':');
  const dateObj = new Date(`${date}T${hour}:${minute}`);
  return dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function showStatus(message, type = 'info') {
  statusEl.textContent = message;
  statusEl.className = type;
}

function clearStatus() {
  statusEl.textContent = '';
  statusEl.className = '';
}

async function fetchLocation(query) {
  const coordinateMatch = query.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (coordinateMatch) {
    const latitude = coordinateMatch[1];
    const longitude = coordinateMatch[2];
    return fetchLocationByCoordinates(latitude, longitude);
  }

  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
  const data = await response.json();
  return data.results ? data.results[0] : null;
}

async function fetchLocationByCoordinates(latitude, longitude) {
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&count=1&language=en&format=json`);
  const data = await response.json();
  if (data.results && data.results.length > 0) {
    return data.results[0];
  }
  return { latitude, longitude, name: 'Your location', country: '' };
}

async function fetchWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: latitude.toString(),
    longitude: longitude.toString(),
    timezone: 'auto',
    current_weather: 'true',
    daily: 'temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_sum,weathercode',
    hourly: 'temperature_2m,apparent_temperature,relativehumidity_2m,windspeed_10m,precipitation,weathercode',
    forecast_days: '7'
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const response = await fetch(url);
  const data = await response.json();
  if (!data.current_weather) {
    throw new Error('Weather data unavailable');
  }
  return data;
}

function updateCurrentWeather(place, weatherData) {
  const { current_weather, hourly, daily } = weatherData;
  currentLocationEl.textContent = place;
  currentDateEl.textContent = formatDateLabel(daily.time[0]);
  currentTempEl.textContent = formatTemperature(current_weather.temperature);
  currentConditionEl.textContent = getWeatherDescription(current_weather.weathercode);
  currentIconEl.src = `./assets/images/${getWeatherIcon(current_weather.weathercode)}`;
  currentIconEl.alt = currentConditionEl.textContent;

  const currentIndex = hourly.time.indexOf(current_weather.time);
  const feelsLike = currentIndex >= 0 ? hourly.apparent_temperature[currentIndex] : current_weather.temperature;
  const humidity = currentIndex >= 0 ? hourly.relativehumidity_2m[currentIndex] : 0;
  const precip = currentIndex >= 0 ? hourly.precipitation[currentIndex] : 0;

  feelsLikeEl.textContent = formatTemperature(feelsLike);
  humidityEl.textContent = `${Math.round(humidity)}%`;
  windEl.textContent = formatWind(current_weather.windspeed);
  precipitationEl.textContent = formatPrecipitation(precip);
}

function getWeatherDescription(code) {
  if (code === 0) return 'Clear sky';
  if ([1, 2].includes(code)) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Foggy';
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rainy';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snowy';
  if ([95, 96, 99].includes(code)) return 'Stormy';
  return 'Cloudy';
}

function renderDailyForecast(weatherData) {
  const dailyItems = weatherData.daily.time.map((day, index) => {
    const icon = getWeatherIcon(weatherData.daily.weathercode[index]);
    return { day, icon, max: weatherData.daily.temperature_2m_max[index], min: weatherData.daily.temperature_2m_min[index] };
  });

  dailyListEl.innerHTML = '';
  const group = dailyItems.slice(0, 7);

  group.forEach((item, index) => {
    const element = document.createElement('div');
    element.className = `daily-item ${index === selectedDayIndex ? 'active' : ''}`;
    element.innerHTML = `
      <h3>${formatShortDay(item.day)}</h3>
      <img src="./assets/images/${item.icon}" alt="Forecast icon">
      <strong>${formatTemperature(item.max)}</strong>
      <p>${formatTemperature(item.min)}</p>
    `;
    element.addEventListener('click', () => {
      selectedDayIndex = index;
      renderDaySelector(weatherData);
      renderHourlyForecast(weatherData);
    });
    dailyListEl.append(element);
  });
}

function renderDaySelector(weatherData) {
  daySelectorEl.innerHTML = '';
  weatherData.daily.time.forEach((day, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `day-chip ${index === selectedDayIndex ? 'active' : ''}`;
    chip.textContent = formatShortDay(day);
    chip.addEventListener('click', () => {
      selectedDayIndex = index;
      renderDaySelector(weatherData);
      renderHourlyForecast(weatherData);
    });
    daySelectorEl.append(chip);
  });
}

function renderHourlyForecast(weatherData) {
  const [day] = weatherData.daily.time[selectedDayIndex].split('T');
  const hourlyIndex = weatherData.hourly.time.reduce((acc, time, idx) => {
    if (time.startsWith(day)) acc.push(idx);
    return acc;
  }, []);

  hourlyListEl.innerHTML = '';
  const selectedHourly = hourlyIndex.slice(0, 12);

  selectedHourly.forEach((hourIndex) => {
    const timeCode = weatherData.hourly.time[hourIndex];
    const icon = getWeatherIcon(weatherData.hourly.weathercode[hourIndex]);
    const item = document.createElement('div');
    item.className = 'hourly-item';
    item.innerHTML = `
      <div class="hourly-details">
        <p class="hourly-time">${formatTimeLabel(timeCode)}</p>
        <p>${getWeatherDescription(weatherData.hourly.weathercode[hourIndex])}</p>
      </div>
      <div class="hourly-meta">
        <img src="./assets/images/${icon}" alt="Hourly icon">
        <p class="hourly-temp">${formatTemperature(weatherData.hourly.temperature_2m[hourIndex])}</p>
      </div>
    `;
    hourlyListEl.append(item);
  });
}

function refreshView(weatherData, place) {
  updateCurrentWeather(place, weatherData);
  renderDailyForecast(weatherData);
  renderDaySelector(weatherData);
  renderHourlyForecast(weatherData);
}

async function loadWeatherForLocation(query) {
  try {
    selectedDayIndex = 0;
    showStatus('Searching location…');
    const location = await fetchLocation(query);
    if (!location) {
      showStatus('Location not found. Try another city.', 'error');
      return;
    }
    showStatus('Loading weather…');
    const weatherData = await fetchWeather(location.latitude, location.longitude);
    currentWeatherData = weatherData;
    const locationLabel = location.country ? `${location.name}, ${location.country}` : location.name;
    refreshView(weatherData, locationLabel);
    clearStatus();
  } catch (error) {
    showStatus('Unable to retrieve weather. Please try again.', 'error');
    console.error(error);
  }
}

weatherForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const query = searchInput.value.trim();
  if (!query) {
    showStatus('Enter a city name first.', 'error');
    return;
  }
  loadWeatherForLocation(query);
});

unitsSelect.addEventListener('change', () => {
  unitSystem = unitsSelect.value;
  if (currentWeatherData) {
    refreshView(currentWeatherData, currentLocationEl.textContent);
  }
});

async function initializeApp() {
  const defaultCity = 'New York';
  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        showStatus('Loading local weather…');
        const weatherData = await fetchWeather(latitude, longitude);
        const location = await fetchLocation(`${latitude},${longitude}`);
        currentWeatherData = weatherData;
        refreshView(weatherData, location ? `${location.name}, ${location.country}` : 'Your location');
        clearStatus();
      } catch (error) {
        loadWeatherForLocation(defaultCity);
      }
    }, () => {
      loadWeatherForLocation(defaultCity);
    });
  } else {
    loadWeatherForLocation(defaultCity);
  }
}

initializeApp();
