
// Types
export interface Location {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface RouteData {
  duration: number; // seconds
  distance: number; // meters
  coordinates: [number, number][]; // [lon, lat]
}

export interface WeatherData {
  time: string;
  temperature: number;
  precipitation_probability: number;
  weather_code: number;
}

// API Functions

// 1. Geocoding (Nominatim)
export async function searchLocation(query: string): Promise<Location[]> {
  if (!query) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&limit=5`,
      {
        headers: {
          "User-Agent": "RoadTripWeatherApp/1.0", // Nominatim requires a User-Agent
        },
      }
    );
    if (!res.ok) throw new Error("Failed to fetch location");
    return await res.json();
  } catch (error) {
    console.error("Geocoding error:", error);
    return [];
  }
}

// 2. Routing (OSRM)
export async function getRoute(
  start: Location,
  end: Location
): Promise<RouteData | null> {
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${start.lon},${start.lat};${end.lon},${end.lat}?overview=full&geometries=geojson`
    );
    if (!res.ok) throw new Error("Failed to fetch route");
    const data = await res.json();

    if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
      return null;
    }

    const route = data.routes[0];
    return {
      duration: route.duration,
      distance: route.distance,
      coordinates: route.geometry.coordinates,
    };
  } catch (error) {
    console.error("Routing error:", error);
    return null;
  }
}

// 3. Weather (Open-Meteo)
export async function getWeather(
  lat: number,
  lon: number,
  timeISO: string
): Promise<WeatherData | null> {
  try {
    // Open-Meteo takes hourly data. We need to find the closest hour.
    // We'll fetch the forecast for the day of the trip.
    const date = new Date(timeISO);
    const dateStr = date.toISOString().split("T")[0]; // YYYY-MM-DD
    
    // We fetch a bit of buffer around the date if needed, but for now just that day.
    // Open-Meteo automatically handles timezone or we can ask for specific timezone. 
    // Using auto timezone is safest for road trips.
    
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,weathercode&start_date=${dateStr}&end_date=${dateStr}&timezone=auto`
    );
    
    if (!res.ok) throw new Error("Failed to fetch weather");
    const data = await res.json();

    // Find the index of the hour closest to our target time
    const targetTime = new Date(timeISO).getTime();
    const times = data.hourly.time.map((t: string) => new Date(t).getTime());
    
    // Find closest time index
    let closestIndex = 0;
    let minDiff = Infinity;
    
    for (let i = 0; i < times.length; i++) {
      const diff = Math.abs(times[i] - targetTime);
      if (diff < minDiff) {
        minDiff = diff;
        closestIndex = i;
      }
    }

    return {
      time: data.hourly.time[closestIndex],
      temperature: data.hourly.temperature_2m[closestIndex],
      precipitation_probability: data.hourly.precipitation_probability[closestIndex],
      weather_code: data.hourly.weathercode[closestIndex],
    };

  } catch (error) {
    console.error("Weather error:", error);
    return null;
  }
}

// Helper: Decode weather code to string/icon name
export function getWeatherDescription(code: number): string {
  // WMO Weather interpretation codes (WW)
  if (code === 0) return "Clear sky";
  if (code === 1 || code === 2 || code === 3) return "Partly cloudy";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 55) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code >= 95 && code <= 99) return "Thunderstorm";
  return "Unknown";
}

