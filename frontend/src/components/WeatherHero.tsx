import {
  AlertTriangle,
  Bell,
  BellRing,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Heart,
  RefreshCw,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import type { WeatherResponse } from '../types/weather';

interface WeatherHeroProps {
  weather: WeatherResponse;
  refreshing: boolean;
  isFavorite: boolean;
  isSubscribed: boolean;
  onRefresh: () => void;
  onToggleFavorite: () => void;
  onToggleSubscription: () => void;
}

export function WeatherIcon({ icon, className }: { icon: string; className?: string }) {
  switch (icon) {
    case 'clear':
      return <Sun className={className} />;
    case 'partly-cloudy':
      return <CloudSun className={className} />;
    case 'fog':
      return <CloudFog className={className} />;
    case 'drizzle':
      return <CloudDrizzle className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'snow':
      return <CloudSnow className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
    default:
      return <Cloud className={className} />;
  }
}

function getHeroGradient(icon: string): string {
  switch (icon) {
    case 'clear':
      return 'from-amber-500/20 via-slate-900/80 to-slate-950/90 border-amber-400/25';
    case 'rain':
    case 'drizzle':
      return 'from-sky-500/20 via-slate-900/85 to-slate-950/95 border-sky-400/25';
    case 'storm':
      return 'from-indigo-500/25 via-slate-900/85 to-slate-950/95 border-indigo-400/30';
    default:
      return 'from-teal-500/15 via-slate-900/80 to-slate-950/90 border-slate-700/60';
  }
}

export function WeatherHero({
  weather,
  refreshing,
  isFavorite,
  isSubscribed,
  onRefresh,
  onToggleFavorite,
  onToggleSubscription,
}: WeatherHeroProps) {
  const formattedUpdatedAt = new Date(weather.updated_at).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-6 sm:p-8 shadow-2xl backdrop-blur-xl transition-all ${getHeroGradient(
        weather.current.icon
      )}`}
    >
      {weather.is_stale && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-semibold">
              External Weather API sedang tidak dapat dijangkau — menampilkan data tersimpan terakhir.
            </p>
            <p className="mt-0.5 font-mono text-xs text-amber-300/80">
              Terakhir diperbarui: {formattedUpdatedAt} • Circuit Breaker: {weather.circuit_state || 'OPEN'}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-semibold uppercase tracking-wider text-sky-300/90">
              {weather.name}
              {weather.country ? `, ${weather.country}` : ''}
            </span>
            <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-2.5 py-0.5 font-mono text-[11px] text-slate-400">
              {weather.latitude.toFixed(2)}°, {weather.longitude.toFixed(2)}°
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-4">
            <span className="font-mono text-6xl font-bold tracking-tight text-white sm:text-7xl">
              {Math.round(weather.current.temperature)}°C
            </span>
            <div className="space-y-0.5">
              <p className="text-lg font-medium text-slate-100">{weather.current.condition}</p>
              {weather.current.apparent_temperature !== undefined && (
                <p className="text-xs text-slate-400">
                  Terasa seperti{' '}
                  <span className="font-mono text-slate-200">
                    {Math.round(weather.current.apparent_temperature)}°C
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <WeatherIcon
            icon={weather.current.icon}
            className="h-20 w-20 text-sky-300/90 drop-shadow-[0_0_24px_rgba(56,189,248,0.28)]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-sky-400/60 hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-sky-400' : ''}`} />
              {refreshing ? 'Memperbarui...' : 'Refresh Cuaca'}
            </button>

            <button
              type="button"
              onClick={onToggleFavorite}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isFavorite
                  ? 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'border-slate-700 bg-slate-900/80 text-slate-200 hover:border-rose-400/50 hover:bg-slate-800'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-rose-400 text-rose-400' : ''}`} />
              {isFavorite ? 'Favorit' : 'Simpan Favorit'}
            </button>

            <button
              type="button"
              onClick={onToggleSubscription}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isSubscribed
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              }`}
            >
              {isSubscribed ? (
                <>
                  <BellRing className="h-3.5 w-3.5 text-emerald-400" />
                  Subscribed
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  Subscribe Notifikasi
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-3 gap-3 border-t border-slate-800/80 pt-5">
        <div className="rounded-2xl bg-slate-950/50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Droplets className="h-3.5 w-3.5 text-sky-400" />
            Kelembapan
          </div>
          <p className="mt-1 font-mono text-lg font-semibold text-white">
            {weather.current.humidity}%
          </p>
        </div>

        <div className="rounded-2xl bg-slate-950/50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Wind className="h-3.5 w-3.5 text-teal-400" />
            Angin
          </div>
          <p className="mt-1 font-mono text-lg font-semibold text-white">
            {weather.current.wind_speed} km/j
          </p>
        </div>

        <div className="rounded-2xl bg-slate-950/50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Umbrella className="h-3.5 w-3.5 text-indigo-400" />
            Peluang Hujan
          </div>
          <p className="mt-1 font-mono text-lg font-semibold text-white">
            {weather.current.precipitation_probability}%
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="font-mono">Diperbarui: {formattedUpdatedAt}</span>
        {weather.event_published && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
            Event weather.updated terkirim
          </span>
        )}
      </div>
    </section>
  );
}
