// Trends noted (Dec 2026): ambient environment-synced dark UI, calm technology hierarchy,
// glassmorphic bento cards, JetBrains Mono metrics, Plus Jakarta Sans display/body.
import { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CloudSun,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { api, setToken } from './api/client';
import { AuthModal } from './components/AuthModal';
import { ForecastStrip } from './components/ForecastStrip';
import { NotificationDrawer } from './components/NotificationDrawer';
import { SearchBar } from './components/SearchBar';
import { WeatherHero } from './components/WeatherHero';
import type {
  FavoriteLocation,
  LocationSearchResult,
  NotificationItem,
  SubscriptionItem,
  User,
  WeatherResponse,
} from './types/weather';

export function App() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUserData = useCallback(async () => {
    try {
      const [favRes, subRes, notifRes] = await Promise.all([
        api.getFavorites(),
        api.getSubscriptions(),
        api.getNotifications(),
      ]);
      setFavorites(favRes.favorites);
      setSubscriptions(subRes.subscriptions);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unread_count);
    } catch {
      // Ignore if session expired
    }
  }, []);

  const fetchInitialWeather = useCallback(async () => {
    setLoadingWeather(true);
    setErrorMsg(null);
    try {
      const data = await api.getCurrentWeather();
      setWeather(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data cuaca');
    } finally {
      setLoadingWeather(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialWeather();
    const token = localStorage.getItem('ww_token');
    if (token) {
      api
        .me()
        .then((res) => {
          setUser(res.user);
          loadUserData();
        })
        .catch(() => {
          setToken(null);
        });
    }
  }, [fetchInitialWeather, loadUserData]);

  const handleSelectLocation = async (loc: {
    location_key: string;
    name: string;
    country: string;
    latitude: number;
    longitude: number;
  }) => {
    setLoadingWeather(true);
    setErrorMsg(null);
    try {
      const data = await api.getCurrentWeather({
        location_key: loc.location_key,
        name: loc.name,
        country: loc.country,
        lat: loc.latitude,
        lon: loc.longitude,
      });
      setWeather(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengambil cuaca lokasi');
    } finally {
      setLoadingWeather(false);
    }
  };

  const handleManualRefresh = async () => {
    if (!weather) return;
    setRefreshing(true);
    setErrorMsg(null);
    try {
      const updated = await api.refreshWeather({
        location_key: weather.location_key,
        name: weather.name,
        country: weather.country,
        latitude: weather.latitude,
        longitude: weather.longitude,
      });
      setWeather(updated);
      if (user) {
        // Give RabbitMQ consumer a brief moment to persist the notification
        setTimeout(() => {
          api.getNotifications().then((res) => {
            setNotifications(res.notifications);
            setUnreadCount(res.unread_count);
          });
        }, 500);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui cuaca');
    } finally {
      setRefreshing(false);
    }
  };

  const isFavorite = Boolean(
    weather && favorites.some((f) => f.location_key === weather.location_key)
  );
  const activeSub = weather
    ? subscriptions.find((s) => s.location_key === weather.location_key && s.is_active)
    : undefined;
  const isSubscribed = Boolean(activeSub);

  const handleToggleFavorite = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!weather) return;
    if (isFavorite) {
      await api.removeFavorite(weather.location_key);
      setFavorites((prev) => prev.filter((f) => f.location_key !== weather.location_key));
    } else {
      const res = await api.addFavorite({
        location_key: weather.location_key,
        name: weather.name,
        country: weather.country,
        latitude: weather.latitude,
        longitude: weather.longitude,
      });
      setFavorites((prev) => [res.favorite, ...prev]);
    }
  };

  const handleToggleSubscription = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!weather) return;
    if (isSubscribed) {
      await api.unsubscribe(weather.location_key);
      setSubscriptions((prev) => prev.filter((s) => s.location_key !== weather.location_key));
    } else {
      const res = await api.subscribe({
        location_key: weather.location_key,
        location_name: weather.name,
        country: weather.country,
        latitude: weather.latitude,
        longitude: weather.longitude,
      });
      setSubscriptions((prev) => [
        res.subscription,
        ...prev.filter((s) => s.location_key !== weather.location_key),
      ]);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setFavorites([]);
    setSubscriptions([]);
    setNotifications([]);
    setUnreadCount(0);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(14,165,233,0.14),_transparent_60%)]">
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/30">
              <CloudSun className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">WeatherWatch</span>
              <p className="hidden text-[11px] text-slate-400 sm:block">
                Monitoring Cuaca & Langganan Notifikasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    loadUserData();
                    setNotifOpen(true);
                  }}
                  aria-label="Buka notifikasi"
                  className="relative rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-slate-200 transition hover:border-slate-700 hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-500 px-1 font-mono text-[10px] font-bold text-slate-950">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 sm:flex">
                  <UserIcon className="h-3.5 w-3.5 text-sky-400" />
                  <span>{user.name}</span>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Keluar"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <SearchBar onSelectLocation={(loc: LocationSearchResult) => handleSelectLocation(loc)} />

        {errorMsg && (
          <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {errorMsg}
          </div>
        )}

        {loadingWeather ? (
          <div className="flex h-64 items-center justify-center rounded-3xl border border-slate-800/80 bg-slate-900/50">
            <Loader2 className="h-8 w-8 animate-spin text-sky-400" />
          </div>
        ) : (
          weather && (
            <>
              <WeatherHero
                weather={weather}
                refreshing={refreshing}
                isFavorite={isFavorite}
                isSubscribed={isSubscribed}
                onRefresh={handleManualRefresh}
                onToggleFavorite={handleToggleFavorite}
                onToggleSubscription={handleToggleSubscription}
              />
              <ForecastStrip forecast={weather.forecast} />
            </>
          )
        )}

        {user && (
          <section className="grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Lokasi Favorit
                </h2>
              </div>
              <div className="mt-4 space-y-2.5">
                {favorites.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada lokasi favorit. Klik tombol &ldquo;Simpan Favorit&rdquo; di atas.
                  </p>
                ) : (
                  favorites.map((fav) => (
                    <div
                      key={fav.location_key}
                      className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectLocation(fav)}
                        className="flex items-center gap-2.5 text-left text-sm font-medium text-slate-100 hover:text-sky-300"
                      >
                        <MapPin className="h-4 w-4 text-sky-400" />
                        <span>
                          {fav.name}
                          {fav.country ? `, ${fav.country}` : ''}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          api
                            .removeFavorite(fav.location_key)
                            .then(() =>
                              setFavorites((prev) =>
                                prev.filter((f) => f.location_key !== fav.location_key)
                              )
                            )
                        }
                        aria-label={`Hapus ${fav.name} dari favorit`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  Langganan Notifikasi
                </h2>
              </div>
              <div className="mt-4 space-y-2.5">
                {subscriptions.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Belum ada langganan notifikasi. Klik &ldquo;Subscribe Notifikasi&rdquo; pada
                    lokasi yang ingin dipantau.
                  </p>
                ) : (
                  subscriptions.map((sub) => (
                    <div
                      key={sub.location_key}
                      className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectLocation({
                            location_key: sub.location_key,
                            name: sub.location_name,
                            country: sub.country,
                            latitude: sub.latitude,
                            longitude: sub.longitude,
                          })
                        }
                        className="text-left text-sm font-medium text-slate-100 hover:text-sky-300"
                      >
                        {sub.location_name}
                        {sub.country ? `, ${sub.country}` : ''}
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            api.toggleSubscription(sub.location_key, !sub.is_active).then((res) =>
                              setSubscriptions((prev) =>
                                prev.map((item) =>
                                  item.location_key === sub.location_key ? res.subscription : item
                                )
                              )
                            )
                          }
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                            sub.is_active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {sub.is_active ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            api
                              .unsubscribe(sub.location_key)
                              .then(() =>
                                setSubscriptions((prev) =>
                                  prev.filter((s) => s.location_key !== sub.location_key)
                                )
                              )
                          }
                          aria-label={`Hapus langganan ${sub.location_name}`}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(loggedUser) => {
          setUser(loggedUser);
          loadUserData();
        }}
      />

      <NotificationDrawer
        open={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
        onMarkRead={(id) =>
          api.markNotificationRead(id).then(() => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
            );
            setUnreadCount((c) => Math.max(0, c - 1));
          })
        }
        onMarkAllRead={() =>
          api.markAllNotificationsRead().then(() => {
            setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
            setUnreadCount(0);
          })
        }
      />
    </div>
  );
}

export default App;
