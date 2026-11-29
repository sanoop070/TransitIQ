import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  Filter,
  Move3d,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { DISPOSITION } from '../data/keplerCatalog';
import TargetFormationViewport from './TargetFormationViewport';

const DISPOSITION_STYLES = {
  [DISPOSITION.CONFIRMED]: {
    dot: '#00f2fe',
    glow: 'rgba(0, 242, 254, 0.75)',
    badge: 'border-[#00f2fe]/40 bg-[#00f2fe]/15 text-[#00f2fe]',
  },
  [DISPOSITION.CANDIDATE]: {
    dot: '#a855f7',
    glow: 'rgba(168, 85, 247, 0.78)',
    badge: 'border-[#a855f7]/45 bg-[#a855f7]/15 text-purple-300',
  },
  [DISPOSITION.FALSE_POSITIVE]: {
    dot: '#f43f5e',
    glow: 'rgba(244, 63, 94, 0.75)',
    badge: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
  },
};

const RA_MIN = 280.0;
const RA_MAX = 300.0;
const DEC_MIN = 37.5;
const DEC_MAX = 51.5;

function toSvgCoords(ra, dec, tilt3D) {
  const normX = (ra - RA_MIN) / (RA_MAX - RA_MIN);
  const normY = 1 - (dec - DEC_MIN) / (DEC_MAX - DEC_MIN);

  const baseX = 70 + normX * 620;
  const baseY = 48 + normY * 334;
  if (!tilt3D) {
    return { x: baseX, y: baseY };
  }
  const centeredX = baseX - 380;
  const perspectiveScale = 0.84 + normY * 0.24;
  return {
    x: 380 + centeredX * perspectiveScale,
    y: 42 + normY * 320 * 0.92,
  };
}

