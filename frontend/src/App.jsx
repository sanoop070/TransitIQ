import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDown,
  Cpu,
  Orbit,
  Radar,
  ShieldCheck,
  Sparkles,
  Telescope,
} from 'lucide-react';
import { KEPLER_TARGETS, DISPOSITION } from './data/keplerCatalog';
import { checkBackendHealth, runLiveInference } from './services/inferenceApi';
import ParticleMorphCanvas from './components/ParticleMorphCanvas';
import HeaderTelemetryBar from './components/HeaderTelemetryBar';
import CelestialSectorMap from './components/CelestialSectorMap';
import TransitLightCurvePanel from './components/TransitLightCurvePanel';
import AIVettingDrawer from './components/AIVettingDrawer';
import MissionControlChatbot from './components/MissionControlChatbot';

export default function App() {
  const [selectedTarget, setSelectedTarget] = useState(KEPLER_TARGETS[0]);
  const [morphMode, setMorphMode] = useState('planet');
  const [manualMorphLock, setManualMorphLock] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [backendStatus, setBackendStatus] = useState({ online: false });
  const [inferenceByTarget, setInferenceByTarget] = useState({});
  const [isRunningInference, setIsRunningInference] = useState(false);

  const [telemetrySettings, setTelemetrySettings] = useState({
    timeScaleHours: 12,
    energyFilter: 0.35,
    fluxZoom: 1.0,
    shaderBrightness: 0.75,
  });

  // Poll FastAPI backend health cleanly on mount and every 15s
  useEffect(() => {
    let active = true;
    const probe = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1800);
      const status = await checkBackendHealth(controller.signal);
      clearTimeout(timeout);
      if (active) setBackendStatus(status);
    };
    probe();
    const id = setInterval(probe, 15000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  // Scroll-reactive particle morphing unless manually locked
  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(progress);

      if (!manualMorphLock) {
        if (progress < 0.22) {
          setMorphMode('planet');
        } else if (progress < 0.52) {
          setMorphMode('constellation');
        } else if (progress < 0.8) {
          setMorphMode('transit');
        } else {
          setMorphMode('starfield');
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [manualMorphLock]);

  const handleManualMorphChange = (mode) => {
    setManualMorphLock(true);
    setMorphMode(mode);
  };

  const handleSelectTarget = useCallback((target) => {
    setSelectedTarget(target);
  }, []);

  const handleRunInference = useCallback(async () => {
    setIsRunningInference(true);
    const result = await runLiveInference(selectedTarget);
    setInferenceByTarget((prev) => ({
      ...prev,
      [selectedTarget.id]: result,
    }));
    setIsRunningInference(false);
  }, [selectedTarget]);

  // Auto-run initial inference for the default target once on load
  useEffect(() => {
    if (!inferenceByTarget[selectedTarget.id]) {
      handleRunInference();
    }
  }, [selectedTarget.id, inferenceByTarget, handleRunInference]);

  const handleJumpSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (sectionId === 'sector-map') setMorphMode('constellation');
    if (sectionId === 'telemetry-lab' || sectionId === 'ai-vetting') setMorphMode('transit');
    if (sectionId === 'hero') setMorphMode('planet');
  };

  const currentInference = inferenceByTarget[selectedTarget.id] || null;
  const confirmedCount = KEPLER_TARGETS.filter((t) => t.disposition === DISPOSITION.CONFIRMED).length;
  const candidateCount = KEPLER_TARGETS.filter((t) => t.disposition === DISPOSITION.CANDIDATE).length;
  const fpCount = KEPLER_TARGETS.filter((t) => t.disposition === DISPOSITION.FALSE_POSITIVE).length;

  return (
    <div className="relative min-h-screen bg-[#07090e] text-slate-100">
      {/* Immersive Three.js Particle-Morphing Deep-Space Background */}
      <ParticleMorphCanvas
        morphMode={morphMode}
        scrollProgress={scrollProgress}
      />

      {/* Top Mission Control Bar */}
      <HeaderTelemetryBar
        backendStatus={backendStatus}
        morphMode={morphMode}
        onChangeMorphMode={handleManualMorphChange}
        selectedTarget={selectedTarget}
        onJumpSection={handleJumpSection}
      />

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto max-w-[1600px] space-y-8 px-4 pb-24 pt-6 sm:px-6 lg:px-8">
        {/* 1. CINEMATIC HERO COMMAND SECTION */}
        <section
          id="hero"
          className="relative grid grid-cols-1 items-center gap-6 py-6 lg:grid-cols-12 lg:py-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-none border border-[#00f2fe]/35 bg-[#00f2fe]/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#00f2fe]">
              <Radar className="h-3.5 w-3.5 animate-pulse" />
              NASA Kepler Deep-Space Photometry · Live Neural Vetting
            </div>

            <h2 className="mt-4 text-3xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl">
              Autonomous Exoplanet
              <span className="block bg-gradient-to-r from-[#00f2fe] via-sky-300 to-[#a855f7] bg-clip-text text-transparent">
                Transit Mission Control
              </span>
            </h2>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Inspect real Kepler Sector 4 light curves, manipulate real-time flux shaders, and dispatch
              201-bin phase windows to a CUDA-accelerated Hybrid 1D CNN + MLP neural architecture
              paired with our Robovetter-Lite astrophysical validation suite.
            </p>

            {/* Hero Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleJumpSection('sector-map')}
                className="flex items-center gap-2 rounded-none bg-gradient-to-r from-[#00f2fe] to-[#38bdf8] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-glow-cyan transition hover:brightness-110"
              >
                <Telescope className="h-4 w-4" />
                Explore Sector 4 Map
              </button>

              <button
                type="button"
                onClick={() => handleJumpSection('telemetry-lab')}
                className="flex items-center gap-2 rounded-none border border-[#a855f7]/50 bg-[#a855f7]/15 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-purple-200 transition hover:bg-[#a855f7]/25"
              >
                <Cpu className="h-4 w-4" />
                Launch Transit Vetting
              </button>

              <span className="font-mono text-[11px] text-slate-400">
                Tip: Move cursor or click background to lens stardust
              </span>
            </div>
          </motion.div>

          {/* Right Hero Live Target Telemetry Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="glass-panel-cyan rounded-none p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Orbit className="h-4 w-4 text-[#00f2fe]" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-200">
                  Locked Target Telemetry
                </span>
              </div>
              <span className="rounded-none border border-[#00f2fe]/35 bg-[#00f2fe]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#00f2fe]">
                {selectedTarget.koi}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div>
                <h3 className="text-2xl font-bold text-white">{selectedTarget.name}</h3>
                <p className="font-mono text-xs text-slate-400">{selectedTarget.sector}</p>
              </div>
              <span
                className={`rounded-none border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                  selectedTarget.disposition === DISPOSITION.CONFIRMED
                    ? 'border-[#00f2fe]/40 bg-[#00f2fe]/15 text-[#00f2fe]'
                    : selectedTarget.disposition === DISPOSITION.CANDIDATE
                    ? 'border-[#a855f7]/40 bg-[#a855f7]/15 text-purple-300'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {selectedTarget.disposition}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">{selectedTarget.notes}</p>

            <div className="mt-4 grid grid-cols-3 gap-2.5 font-mono">
              <div className="rounded-none border border-slate-800/90 bg-slate-950/70 p-2.5">
                <span className="block text-[9px] uppercase text-slate-500">Teff / Spec</span>
                <span className="text-xs font-bold text-amber-300">
                  {selectedTarget.teff}K · {selectedTarget.spectralType}
                </span>
              </div>
              <div className="rounded-none border border-slate-800/90 bg-slate-950/70 p-2.5">
                <span className="block text-[9px] uppercase text-slate-500">Kepler Mag</span>
                <span className="text-xs font-bold text-white">Kp {selectedTarget.kepmag}</span>
              </div>
              <div className="rounded-none border border-slate-800/90 bg-slate-950/70 p-2.5">
                <span className="block text-[9px] uppercase text-slate-500">Planet Radius</span>
                <span className="text-xs font-bold text-[#00f2fe]">
                  {selectedTarget.planetRadius ? `${selectedTarget.planetRadius} R⊕` : 'EB / N/A'}
                </span>
              </div>
            </div>

            {/* Mission Summary Pill Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
              <span>Sector Catalog: {KEPLER_TARGETS.length} KOIs</span>
              <span className="text-[#00f2fe]">{confirmedCount} Confirmed</span>
              <span className="text-purple-300">{candidateCount} Candidates</span>
              <span className="text-rose-300">{fpCount} False Pos</span>
            </div>
          </motion.div>
        </section>

        {/* Scroll Indicator */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => handleJumpSection('sector-map')}
            className="flex items-center gap-2 rounded-none border border-slate-800 bg-slate-950/70 px-4 py-1.5 font-mono text-[11px] text-slate-400 transition hover:border-[#00f2fe]/40 hover:text-[#00f2fe]"
          >
            <ArrowDown className="h-3.5 w-3.5 animate-bounce text-[#00f2fe]" />
            <span>Scroll to morph particle constellation into Sector 4 Matrix</span>
          </button>
        </div>

        {/* 2. INTERACTIVE CELESTIAL SECTOR MAP (WITH IN-BOX 3D FORMATION ZOOM) */}
        <CelestialSectorMap
          targets={KEPLER_TARGETS}
          selectedTarget={selectedTarget}
          onSelectTarget={handleSelectTarget}
          onJumpTelemetry={() => handleJumpSection('telemetry-lab')}
        />

        {/* 3 & 4. PHASED TRANSIT LIGHT-CURVE TELEMETRY + AUTONOMOUS AI VETTING PANEL */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <TransitLightCurvePanel
              target={selectedTarget}
              telemetrySettings={telemetrySettings}
              onUpdateSettings={setTelemetrySettings}
            />
          </div>
          <div className="xl:col-span-4">
            <AIVettingDrawer
              target={selectedTarget}
              inferenceResult={currentInference}
              isRunning={isRunningInference}
              onRunInference={handleRunInference}
            />
          </div>
        </div>

        {/* Footer Telemetry Signature */}
        <footer className="glass-panel flex flex-col items-center justify-between gap-3 rounded-none px-5 py-4 font-mono text-[11px] text-slate-400 sm:flex-row">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00f2fe]" />
            <span>TRANSITIQ · NASA KEPLER SECTOR 4 TELEMETRY &amp; ROBOVETTER-LITE</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 text-purple-300">
              <Sparkles className="h-3.5 w-3.5" />
              Hybrid 1D CNN + MLP
            </span>
            <span>·</span>
            <span>RA 18h50m–19h55m / Dec +37°–+52°</span>
          </div>
        </footer>
      </main>

      {/* 5. INTEGRATED CASUAL AI CHATBOT COMPANION */}
      <MissionControlChatbot
        selectedTarget={selectedTarget}
        inferenceResult={currentInference}
        telemetrySettings={telemetrySettings}
      />
    </div>
  );
}
