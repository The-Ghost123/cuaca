import { motion, useReducedMotion } from 'motion/react';

interface SkyBackdropProps {
  conditionIcon?: string;
  className?: string;
}

const RAIN_DROPS = [
  { left: '4%', delay: 0.0, duration: 0.85, height: 'h-12', opacity: 0.55 },
  { left: '9%', delay: 0.35, duration: 0.95, height: 'h-10', opacity: 0.45 },
  { left: '14%', delay: 0.15, duration: 0.8, height: 'h-14', opacity: 0.6 },
  { left: '19%', delay: 0.6, duration: 1.0, height: 'h-11', opacity: 0.45 },
  { left: '24%', delay: 0.22, duration: 0.88, height: 'h-12', opacity: 0.55 },
  { left: '29%', delay: 0.72, duration: 0.92, height: 'h-10', opacity: 0.4 },
  { left: '34%', delay: 0.1, duration: 0.78, height: 'h-14', opacity: 0.6 },
  { left: '39%', delay: 0.48, duration: 0.96, height: 'h-11', opacity: 0.5 },
  { left: '44%', delay: 0.28, duration: 0.84, height: 'h-12', opacity: 0.55 },
  { left: '49%', delay: 0.65, duration: 0.9, height: 'h-10', opacity: 0.45 },
  { left: '54%', delay: 0.05, duration: 0.82, height: 'h-14', opacity: 0.6 },
  { left: '59%', delay: 0.42, duration: 0.98, height: 'h-11', opacity: 0.45 },
  { left: '64%', delay: 0.18, duration: 0.86, height: 'h-12', opacity: 0.55 },
  { left: '69%', delay: 0.55, duration: 0.94, height: 'h-10', opacity: 0.45 },
  { left: '74%', delay: 0.3, duration: 0.8, height: 'h-14', opacity: 0.6 },
  { left: '79%', delay: 0.7, duration: 0.92, height: 'h-11', opacity: 0.5 },
  { left: '84%', delay: 0.12, duration: 0.85, height: 'h-12', opacity: 0.55 },
  { left: '89%', delay: 0.5, duration: 0.96, height: 'h-10', opacity: 0.45 },
  { left: '94%', delay: 0.25, duration: 0.83, height: 'h-14', opacity: 0.6 },
  { left: '98%', delay: 0.62, duration: 0.9, height: 'h-11', opacity: 0.45 },
];

const DRIZZLE_DROPS = RAIN_DROPS.filter((_, idx) => idx % 2 === 0).map((d) => ({
  ...d,
  duration: d.duration * 1.45,
  opacity: d.opacity * 0.65,
}));

const SUN_MOTES = [
  { left: '68%', top: '16%', size: 'h-2 w-2', delay: 0, duration: 5.5 },
  { left: '76%', top: '26%', size: 'h-1.5 w-1.5', delay: 1.1, duration: 6.2 },
  { left: '84%', top: '18%', size: 'h-2.5 w-2.5', delay: 0.6, duration: 7.0 },
  { left: '62%', top: '30%', size: 'h-1.5 w-1.5', delay: 1.8, duration: 5.8 },
  { left: '88%', top: '34%', size: 'h-2 w-2', delay: 0.9, duration: 6.5 },
];

function getBackdropGradient(conditionIcon: string): string {
  switch (conditionIcon) {
    case 'clear':
      return 'bg-gradient-to-b from-sky-400/90 via-sky-200/80 to-amber-50/75';
    case 'partly-cloudy':
      return 'bg-gradient-to-b from-sky-400/80 via-slate-200/75 to-white';
    case 'cloudy':
    case 'fog':
      return 'bg-gradient-to-b from-slate-600/90 via-slate-400/80 to-slate-100';
    case 'drizzle':
      return 'bg-gradient-to-b from-slate-500/85 via-sky-200/80 to-slate-50';
    case 'rain':
      return 'bg-gradient-to-b from-slate-700/90 via-slate-400/80 to-sky-100';
    case 'storm':
      return 'bg-gradient-to-b from-slate-800/95 via-slate-600/85 to-slate-200';
    default:
      return 'bg-gradient-to-b from-sky-400/80 via-sky-100/90 to-white';
  }
}

