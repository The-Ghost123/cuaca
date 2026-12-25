import type {
  FavoriteLocation,
  LocationSearchResult,
  NotificationItem,
  SubscriptionItem,
  User,
  WeatherResponse,
} from '../types/weather';

const API_BASE = '/api';

function getToken(): string | null {
  return localStorage.getItem('ww_token');
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem('ww_token', token);
  } else {
    localStorage.removeItem('ww_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getCurrentWeather: (params?: {
    city?: string;
    name?: string;
    country?: string;
    lat?: number;
    lon?: number;
    location_key?: string;
  }) => {
    const search = new URLSearchParams();
    if (params?.city) search.set('city', params.city);
    if (params?.name) search.set('name', params.name);
    if (params?.country) search.set('country', params.country);
    if (params?.lat !== undefined) search.set('lat', String(params.lat));
    if (params?.lon !== undefined) search.set('lon', String(params.lon));
    if (params?.location_key) search.set('location_key', params.location_key);
    const qs = search.toString();
    return request<WeatherResponse>(`/weather/current${qs ? `?${qs}` : ''}`);
  },

  searchLocations: (q: string) =>
    request<{ query: string; results: LocationSearchResult[]; is_stale: boolean }>(
      `/weather/search?q=${encodeURIComponent(q)}`
    ),

  refreshWeather: (payload: {
    location_key: string;
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) =>
    request<WeatherResponse>('/weather/refresh', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: User }>('/auth/me'),

  getFavorites: () => request<{ favorites: FavoriteLocation[] }>('/favorites'),

  addFavorite: (loc: {
    location_key: string;
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) =>
    request<{ favorite: FavoriteLocation }>('/favorites', {
      method: 'POST',
      body: JSON.stringify(loc),
    }),

  removeFavorite: (locationKey: string) =>
    request<{ deleted: boolean }>(`/favorites/${encodeURIComponent(locationKey)}`, {
      method: 'DELETE',
    }),

  getSubscriptions: () => request<{ subscriptions: SubscriptionItem[] }>('/subscriptions'),

  subscribe: (loc: {
    location_key: string;
    location_name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) =>
    request<{ subscription: SubscriptionItem }>('/subscriptions', {
      method: 'POST',
      body: JSON.stringify(loc),
    }),

  toggleSubscription: (locationKey: string, isActive: boolean) =>
    request<{ subscription: SubscriptionItem }>(
      `/subscriptions/${encodeURIComponent(locationKey)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      }
    ),

  unsubscribe: (locationKey: string) =>
    request<{ deleted: boolean }>(`/subscriptions/${encodeURIComponent(locationKey)}`, {
      method: 'DELETE',
    }),

  getNotifications: () =>
    request<{ notifications: NotificationItem[]; unread_count: number }>('/notifications'),

  markNotificationRead: (id: number) =>
    request<{ notification: { id: number; is_read: boolean } }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    request<{ updated: boolean }>('/notifications/read-all', {
      method: 'PATCH',
    }),
};
