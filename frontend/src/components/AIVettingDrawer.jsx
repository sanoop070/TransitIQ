import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';

const VERDICT_CONFIG = {
  ACCEPT: {
    badge: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.22)]',
    icon: ShieldCheck,
    barColor: '#10b981',
  },
  'REVIEW REQUIRED': {
    badge: 'border-amber-400/50 bg-amber-500/15 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.22)]',
    icon: AlertTriangle,
    barColor: '#f59e0b',
  },
  'FALSE POSITIVE': {
    badge: 'border-rose-400/50 bg-rose-500/15 text-rose-300 shadow-[0_0_20px_rgba(244,63,94,0.24)]',
    icon: ShieldAlert,
    barColor: '#f43f5e',
  },
};

function ConfidenceGauge({ score, verdict }) {
  const pct = Math.round((score || 0) * 100);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;
  const strokeColor = VERDICT_CONFIG[verdict]?.barColor || '#00f2fe';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="10"
        />
        <motion.circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.75, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center text-center">
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          AI Score
        </span>
        <span className="font-mono text-2xl font-bold text-white">{pct}%</span>
        <span className="font-mono text-[10px] text-[#00f2fe]">CNN + MLP</span>
      </div>
    </div>
  );
}

export default function AIVettingDrawer({
  target,
  inferenceResult,
  isRunning,
  onRunInference,
}) {
  const verdictMeta = VERDICT_CONFIG[inferenceResult?.verdict] || VERDICT_CONFIG['REVIEW REQUIRED'];
  const VerdictIcon = verdictMeta.icon;

  const diagnosticRows = inferenceResult
    ? [
        {
          key: 'odd_even',
          title: 'Odd / Even Transit Depth Consistency Test',
          data: inferenceResult.robovetter.odd_even_test,
        },
        {
          key: 'secondary',
          title: 'Secondary Eclipse Exclusion Test',
          data: inferenceResult.robovetter.secondary_eclipse_test,
        },
        {
          key: 'centroid',
          title: 'Centroid Shift Verification',
          data: inferenceResult.robovetter.centroid_shift_test,
        },
      ]
    : [];

  return (
    <aside
      id="ai-vetting"
      className="glass-panel-cyan flex flex-col justify-between rounded-none p-5 sm:p-6"
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#a855f7]" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-300">
                Autonomous AI + Robovetter-Lite
              </span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-white">
              Astrophysical Vetting Drawer
            </h2>
          </div>

          {inferenceResult && (
            <span
              className={`rounded-none border px-2.5 py-0.5 font-mono text-[10px] ${
                inferenceResult.source === 'fastapi-live'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300'
              }`}
            >
              {inferenceResult.source === 'fastapi-live' ? 'FASTAPI CUDA/CPU' : 'LOCAL ENGINE'}
            </span>
          )}
        </div>

        {/* Action Trigger */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.985 }}
          disabled={isRunning}
          onClick={onRunInference}
          className="mt-4 flex w-full items-center justify-center gap-2.5 rounded-none border border-[#00f2fe]/50 bg-gradient-to-r from-[#00f2fe]/25 via-sky-500/20 to-[#a855f7]/25 px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-glow-cyan transition hover:border-[#00f2fe] disabled:cursor-wait disabled:opacity-70"
        >
          {isRunning ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-none border-2 border-[#00f2fe] border-t-transparent" />
              <span>Executing 1D CNN + Robovetter Pipeline...</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-[#00f2fe] text-[#00f2fe]" />
              <span>Run Live AI + Vetting Inference</span>
            </>
          )}
        </motion.button>

        {/* Result Telemetry */}
        {inferenceResult ? (
          <div className="mt-5 space-y-4">
            {/* Gauge + Verdict */}
            <div className="flex flex-col items-center gap-4 rounded-none border border-slate-800/90 bg-slate-950/65 p-4 sm:flex-row">
              <ConfidenceGauge
                score={inferenceResult.model_confidence}
                verdict={inferenceResult.verdict}
              />

              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-none border px-3 py-1 font-mono text-xs font-bold tracking-wider ${verdictMeta.badge}`}
                  >
                    <VerdictIcon className="h-3.5 w-3.5" />
                    {inferenceResult.verdict}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                  <div className="rounded-none border border-slate-800 bg-slate-900/60 px-2.5 py-1.5">
                    <span className="block text-[9px] uppercase text-slate-500">1D CNN Morph</span>
                    <span className="font-semibold text-[#00f2fe]">
                      {(inferenceResult.cnn_morphology_score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-none border border-slate-800 bg-slate-900/60 px-2.5 py-1.5">
                    <span className="block text-[9px] uppercase text-slate-500">MLP Scalar</span>
                    <span className="font-semibold text-purple-300">
                      {(inferenceResult.mlp_scalar_score * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <p className="font-mono text-[10px] text-slate-400">
                  Target: <span className="text-slate-200">{inferenceResult.target_id}</span> · Latency:{' '}
                  <span className="text-[#00f2fe]">{inferenceResult.inference_time_ms} ms</span>
                </p>
              </div>
            </div>

            {/* Robovetter-Lite Diagnostic Matrix */}
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-slate-400">
                <span>Robovetter-Lite Sanity Suite</span>
                <span>3 Diagnostics</span>
              </div>

              {diagnosticRows.map((row) => {
                const passed = row.data.status === 'PASSED';
                return (
                  <div
                    key={row.key}
                    className="flex items-center justify-between gap-3 rounded-none border border-slate-800/85 bg-slate-950/65 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-100">
                        {row.title}
                      </p>
                      <p className="truncate font-mono text-[10px] text-slate-400">
                        {row.data.detail} · <span className="text-slate-200">{row.data.metric}</span>
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-none border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        passed
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {passed ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {row.data.status}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Astrophysical Explanation */}
            <div className="rounded-none border border-[#a855f7]/30 bg-[#a855f7]/10 p-3.5">
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI Astrophysical Assessment
              </div>
              <p className="text-xs leading-relaxed text-slate-200">
                {inferenceResult.explanation}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-none border border-dashed border-slate-700/80 bg-slate-950/50 p-6 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#00f2fe]/75" />
            <p className="mt-2 text-xs text-slate-300">
              Ready to evaluate <span className="font-mono text-[#00f2fe]">{target.kic}</span> ({target.name}).
            </p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">
              Dispatches 201-bin flux array, validity mask, and scalar priors to FastAPI /predict.
            </p>
          </div>
        )}
      </div>

      {/* Footer Payload Hint */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 font-mono text-[10px] text-slate-500">
        <span>Endpoint: POST 127.0.0.1:8000/predict</span>
        <span>Window: 201 bins</span>
      </div>
    </aside>
  );
}
