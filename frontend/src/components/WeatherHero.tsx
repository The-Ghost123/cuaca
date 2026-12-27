import { motion, useReducedMotion } from 'motion/react';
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

const HERO_RAIN_DROPS = [
  { left: '12%', delay: 0.0, duration: 0.75 },
  { left: '25%', delay: 0.3, duration: 0.85 },
  { left: '38%', delay: 0.15, duration: 0.7 },
  { left: '52%', delay: 0.45, duration: 0.82 },
  { left: '66%', delay: 0.2, duration: 0.76 },
  { left: '78%', delay: 0.5, duration: 0.88 },
  { left: '90%', delay: 0.1, duration: 0.74 },
];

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
      return 'from-sky-500 via-sky-500 to-amber-500 border-amber-200/60';
    case 'partly-cloudy':
      return 'from-sky-600 via-slate-500 to-sky-500 border-sky-300/60';
    case 'cloudy':
    case 'fog':
      return 'from-slate-700 via-slate-600 to-slate-500 border-slate-400/50';
    case 'drizzle':
      return 'from-slate-600 via-sky-700 to-cyan-700 border-sky-300/50';
    case 'rain':
      return 'from-slate-700 via-blue-700 to-sky-700 border-sky-400/50';
    case 'storm':
      return 'from-slate-800 via-indigo-800 to-slate-700 border-indigo-400/50';
    default:
      return 'from-sky-500 via-sky-400 to-cyan-400 border-sky-300/60';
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
  const prefersReducedMotion = useReducedMotion();
  const icon = weather.current.icon;
  const isClear = icon === 'clear';
  const isRainy = icon === 'rain' || icon === 'drizzle' || icon === 'storm';
  const isCloudy = icon === 'cloudy' || icon === 'fog' || icon === 'partly-cloudy';

  const formattedUpdatedAt = new Date(weather.updated_at).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });

  return (
    <motion.section
      key={weather.location_key}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative overflow-hidden rounded-3xl border bg-gradient-to-br p-6 text-white shadow-[0_24px_60px_-15px_rgba(14,165,233,0.35)] sm:p-8 ${getHeroGradient(
        icon
      )}`}
    >
      {/* Weather-reactive atmospheric layer inside hero card */}
      {isClear && (
        <motion.div
          aria-hidden="true"
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.15, 1], opacity: [0.35, 0.65, 0.35] }
          }
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-amber-300/45 blur-3xl"
        />
      )}

      {isCloudy && (
        <>
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { x: ['-8%', '10%', '-8%'] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -left-10 -top-10 h-44 w-72 rounded-full bg-slate-900/30 blur-2xl"
          />
          <motion.div
            aria-hidden="true"
            animate={prefersReducedMotion ? undefined : { x: ['8%', '-10%', '8%'] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-10 top-6 h-48 w-80 rounded-full bg-slate-900/25 blur-3xl"
          />
        </>
      )}

      {isRainy && !prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {HERO_RAIN_DROPS.map((drop, idx) => (
            <motion.div
              key={idx}
              initial={{ y: '-20%', opacity: 0 }}
              animate={{ y: '120%', opacity: [0, 0.45, 0] }}
              transition={{
                duration: icon === 'drizzle' ? drop.duration * 1.4 : drop.duration,
                delay: drop.delay,
                repeat: Infinity,
                ease: 'linear',
              }}
              style={{ left: drop.left }}
              className="absolute top-0 h-10 w-[1.5px] rotate-[10deg] rounded-full bg-gradient-to-b from-transparent via-sky-200/70 to-white/80"
            />
          ))}
        </div>
      )}

      {!isClear && !isCloudy && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/20 blur-3xl"
        />
      )}

      {weather.is_stale && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/95 px-4 py-3 text-sm text-amber-950 shadow-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">
              External Weather API sedang tidak dapat dijangkau — menampilkan data tersimpan terakhir.
            </p>
            <p className="mt-0.5 font-mono text-xs text-amber-800">
              Terakhir diperbarui: {formattedUpdatedAt} • Circuit Breaker: {weather.circuit_state || 'OPEN'}
            </p>
          </div>
        </motion.div>
      )}

      <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-sm font-bold uppercase tracking-wider text-white">
              {weather.name}
              {weather.country ? `, ${weather.country}` : ''}
            </span>
            <span className="rounded-full border border-white/30 bg-white/20 px-2.5 py-0.5 font-mono text-[11px] text-white backdrop-blur-sm">
              {weather.latitude.toFixed(2)}°, {weather.longitude.toFixed(2)}°
            </span>
          </div>

          <div className="mt-3 flex items-baseline gap-4">
            <span className="font-mono text-6xl font-bold tracking-tight text-white drop-shadow-sm sm:text-7xl">
              {Math.round(weather.current.temperature)}°C
            </span>
            <div className="space-y-0.5">
              <p className="text-lg font-semibold text-white">{weather.current.condition}</p>
              {weather.current.apparent_temperature !== undefined && (
                <p className="text-xs text-sky-100">
                  Terasa seperti{' '}
                  <span className="font-mono font-semibold text-white">
                    {Math.round(weather.current.apparent_temperature)}°C
                  </span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <div className="relative flex items-center justify-center">
            {isClear && !prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.75, 0.4] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="pointer-events-none absolute h-24 w-24 rounded-full bg-amber-200/45 blur-xl"
              />
            )}
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : isClear
                    ? { rotate: 360, scale: [1, 1.06, 1] }
                    : isCloudy
                      ? { x: [-4, 4, -4], y: [0, -3, 0] }
                      : { y: [0, -7, 0] }
              }
              transition={
                isClear
                  ? {
                      rotate: { duration: 24, repeat: Infinity, ease: 'linear' },
                      scale: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
                    }
                  : { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }
              }
            >
              <WeatherIcon
                icon={icon}
                className={`h-20 w-20 drop-shadow-[0_10px_24px_rgba(255,255,255,0.45)] ${
                  isClear ? 'text-amber-100' : 'text-white'
                }`}
              />
            </motion.div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-white/40 bg-white/20 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/30 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Memperbarui...' : 'Refresh Cuaca'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onToggleFavorite}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold backdrop-blur-md transition ${
                isFavorite
                  ? 'border-rose-200 bg-white text-rose-600 shadow-sm'
                  : 'border-white/40 bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-rose-500 text-rose-500' : ''}`} />
              {isFavorite ? 'Favorit' : 'Simpan Favorit'}
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={onToggleSubscription}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold backdrop-blur-md transition ${
                isSubscribed
                  ? 'border-emerald-200 bg-white text-emerald-700 shadow-sm'
                  : 'border-white/60 bg-white text-sky-700 shadow-sm hover:bg-sky-50'
              }`}
            >
              {isSubscribed ? (
                <>
                  <BellRing className="h-3.5 w-3.5 text-emerald-600" />
                  Subscribed
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5 text-sky-600" />
                  Subscribe Notifikasi
                </>
              )}
            </motion.button>
          </div>
        </div>
      </div>

      <div className="relative mt-7 grid grid-cols-1 gap-2.5 border-t border-white/25 pt-5 sm:grid-cols-3 sm:gap-3">
        <div className="min-w-0 rounded-2xl bg-white/20 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-sky-50">
            <Droplets className="h-3.5 w-3.5 shrink-0 text-white" />
            <span>Kelembapan</span>
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-white">
            {weather.current.humidity}%
          </p>
        </div>

        <div className="min-w-0 rounded-2xl bg-white/20 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-sky-50">
            <Wind className="h-3.5 w-3.5 shrink-0 text-white" />
            <span>Angin</span>
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-white">
            {weather.current.wind_speed} km/j
          </p>
        </div>

        <div className="min-w-0 rounded-2xl bg-white/20 px-4 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-sky-50">
            <Umbrella className="h-3.5 w-3.5 shrink-0 text-white" />
            <span>Peluang Hujan</span>
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-white">
            {weather.current.precipitation_probability}%
          </p>
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-100">
        <span className="font-mono">Diperbarui: {formattedUpdatedAt}</span>
        {weather.event_published && (
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-full bg-white/90 px-3 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 shadow-sm"
          >
            Event weather.updated terkirim
          </motion.span>
        )}
      </div>
    </motion.section>
  );
}
