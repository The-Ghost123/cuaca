import type { ForecastDay } from '../types/weather';
import { WeatherIcon } from './WeatherHero';

interface ForecastStripProps {
  forecast: ForecastDay[];
}

export function ForecastStrip({ forecast }: ForecastStripProps) {
  if (!forecast || forecast.length === 0) return null;

  return (
    <section className="rounded-3xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-xl">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
        Prakiraan Cuaca 5 Hari
      </h2>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {forecast.map((day) => {
          const dayLabel = new Date(day.date).toLocaleDateString('id-ID', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          });
          return (
            <div
              key={day.date}
              className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-slate-950/60 p-4 transition hover:border-slate-700"
            >
              <span className="text-xs font-medium text-slate-400">{dayLabel}</span>
              <div className="my-3 flex items-center justify-between">
                <WeatherIcon icon={day.icon} className="h-7 w-7 text-sky-300" />
                <span className="font-mono text-xs text-indigo-300">
                  {day.precipitation_probability}%
                </span>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-white">
                  {day.temp_max !== null ? `${Math.round(day.temp_max)}°` : '--'}
                  <span className="ml-1.5 text-xs font-normal text-slate-400">
                    / {day.temp_min !== null ? `${Math.round(day.temp_min)}°` : '--'}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-400" title={day.condition}>
                  {day.condition}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
