import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Search, Loader2 } from 'lucide-react';
import { api } from '../api/client';
import type { LocationSearchResult } from '../types/weather';

interface SearchBarProps {
  onSelectLocation: (loc: LocationSearchResult) => void;
}

export function SearchBar({ onSelectLocation }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.searchLocations(trimmed);
        setResults(res.results);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (results.length > 0) {
      onSelectLocation(results[0]);
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-600" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari kota atau lokasi (contoh: Padang, Jakarta, Tokyo)..."
          aria-label="Cari kota atau lokasi"
          className="w-full rounded-2xl border border-sky-200/90 bg-white/85 py-3.5 pl-11 pr-12 text-sm text-slate-800 placeholder-slate-400 shadow-sm shadow-sky-900/5 backdrop-blur-md transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-300/30"
        />
        {loading && (
          <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-sky-600" />
        )}
      </form>

      <AnimatePresence>
        {open && results.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-sky-200 bg-white/95 shadow-xl shadow-sky-900/10 backdrop-blur-xl"
          >
            {results.map((item) => (
              <li key={`${item.location_key}-${item.latitude}-${item.longitude}`}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectLocation(item);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-sky-50"
                >
                  <span className="flex items-center gap-2.5">
                    <MapPin className="h-4 w-4 text-sky-600" />
                    <span className="font-semibold text-slate-800">{item.name}</span>
                    <span className="text-slate-500">
                      {[item.admin1, item.country].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-sky-700/70">
                    {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
