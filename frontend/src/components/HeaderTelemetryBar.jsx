import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  Globe2,
  Orbit,
  Radio,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';

const MORPH_PRESETS = [
  { id: 'planet', label: 'Exoplanet Ring' },
  { id: 'transit', label: 'Transit Vortex' },
  { id: 'constellation', label: 'Kepler Grid' },
  { id: 'starfield', label: 'Deep Nebula' },
];

export default function HeaderTelemetryBar({
  backendStatus,
  morphMode,
  onChangeMorphMode,
  selectedTarget,
  onJumpSection,
}) {
  const [utcNow, setUtcNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setUtcNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const utcString = utcNow.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  // Approximate Barycentric Kepler Julian Date offset
  const kbjd = (2454833 + (utcNow.getTime() / 86400000 - 14276)).toFixed(3);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#07090e]/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand & Mission Badge */}
        <div className="flex items-center gap-3.5">
          <motion.div
            whileHover={{ rotate: 180 }}
            transition={{ type: 'spring', stiffness: 180, damping: 16 }}
            className="relative flex h-10 w-10 items-center justify-center rounded-none border border-[#00f2fe]/40 bg-[#00f2fe]/10 shadow-glow-cyan"
          >
            <Orbit className="h-5 w-5 text-[#00f2fe]" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-none bg-[#00f2fe] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-none bg-[#00f2fe]" />
            </span>
          </motion.div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                TRANSIT<span className="text-[#00f2fe] text-glow-cyan">IQ</span>
              </h1>
              <span className="hidden rounded-none border border-[#a855f7]/40 bg-[#a855f7]/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-300 sm:inline-flex">
                Kepler Sector 4
              </span>
            </div>
            <p className="font-mono text-[11px] text-slate-400">
              ACTIVE TARGET:{' '}
              <span className="text-[#00f2fe]">{selectedTarget.kic}</span> ·{' '}
              <span className="text-slate-200">{selectedTarget.name}</span>
            </p>
          </div>
        </div>

        {/* Navigation Quick-Jump Pills */}
        <nav className="hidden items-center gap-1 rounded-none border border-slate-800/90 bg-slate-950/65 p-1 xl:flex">
          {[
            { id: 'hero', label: 'Command Hero', icon: Sparkles },
            { id: 'sector-map', label: 'Sector Map', icon: Globe2 },
            { id: 'telemetry-lab', label: 'Light Curve', icon: Activity },
            { id: 'ai-vetting', label: 'AI Vetting', icon: Cpu },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpSection(item.id)}
                className="flex items-center gap-1.5 rounded-none px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-[#00f2fe]/10 hover:text-[#00f2fe]"
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Particle Morph Switcher + Telemetry Clock + Backend Socket */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Particle Morph State */}
          <div className="hidden items-center gap-1 rounded-none border border-slate-800 bg-slate-950/70 p-1 md:flex">
            <span className="px-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Morph
            </span>
            {MORPH_PRESETS.map((preset) => {
              const active = morphMode === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeMorphMode(preset.id)}
                  className={`rounded-none px-2.5 py-1 font-mono text-[11px] transition ${
                    active
                      ? 'bg-gradient-to-r from-[#00f2fe]/25 to-[#a855f7]/25 text-[#00f2fe] border border-[#00f2fe]/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Live Mission Clock */}
          <div className="hidden flex-col items-end font-mono text-[10px] leading-tight text-slate-400 sm:flex">
            <span className="text-slate-200">{utcString}</span>
            <span className="text-[#00f2fe]/80">KBJD {kbjd}</span>
          </div>

          {/* FastAPI Backend Link Indicator */}
          <div
            className={`flex items-center gap-2 rounded-none border px-3 py-1.5 font-mono text-[11px] ${
              backendStatus.online
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-300'
            }`}
            title={
              backendStatus.online
                ? `Connected to FastAPI (${backendStatus.device})`
                : 'FastAPI offline — using local deterministic astrophysical fallback'
            }
          >
            {backendStatus.online ? (
              <>
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                <span>API LIVE ({backendStatus.cudaAvailable ? 'CUDA' : 'CPU'})</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">LOCAL FALLBACK</span>
                <Radio className="h-3 w-3 animate-pulse sm:hidden" />
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
