import React, { useMemo, useState } from 'react';
import {
  Area,
  ComposedChart,
  CartesianGrid,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  Eye,
  Sliders,
  Sparkles,
  Sun,
  ZoomIn,
} from 'lucide-react';
import { generatePhasedLightCurve } from '../data/keplerCatalog';

function CustomFluxTooltip({ active, payload, label, target }) {
  if (!active || !payload || payload.length === 0) return null;

  const point = payload[0]?.payload;
  if (!point) return null;

  const dropPpm = Math.round((1 - point.flux) * 1_000_000);
  const variancePct = ((point.flux - 1) * 100).toFixed(4);

  return (
    <div className="min-w-[230px] rounded-none border border-[#00f2fe]/40 bg-[#07090e]/92 p-3.5 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <span className="font-mono text-[11px] font-semibold text-[#00f2fe]">
          T − T₀: {label > 0 ? `+${label}` : label} hr
        </span>
        <span className="rounded-none bg-purple-500/20 px-1.5 py-0.5 font-mono text-[10px] text-purple-300">
          {target.koi}
        </span>
      </div>

      <div className="mt-2.5 space-y-1.5 font-mono text-[11px]">
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Normalized Flux:</span>
          <span className="font-semibold text-white">{point.flux.toFixed(6)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Transit Model Fit:</span>
          <span className="text-[#a855f7]">{point.modelFlux.toFixed(6)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">Flux Variance:</span>
          <span className={dropPpm > 0 ? 'text-[#00f2fe]' : 'text-emerald-300'}>
            {variancePct}% ({dropPpm > 0 ? `-${dropPpm}` : `+${Math.abs(dropPpm)}`} ppm)
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-400">1σ Error Envelope:</span>
          <span className="text-amber-300">±{point.errorPpm} ppm</span>
        </div>
        <div className="flex justify-between gap-4 border-t border-slate-800/80 pt-1.5">
          <span className="text-slate-500">Residual (O−C):</span>
          <span className="text-slate-300">
            {point.residualPpm >= 0 ? `+${point.residualPpm}` : point.residualPpm} ppm
          </span>
        </div>
      </div>
    </div>
  );
}

export default function TransitLightCurvePanel({
  target,
  telemetrySettings,
  onUpdateSettings,
}) {
  const [showErrorBand, setShowErrorBand] = useState(true);
  const [showSecondaryPhase, setShowSecondaryPhase] = useState(true);

  const { timeScaleHours, energyFilter, fluxZoom, shaderBrightness } = telemetrySettings;

  const chartData = useMemo(
    () =>
      generatePhasedLightCurve(target, {
        timeScaleHours,
        energyFilter,
        showSecondaryPhase,
      }),
    [target, timeScaleHours, energyFilter, showSecondaryPhase]
  );

  // Compute dynamic Y-axis domain controlled by fluxZoom slider
  const yDomain = useMemo(() => {
    const depthFrac = target.depthPpm / 1_000_000;
    const baseSpan = Math.max(0.00075, depthFrac * 1.45);
    const zoomedSpan = baseSpan / fluxZoom;
    const minVal = 1.0 - zoomedSpan;
    const maxVal = 1.0 + Math.max(0.00035, zoomedSpan * 0.28);
    return [Number(minVal.toFixed(6)), Number(maxVal.toFixed(6))];
  }, [target.depthPpm, fluxZoom]);

  const setSetting = (key, val) => {
    onUpdateSettings((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  return (
    <section
      id="telemetry-lab"
      className="glass-panel relative overflow-hidden rounded-none p-5 sm:p-6"
    >
      {/* Dynamic Brightness Shader Aura */}
      <div
        className="pointer-events-none absolute -top-20 right-10 h-56 w-56 rounded-none blur-[110px] transition-opacity duration-300"
        style={{
          background: 'radial-gradient(circle, rgba(0,242,254,0.35), rgba(168,85,247,0.12))',
          opacity: 0.15 + shaderBrightness * 0.45,
        }}
      />

      {/* Panel Header */}
      <div className="relative z-10 mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#00f2fe]" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#00f2fe]">
              Phased Transit Light-Curve Telemetry
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              {target.name} <span className="font-mono text-sm font-normal text-slate-400">({target.kic})</span>
            </h2>
            <span className="rounded-none border border-slate-700/80 bg-slate-900/70 px-2 py-0.5 font-mono text-[11px] text-purple-300">
              Depth {target.depthPpm.toLocaleString()} ppm · Duration {target.duration}h
            </span>
          </div>
        </div>

        {/* Overlay Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowErrorBand((v) => !v)}
            className={`flex items-center gap-1.5 rounded-none border px-3 py-1.5 font-mono text-xs transition ${
              showErrorBand
                ? 'border-[#00f2fe]/45 bg-[#00f2fe]/15 text-[#00f2fe]'
                : 'border-slate-800 bg-slate-950/60 text-slate-400'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            1σ Error Envelope
          </button>

          <button
            type="button"
            onClick={() => setShowSecondaryPhase((v) => !v)}
            className={`flex items-center gap-1.5 rounded-none border px-3 py-1.5 font-mono text-xs transition ${
              showSecondaryPhase
                ? 'border-[#a855f7]/50 bg-[#a855f7]/20 text-purple-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Phase-0.5 Overlay
          </button>
        </div>
      </div>

      {/* Real-Time Telemetry Simulation Sliders */}
      <div className="relative z-10 mb-5 grid grid-cols-1 gap-3 rounded-none border border-slate-800/85 bg-slate-950/65 p-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Sliders className="h-3.5 w-3.5 text-[#00f2fe]" />
              Time-Scale Window
            </span>
            <span className="text-[#00f2fe]">±{(timeScaleHours / 2).toFixed(1)}h</span>
          </div>
          <input
            type="range"
            min={6}
            max={24}
            step={1}
            value={timeScaleHours}
            onChange={(e) => setSetting('timeScaleHours', Number(e.target.value))}
            className="telemetry-slider w-full"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Activity className="h-3.5 w-3.5 text-[#a855f7]" />
              Energy Low-Pass Filter
            </span>
            <span className="text-purple-300">{Math.round(energyFilter * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.95}
            step={0.05}
            value={energyFilter}
            onChange={(e) => setSetting('energyFilter', Number(e.target.value))}
            className="telemetry-slider w-full"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300">
              <ZoomIn className="h-3.5 w-3.5 text-[#00f2fe]" />
              Flux Amplitude Zoom
            </span>
            <span className="text-[#00f2fe]">{fluxZoom.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.6}
            max={2.4}
            step={0.1}
            value={fluxZoom}
            onChange={(e) => setSetting('fluxZoom', Number(e.target.value))}
            className="telemetry-slider w-full"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              Shader Luminance
            </span>
            <span className="text-amber-300">{Math.round(shaderBrightness * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={1.0}
            step={0.05}
            value={shaderBrightness}
            onChange={(e) => setSetting('shaderBrightness', Number(e.target.value))}
            className="telemetry-slider w-full"
          />
        </div>
      </div>

      {/* Recharts Light-Curve Telemetry Chart */}
      <div
        className="relative z-10 h-[330px] w-full rounded-none border border-slate-800/90 bg-[#05070c]/90 p-2 sm:h-[370px] sm:p-4"
        style={{
          boxShadow: `inset 0 0 ${Math.round(32 * shaderBrightness)}px rgba(0, 242, 254, ${
            0.05 + shaderBrightness * 0.1
          })`,
        }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 18, right: 18, left: 6, bottom: 16 }}
          >
            <defs>
              <linearGradient id="fluxFillGradient" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="#00f2fe"
                  stopOpacity={0.15 + shaderBrightness * 0.25}
                />
                <stop offset="85%" stopColor="#a855f7" stopOpacity={0.04} />
                <stop offset="100%" stopColor="#07090e" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="errorBandGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.14} />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="rgba(148, 163, 184, 0.10)"
              strokeDasharray="3 3"
              vertical={false}
            />

            <XAxis
              dataKey="phaseHours"
              type="number"
              domain={[-timeScaleHours / 2, timeScaleHours / 2]}
              tickCount={9}
              stroke="#64748b"
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickFormatter={(v) => `${v > 0 ? `+${v}` : v}h`}
              label={{
                value: 'Orbital Phase Relative to Mid-Transit T₀ (hours)',
                position: 'insideBottom',
                offset: -10,
                fill: '#64748b',
                fontSize: 11,
                fontFamily: 'JetBrains Mono',
              }}
            />

            <YAxis
              domain={yDomain}
              stroke="#64748b"
              width={66}
              tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              tickFormatter={(v) => v.toFixed(4)}
            />

            <Tooltip
              content={<CustomFluxTooltip target={target} />}
              cursor={{ stroke: 'rgba(0, 242, 254, 0.45)', strokeDasharray: '4 4' }}
            />

            {/* Baseline Normalized Unity Reference */}
            <ReferenceLine
              y={1.0}
              stroke="rgba(148, 163, 184, 0.35)"
              strokeDasharray="4 4"
            />

            {/* Transit Midpoint T0 Marker */}
            <ReferenceLine
              x={0}
              stroke="#00f2fe"
              strokeOpacity={0.75}
              strokeDasharray="5 3"
              label={{
                value: 'T₀ (0.0h)',
                position: 'top',
                fill: '#00f2fe',
                fontSize: 11,
                fontFamily: 'JetBrains Mono',
              }}
            />

            {/* Ingress / Egress Markers */}
            <ReferenceLine
              x={-target.duration / 2}
              stroke="#a855f7"
              strokeOpacity={0.4}
              strokeDasharray="2 4"
            />
            <ReferenceLine
              x={target.duration / 2}
              stroke="#a855f7"
              strokeOpacity={0.4}
              strokeDasharray="2 4"
            />

            {showErrorBand && (
              <Area
                type="monotone"
                dataKey="fluxUpper"
                stroke="none"
                fill="url(#errorBandGradient)"
                isAnimationActive={false}
              />
            )}

            {/* Shaded Flux Dip Area */}
            <Area
              type="monotone"
              dataKey="flux"
              stroke="#00f2fe"
              strokeWidth={1.6 + shaderBrightness * 0.9}
              fill="url(#fluxFillGradient)"
              isAnimationActive={false}
            />

            {/* Theoretical Transit Fit */}
            <Line
              type="monotone"
              dataKey="modelFlux"
              stroke="#a855f7"
              strokeWidth={1.8}
              strokeDasharray="5 3"
              dot={false}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Metric Strip */}
      <div className="relative z-10 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Orbital Period', value: `${target.period.toFixed(4)} d`, accent: 'text-[#00f2fe]' },
          { label: 'Transit Duration', value: `${target.duration.toFixed(2)} hr`, accent: 'text-purple-300' },
          { label: 'Transit SNR', value: `${target.snr.toFixed(1)} σ`, accent: 'text-emerald-300' },
          {
            label: 'Impact Param (b)',
            value: target.impactParam.toFixed(2),
            accent: target.impactParam > 0.86 ? 'text-rose-300' : 'text-amber-300',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-none border border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              {stat.label}
            </p>
            <p className={`mt-0.5 font-mono text-sm font-bold ${stat.accent}`}>{stat.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
