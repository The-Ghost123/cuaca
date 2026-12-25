export interface WeatherCurrent {
  temperature: number;
  apparent_temperature?: number;
  humidity: number;
  wind_speed: number;
  precipitation_probability: number;
  weather_code: number;
  condition: string;
  icon: string;
}

export interface ForecastDay {
  date: string;
  temp_max: number | null;
  temp_min: number | null;
  condition: string;
  icon: string;
  precipitation_probability: number;
}

export interface WeatherResponse {
  location_key: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  current: WeatherCurrent;
  forecast: ForecastDay[];
  updated_at: string;
  is_stale?: boolean;
  fallback_reason?: string;
  circuit_state?: string;
  event_published?: boolean;
}

export interface LocationSearchResult {
  location_key: string;
  name: string;
  admin1?: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface FavoriteLocation {
  id: number;
  location_key: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}

export interface SubscriptionItem {
  id: number;
  location_key: string;
  location_name: string;
  country: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
}

export interface NotificationItem {
  id: number;
  location_key: string;
  location_name: string;
  title: string;
  message: string;
  temperature: number | null;
  humidity: number | null;
  condition: string | null;
  is_read: boolean;
  weather_updated_at: string;
  created_at: string;
}