export function SkyBackdrop({ conditionIcon = 'partly-cloudy', className = '' }: SkyBackdropProps) {
  const prefersReducedMotion = useReducedMotion();

  const isRain = conditionIcon === 'rain' || conditionIcon === 'storm';
  const isDrizzle = conditionIcon === 'drizzle';
  const isRainy = isRain || isDrizzle;
  const isStorm = conditionIcon === 'storm';
  const isClear = conditionIcon === 'clear';
  const isPartlyCloudy = conditionIcon === 'partly-cloudy';
  const isDarkCloudy = conditionIcon === 'cloudy' || conditionIcon === 'fog';

  const activeDrops = isDrizzle ? DRIZZLE_DROPS : RAIN_DROPS;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 -z-10 overflow-hidden pointer-events-none ${className}`}
    >
      {/* Base sky gradient */}
      <div className={`absolute inset-0 transition-colors duration-1000 ${getBackdropGradient(conditionIcon)}`} />

      {/* CLEAR / SUNNY: Bright rotating sunbeams + warm pulsing sun orb */}
      {(isClear || isPartlyCloudy) && (
        <>
          <motion.div
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: [1, 1.12, 1], opacity: isClear ? [0.65, 0.92, 0.65] : [0.35, 0.55, 0.35] }
            }
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute -right-20 -top-20 rounded-full blur-3xl ${
              isClear
                ? 'h-[28rem] w-[28rem] bg-gradient-to-br from-amber-300/85 via-yellow-200/60 to-transparent'
                : 'h-80 w-80 bg-gradient-to-br from-amber-200/65 via-sky-200/35 to-transparent'
            }`}
          />

          {isClear && (
            <>
              {/* Rotating sun-ray halo */}
              <motion.div
                animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
                className="absolute -right-12 -top-12 h-72 w-72 rounded-full opacity-60 sm:right-6 sm:top-4"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(253, 224, 71, 0.36) 0deg 12deg, transparent 12deg 30deg)',
                  maskImage: 'radial-gradient(circle, rgba(0,0,0,0.95) 25%, transparent 70%)',
                  WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,0.95) 25%, transparent 70%)',
                }}
              />

              {/* Bright sun core */}
              <motion.div
                animate={
                  prefersReducedMotion
                    ? undefined
                    : { scale: [1, 1.07, 1], opacity: [0.88, 1, 0.88] }
                }
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute right-10 top-12 h-28 w-28 rounded-full bg-gradient-to-br from-yellow-100 via-amber-300 to-orange-300 shadow-[0_0_80px_28px_rgba(251,191,36,0.55)] sm:right-24 sm:top-20"
              />

              {/* Floating warm sun motes */}
              {!prefersReducedMotion &&
                SUN_MOTES.map((mote, idx) => (
                  <motion.div
                    key={idx}
                    animate={{ y: [0, -14, 0], opacity: [0.25, 0.75, 0.25], scale: [0.9, 1.2, 0.9] }}
                    transition={{
                      duration: mote.duration,
                      delay: mote.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    style={{ left: mote.left, top: mote.top }}
                    className={`absolute ${mote.size} rounded-full bg-amber-100 shadow-[0_0_10px_rgba(253,224,71,0.8)]`}
                  />
                ))}
            </>
          )}
        </>
      )}

      {/* DARK CLOUDY / OVERCAST: Heavy layered dark clouds drifting */}
      {(isDarkCloudy || isRainy) && (
        <>
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['-6%', '8%', '-6%'], y: ['0%', '2%', '0%'] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute -left-16 top-4 h-52 w-[30rem] rounded-full blur-3xl ${
              isRainy ? 'bg-slate-800/45' : 'bg-slate-700/45'
            }`}
          />
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['7%', '-7%', '7%'], y: ['0%', '-3%', '0%'] }}
            transition={{ duration: 23, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute -right-12 top-16 h-56 w-[34rem] rounded-full blur-3xl ${
              isRainy ? 'bg-slate-700/45' : 'bg-slate-800/40'
            }`}
          />
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['-5%', '7%', '-5%'] }}
            transition={{ duration: 27, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute left-[20%] top-[28%] h-44 w-[26rem] rounded-full bg-slate-600/35 blur-3xl"
          />
          {isDarkCloudy && (
            <motion.div
              animate={
                prefersReducedMotion
                  ? undefined
                  : { opacity: [0.18, 0.36, 0.18], x: ['3%', '-4%', '3%'] }
              }
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-slate-900/35 via-slate-700/20 to-transparent"
            />
          )}
        </>
      )}

      {/* LIGHT / PARTLY-CLOUDY: Soft drifting clouds */}
      {!isDarkCloudy && !isRainy && (
        <>
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['-6%', '8%', '-6%'], y: ['0%', '3%', '0%'] }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute left-[4%] top-12 h-44 w-96 rounded-full blur-3xl ${
              isPartlyCloudy ? 'bg-slate-300/65' : 'bg-white/65'
            }`}
          />
          <motion.div
            animate={prefersReducedMotion ? undefined : { x: ['6%', '-8%', '6%'], y: ['0%', '-4%', '0%'] }}
            transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
            className={`absolute right-[8%] top-28 h-52 w-[28rem] rounded-full blur-3xl ${
              isPartlyCloudy ? 'bg-slate-400/45' : 'bg-white/55'
            }`}
          />
        </>
      )}

      {/* STORM: Subtle lightning flash */}
      {isStorm && !prefersReducedMotion && (
        <motion.div
          animate={{ opacity: [0, 0, 0.28, 0, 0.16, 0, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, times: [0, 0.82, 0.84, 0.86, 0.88, 0.91, 1] }}
          className="absolute inset-0 bg-sky-100"
        />
      )}

      {/* RAIN / DRIZZLE: Animated falling rain streaks */}
      {isRainy &&
        !prefersReducedMotion &&
        activeDrops.map((drop, idx) => (
          <motion.div
            key={idx}
            initial={{ y: '-14vh', opacity: 0 }}
            animate={{ y: '108vh', opacity: [0, drop.opacity, drop.opacity, 0] }}
            transition={{
              duration: drop.duration,
              delay: drop.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{ left: drop.left }}
            className={`absolute top-0 ${drop.height} ${
              isDrizzle ? 'w-[1.5px]' : 'w-[2px]'
            } rotate-[10deg] rounded-full bg-gradient-to-b from-transparent via-sky-300/80 to-sky-600/85`}
          />
        ))}
    </div>
  );
}