export default function CelestialSectorMap({
  targets,
  selectedTarget,
  onSelectTarget,
  onJumpTelemetry,
}) {
  const [maxMagnitude, setMaxMagnitude] = useState(16.0);
  const [activeFilters, setActiveFilters] = useState({
    [DISPOSITION.CONFIRMED]: true,
    [DISPOSITION.CANDIDATE]: true,
    [DISPOSITION.FALSE_POSITIVE]: true,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [tilt3D, setTilt3D] = useState(true);
  const [hoveredTarget, setHoveredTarget] = useState(null);
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'formation'
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50, active: false });

  const filteredTargets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return targets.filter((t) => {
      if (!activeFilters[t.disposition]) return false;
      if (t.kepmag > maxMagnitude) return false;
      if (!q) return true;
      return (
        t.kic.toLowerCase().includes(q) ||
        t.koi.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q)
      );
    });
  }, [targets, activeFilters, maxMagnitude, searchQuery]);

  const toggleDisposition = (disp) => {
    setActiveFilters((prev) => ({
      ...prev,
      [disp]: !prev[disp],
    }));
  };

  const resetView = () => {
    setMaxMagnitude(16.0);
    setSearchQuery('');
    setActiveFilters({
      [DISPOSITION.CONFIRMED]: true,
      [DISPOSITION.CANDIDATE]: true,
      [DISPOSITION.FALSE_POSITIVE]: true,
    });
  };

  const handleOpenFormation = (target, svgCoords = null) => {
    onSelectTarget(target);
    if (viewMode === 'map' && svgCoords) {
      const pctX = Math.max(10, Math.min(90, (svgCoords.x / 760) * 100));
      const pctY = Math.max(10, Math.min(90, (svgCoords.y / 420) * 100));
      setZoomOrigin({ x: pctX, y: pctY, active: true });
      setTimeout(() => {
        setViewMode('formation');
        setZoomOrigin((prev) => ({ ...prev, active: false }));
      }, 220);
    } else {
      setViewMode('formation');
    }
  };

  const backgroundStars = useMemo(() => {
    const list = [];
    for (let i = 0; i < 65; i += 1) {
      const x = 45 + ((i * 97) % 670);
      const y = 30 + ((i * 61) % 365);
      const r = 0.6 + (i % 4) * 0.35;
      const opacity = 0.16 + (i % 5) * 0.08;
      list.push({ id: i, x, y, r, opacity });
    }
    return list;
  }, []);

  const raTicks = [282, 286, 290, 294, 298];
  const decTicks = [40, 44, 48];

  return (
    <section
      id="sector-map"
      className="glass-panel-cyan relative overflow-hidden rounded-none p-5 sm:p-6"
    >
      {/* Header Row */}
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#00f2fe]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00f2fe]">
              Interactive Celestial Sector Map · Cygnus–Lyra Field
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
            Kepler Sector 4 Target Matrix
          </h2>
        </div>

        {/* Mode Switch + Search & 3D Projection Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex border border-slate-700/80 bg-slate-950/80 p-0.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`px-3 py-1 transition ${
                viewMode === 'map'
                  ? 'bg-[#00f2fe]/20 font-bold text-[#00f2fe]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sector Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('formation')}
              className={`flex items-center gap-1.5 px-3 py-1 transition ${
                viewMode === 'formation'
                  ? 'bg-[#a855f7]/25 font-bold text-purple-200'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Move3d className="h-3.5 w-3.5" />
              3D Formation
            </button>
          </div>

          {viewMode === 'map' && (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter KIC, KOI, planet..."
                  className="w-48 rounded-none border border-slate-700/80 bg-slate-950/80 py-1.5 pl-8 pr-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#00f2fe] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setTilt3D((v) => !v)}
                className={`flex items-center gap-1.5 rounded-none border px-3 py-1.5 font-mono text-xs transition ${
                  tilt3D
                    ? 'border-[#a855f7]/50 bg-[#a855f7]/20 text-purple-200'
                    : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {tilt3D ? '3D Perspective' : '2D Flat Grid'}
              </button>

              <button
                type="button"
                onClick={resetView}
                className="flex items-center gap-1 rounded-none border border-slate-700/80 bg-slate-900/60 px-2.5 py-1.5 font-mono text-xs text-slate-300 transition hover:border-[#00f2fe]/50 hover:text-[#00f2fe]"
                title="Reset Sector Filters"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* In-Box View: Either Interactive Starfield Map OR Zoomed-In 3D Planetary Formation */}
      <AnimatePresence mode="wait">
        {viewMode === 'formation' ? (
          <motion.div
            key="in-box-formation"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <TargetFormationViewport
              target={selectedTarget}
              onBackToMap={() => setViewMode('map')}
              onJumpTelemetry={onJumpTelemetry}
            />
          </motion.div>
        ) : (
          <motion.div
            key="in-box-map"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Controls Bar: Disposition Toggles + Magnitude Slider */}
            <div className="mb-4 flex flex-col gap-3 rounded-none border border-slate-800/80 bg-slate-950/60 p-3.5 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-1 flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  <Filter className="h-3.5 w-3.5 text-[#00f2fe]" />
                  Disposition:
                </span>
                {Object.values(DISPOSITION).map((disp) => {
                  const active = activeFilters[disp];
                  const style = DISPOSITION_STYLES[disp];
                  const count = targets.filter((t) => t.disposition === disp).length;
                  return (
                    <button
                      key={disp}
                      type="button"
                      onClick={() => toggleDisposition(disp)}
                      className={`flex items-center gap-2 rounded-none border px-3 py-1 font-mono text-xs transition ${
                        active
                          ? style.badge
                          : 'border-slate-800 bg-slate-900/40 text-slate-500 opacity-60 hover:opacity-90'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-none"
                        style={{
                          backgroundColor: active ? style.dot : '#64748b',
                          boxShadow: active ? `0 0 8px ${style.glow}` : 'none',
                        }}
                      />
                      <span>{disp}</span>
                      <span className="text-[10px] opacity-75">({count})</span>
                    </button>
                  );
                })}
              </div>

              {/* Kepler Magnitude Filter */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#00f2fe]" />
                  <span>KepMag ≤</span>
                  <span className="w-10 text-right font-semibold text-[#00f2fe]">
                    {maxMagnitude.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={9.5}
                  max={16.0}
                  step={0.1}
                  value={maxMagnitude}
                  onChange={(e) => setMaxMagnitude(Number(e.target.value))}
                  className="telemetry-slider w-36 sm:w-44"
                  aria-label="Kepler Magnitude Filter"
                />
                <span className="font-mono text-[11px] text-slate-400">
                  {filteredTargets.length}/{targets.length} visible
                </span>
              </div>
            </div>

            {/* Main SVG Celestial Grid */}
            <div className="hud-grid-bg relative overflow-hidden rounded-none border border-slate-800/90 bg-[#05070c]/90">
              <div
                className="transition-transform duration-200 ease-in"
                style={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: zoomOrigin.active ? 'scale(2.1)' : 'scale(1)',
                  opacity: zoomOrigin.active ? 0.35 : 1,
                }}
              >
                <svg
                  viewBox="0 0 760 420"
                  className="h-[340px] w-full select-none sm:h-[410px]"
                  role="img"
                  aria-label="Kepler Sector 4 Celestial Map"
                >
                  <defs>
                    <radialGradient id="sectorGlow" cx="50%" cy="50%" r="55%">
                      <stop offset="0%" stopColor="rgba(0, 242, 254, 0.10)" />
                      <stop offset="65%" stopColor="rgba(168, 85, 247, 0.05)" />
                      <stop offset="100%" stopColor="rgba(7, 9, 14, 0)" />
                    </radialGradient>
                  </defs>

                  <rect x="0" y="0" width="760" height="420" fill="url(#sectorGlow)" />

                  {raTicks.map((ra) => {
                    const top = toSvgCoords(ra, DEC_MAX, tilt3D);
                    const bottom = toSvgCoords(ra, DEC_MIN, tilt3D);
                    return (
                      <g key={`ra-${ra}`}>
                        <line
                          x1={top.x}
                          y1={top.y}
                          x2={bottom.x}
                          y2={bottom.y}
                          stroke="rgba(148, 163, 184, 0.14)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={bottom.x}
                          y={bottom.y + 18}
                          textAnchor="middle"
                          fill="#64748b"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          RA {ra}°
                        </text>
                      </g>
                    );
                  })}

                  {decTicks.map((dec) => {
                    const left = toSvgCoords(RA_MIN, dec, tilt3D);
                    const right = toSvgCoords(RA_MAX, dec, tilt3D);
                    return (
                      <g key={`dec-${dec}`}>
                        <line
                          x1={left.x}
                          y1={left.y}
                          x2={right.x}
                          y2={right.y}
                          stroke="rgba(148, 163, 184, 0.14)"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={left.x - 10}
                          y={left.y + 3}
                          textAnchor="end"
                          fill="#64748b"
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          +{dec}°
                        </text>
                      </g>
                    );
                  })}

                  {(() => {
                    const tl = toSvgCoords(RA_MIN, DEC_MAX, tilt3D);
                    const tr = toSvgCoords(RA_MAX, DEC_MAX, tilt3D);
                    const br = toSvgCoords(RA_MAX, DEC_MIN, tilt3D);
                    const bl = toSvgCoords(RA_MIN, DEC_MIN, tilt3D);
                    return (
                      <polygon
                        points={`${tl.x},${tl.y} ${tr.x},${tr.y} ${br.x},${br.y} ${bl.x},${bl.y}`}
                        fill="none"
                        stroke="rgba(0, 242, 254, 0.22)"
                        strokeWidth="1.2"
                      />
                    );
                  })()}

                  {backgroundStars.map((star) => (
                    <circle
                      key={star.id}
                      cx={star.x}
                      cy={star.y}
                      r={star.r}
                      fill="#cbd5e1"
                      opacity={star.opacity}
                    />
                  ))}

                  {filteredTargets.map((target) => {
                    const { x, y } = toSvgCoords(target.ra, target.dec, tilt3D);
                    const isSelected = selectedTarget.id === target.id;
                    const isHovered = hoveredTarget?.id === target.id;
                    const style = DISPOSITION_STYLES[target.disposition];
                    const nodeRadius = Math.max(4.5, 9.2 - (target.kepmag - 9) * 0.65);

                    return (
                      <g
                        key={target.id}
                        className="cursor-pointer"
                        onClick={() => handleOpenFormation(target, { x, y })}
                        onMouseEnter={() => setHoveredTarget({ ...target, svgX: x, svgY: y })}
                        onMouseLeave={() => setHoveredTarget(null)}
                      >
                        {(isSelected || isHovered) && (
                          <>
                            <circle
                              cx={x}
                              cy={y}
                              r={nodeRadius + 11}
                              fill="none"
                              stroke={style.dot}
                              strokeOpacity="0.45"
                              strokeWidth="1.2"
                            >
                              <animate
                                attributeName="r"
                                from={nodeRadius + 4}
                                to={nodeRadius + 24}
                                dur="2.2s"
                                repeatCount="indefinite"
                              />
                              <animate
                                attributeName="opacity"
                                from="0.85"
                                to="0"
                                dur="2.2s"
                                repeatCount="indefinite"
                              />
                            </circle>
                            {isSelected && (
                              <g stroke="#00f2fe" strokeOpacity="0.7" strokeWidth="1">
                                <line x1={x - 18} y1={y} x2={x - 10} y2={y} />
                                <line x1={x + 10} y1={y} x2={x + 18} y2={y} />
                                <line x1={x} y1={y - 18} x2={x} y2={y - 10} />
                                <line x1={x} y1={y + 10} x2={x} y2={y + 18} />
                              </g>
                            )}
                          </>
                        )}

                        <circle
                          cx={x}
                          cy={y}
                          r={nodeRadius * 2.1}
                          fill={style.dot}
                          opacity={isSelected ? 0.28 : 0.13}
                        />

                        <circle
                          cx={x}
                          cy={y}
                          r={isSelected ? nodeRadius + 1.5 : nodeRadius}
                          fill={style.dot}
                          stroke="#07090e"
                          strokeWidth="1.5"
                        />

                        <text
                          x={x + nodeRadius + 6}
                          y={y + 3}
                          fill={isSelected ? '#ffffff' : '#94a3b8'}
                          fontSize={isSelected ? '11' : '9.5'}
                          fontWeight={isSelected ? '700' : '500'}
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {target.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Instruction Stamp */}
              <div className="pointer-events-none absolute bottom-3 left-3 border border-slate-800/90 bg-[#07090e]/85 px-2.5 py-1 font-mono text-[10px] text-[#00f2fe]">
                CLICK ANY STAR NODE TO ZOOM INTO ITS 3D FORMATION
              </div>

              {/* Floating Hover Spectral Tooltip */}
              <AnimatePresence>
                {hoveredTarget && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                    className="pointer-events-none absolute right-4 top-4 z-20 w-64 rounded-none border border-[#00f2fe]/35 bg-[#07090e]/92 p-3.5 shadow-2xl backdrop-blur-xl"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10px] text-[#00f2fe]">{hoveredTarget.kic}</p>
                        <h4 className="text-sm font-bold text-white">{hoveredTarget.name}</h4>
                      </div>
                      <span
                        className={`rounded-none border px-2 py-0.5 font-mono text-[9px] font-semibold ${
                          DISPOSITION_STYLES[hoveredTarget.disposition].badge
                        }`}
                      >
                        {hoveredTarget.disposition}
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-slate-800 pt-2 font-mono text-[11px]">
                      <div>
                        <span className="text-slate-500">KOI:</span>{' '}
                        <span className="text-slate-200">{hoveredTarget.koi}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Type:</span>{' '}
                        <span className="text-slate-200">{hoveredTarget.spectralType}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Teff:</span>{' '}
                        <span className="text-amber-300">{hoveredTarget.teff} K</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Kp Mag:</span>{' '}
                        <span className="text-slate-200">{hoveredTarget.kepmag}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Period:</span>{' '}
                        <span className="text-[#00f2fe]">{hoveredTarget.period.toFixed(2)} d</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Depth:</span>{' '}
                        <span className="text-purple-300">{hoveredTarget.depthPpm} ppm</span>
                      </div>
                    </div>
                    <p className="mt-2 border-t border-slate-800 pt-1.5 font-mono text-[9px] uppercase text-[#00f2fe]">
                      Click node → Enter 3D Formation
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Target Strip — Always visible so user can click TrES-2b, Kepler-4b, Kepler-10b, HAT-P-7b, Kepler-105b directly */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {filteredTargets.map((t) => {
          const active = t.id === selectedTarget.id;
          const style = DISPOSITION_STYLES[t.disposition];
          const coords = toSvgCoords(t.ra, t.dec, tilt3D);
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => handleOpenFormation(t, coords)}
              className={`shrink-0 rounded-none border px-3 py-2 text-left transition ${
                active
                  ? 'border-[#00f2fe]/70 bg-[#00f2fe]/15 shadow-glow-cyan'
                  : 'border-slate-800/90 bg-slate-950/55 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-none"
                  style={{ backgroundColor: style.dot }}
                />
                <span className="font-mono text-[10px] text-slate-400">{t.koi}</span>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-white">{t.name}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
