import { motion } from 'motion/react';
import type { ForecastDay } from '../types/weather';
import { WeatherIcon } from './WeatherHero';

interface ForecastStripProps {
  forecast: ForecastDay[];
}

export function ForecastStrip({ forecast }: ForecastStripProps) {
  if (!forecast || forecast.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-sky-200/80 bg-white/80 p-6 shadow-lg shadow-sky-900/5 backdrop-blur-xl"
    >
      <h2 className="text-xs font-bold uppercase tracking-wider text-sky-800/80">
        Prakiraan Cuaca 5 Hari
      </h2>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {forecast.map((day, idx) => {
          const dayLabel = new Date(day.date).toLocaleDateString('id-ID', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          });
          return (
            <motion.div
              key={day.date}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.06 * idx }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-gradient-to-b from-white to-sky-50/70 p-4 shadow-sm transition hover:border-sky-300 hover:shadow-md hover:shadow-sky-500/10"
            >
              <span className="text-xs font-semibold text-slate-500">{dayLabel}</span>
              <div className="my-3 flex items-center justify-between">
                <WeatherIcon icon={day.icon} className="h-7 w-7 text-sky-500" />
                <span className="rounded-full bg-sky-100 px-2 py-0.5 font-mono text-[11px] font-medium text-sky-700">
                  {day.precipitation_probability}%
                </span>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {day.temp_max !== null ? `${Math.round(day.temp_max)}°` : '--'}
                  <span className="ml-1.5 text-xs font-normal text-slate-400">
                    / {day.temp_min !== null ? `${Math.round(day.temp_min)}°` : '--'}
                  </span>
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500" title={day.condition}>
                  {day.condition}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
}
