import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  Eye,
  Move3d,
  Orbit,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { DISPOSITION } from '../data/keplerCatalog';
import {
  buildColorBuffer,
  buildFormationPositions,
  createGlowTexture,
} from '../utils/formationGeometry';

const STAGE_PARTICLES = 2800;

/**
 * Embedded Interactive 3D Planetary & Stellar System Formation Canvas + Target Dossier.
 * Renders directly inside the Kepler Sector 4 box when a target star is clicked.
 */
export default function TargetFormationViewport({
  target,
  onBackToMap,
  onJumpTelemetry,
}) {
  const mountRef = useRef(null);
  const targetRef = useRef(target);
  const [viewPerspective, setViewPerspective] = useState('orbit');
  const viewPerspRef = useRef(viewPerspective);
  const targetPosRef = useRef(null);
  const targetColRef = useRef(null);
  const orbitRef = useRef({ yaw: 0.18, pitch: 0.12, zoom: 42 });

  useEffect(() => {
    targetRef.current = target;
    targetPosRef.current = buildFormationPositions(
      'target-system',
      STAGE_PARTICLES,
      target,
      viewPerspRef.current
    );
    targetColRef.current = buildColorBuffer('target-system', STAGE_PARTICLES, target);
  }, [target]);

  useEffect(() => {
    viewPerspRef.current = viewPerspective;
    targetPosRef.current = buildFormationPositions(
      'target-system',
      STAGE_PARTICLES,
      targetRef.current,
      viewPerspective
    );
  }, [viewPerspective]);

  const resetCamera = () => {
    orbitRef.current = { yaw: 0.18, pitch: 0.12, zoom: 42 };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      250
    );
    // Start slightly zoomed out then zoom smoothly in on mount for cinematic arrival
    camera.position.set(0, 1.5, 68);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x04060b, 0.98);
    container.appendChild(renderer.domElement);

    const glowTex = createGlowTexture();
    const positions = buildFormationPositions(
      'target-system',
      STAGE_PARTICLES,
      targetRef.current,
      viewPerspRef.current
    );
    targetPosRef.current = new Float32Array(positions);
    const colors = buildColorBuffer('target-system', STAGE_PARTICLES, targetRef.current);
    targetColRef.current = new Float32Array(colors);
    const velocities = new Float32Array(STAGE_PARTICLES * 3);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.94,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    const pointerWorld = new THREE.Vector3(999, 999, 0);
    let pointerInside = false;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let pulseEnergy = 0;
    const pulseOrigin = new THREE.Vector3(0, 0, 0);

    const projectPointer = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
      const vec = new THREE.Vector3(ndcX, ndcY, 0.5);
      vec.unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      if (Math.abs(dir.z) > 1e-4) {
        const dist = -camera.position.z / dir.z;
        pointerWorld.copy(camera.position).add(dir.multiplyScalar(dist));
      }
      pointerInside = true;
    };

    const onPointerDown = (e) => {
      projectPointer(e.clientX, e.clientY);
      pulseOrigin.copy(pointerWorld);
      pulseEnergy = 1.0;
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      projectPointer(e.clientX, e.clientY);
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        orbitRef.current.yaw += dx * 0.008;
        orbitRef.current.pitch = Math.max(
          -1.1,
          Math.min(1.1, orbitRef.current.pitch + dy * 0.007)
        );
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onPointerLeave = () => {
      pointerInside = false;
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      orbitRef.current.zoom = Math.max(
        20,
        Math.min(68, orbitRef.current.zoom + e.deltaY * 0.03)
      );
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const posAttr = geometry.getAttribute('position');
      const colAttr = geometry.getAttribute('color');
      const posArr = posAttr.array;
      const colArr = colAttr.array;
      const targets = targetPosRef.current;
      const targetCols = targetColRef.current;

      camera.position.z += (orbitRef.current.zoom - camera.position.z) * 0.08;
      camera.lookAt(0, 0, 0);

      points.rotation.y = elapsed * 0.16 + orbitRef.current.yaw;
      points.rotation.x = orbitRef.current.pitch + Math.sin(elapsed * 0.25) * 0.04;

      if (pulseEnergy > 0.001) pulseEnergy *= 0.93;
      else pulseEnergy = 0;

      const invMatrix = new THREE.Matrix4().copy(points.matrixWorld).invert();
      const localPointer = pointerWorld.clone().applyMatrix4(invMatrix);
      const localPulse = pulseOrigin.clone().applyMatrix4(invMatrix);

      for (let i = 0; i < STAGE_PARTICLES; i += 1) {
        const i3 = i * 3;
        const tx = targets[i3];
        const ty = targets[i3 + 1];
        const tz = targets[i3 + 2];

        const px = posArr[i3];
        const py = posArr[i3 + 1];
        const pz = posArr[i3 + 2];

        const shimmer = Math.sin(elapsed * 1.8 + i * 0.09) * 0.025;
        let ax = (tx - px) * 0.06 + shimmer;
        let ay = (ty - py) * 0.06;
        let az = (tz - pz) * 0.06;

        if (pointerInside) {
          const dx = px - localPointer.x;
          const dy = py - localPointer.y;
          const distSq = dx * dx + dy * dy + 4.5;
          if (distSq < 150) {
            const force = 16 / distSq;
            ax += (dx * 0.4 - dy * 0.85) * force * 0.22;
            ay += (dy * 0.4 + dx * 0.85) * force * 0.22;
            az += force * 0.16;
          }
        }

        if (pulseEnergy > 0.02) {
          const sx = px - localPulse.x;
          const sy = py - localPulse.y;
          const sz = pz - localPulse.z;
          const sDist = Math.sqrt(sx * sx + sy * sy + sz * sz) + 0.5;
          if (sDist < 24) {
            const wave = (1 - sDist / 24) * pulseEnergy * 1.65;
            ax += (sx / sDist) * wave;
            ay += (sy / sDist) * wave;
            az += (sz / sDist) * wave;
          }
        }

        velocities[i3] = velocities[i3] * 0.78 + ax;
        velocities[i3 + 1] = velocities[i3 + 1] * 0.78 + ay;
        velocities[i3 + 2] = velocities[i3 + 2] * 0.78 + az;

        posArr[i3] += velocities[i3];
        posArr[i3 + 1] += velocities[i3 + 1];
        posArr[i3 + 2] += velocities[i3 + 2];

        colArr[i3] += (targetCols[i3] - colArr[i3]) * 0.07;
        colArr[i3 + 1] += (targetCols[i3 + 1] - colArr[i3 + 1]) * 0.07;
        colArr[i3 + 2] += (targetCols[i3 + 2] - colArr[i3 + 2]) * 0.07;
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      geometry.dispose();
      material.dispose();
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const formationLabel =
    target.disposition === DISPOSITION.FALSE_POSITIVE
      ? 'Eclipsing Binary Roche-Bridge Formation'
      : target.id === 'KIC-10666592'
      ? 'Retrograde Hot-Jupiter Inclined Ring'
      : target.id === 'KIC-11904151'
      ? 'Ultra-Short-Period Lava Tidal Formation'
      : target.id === 'KIC-5735762'
      ? 'M-Dwarf Habitable Zone System'
      : 'Coherent Star–Planet Orbital Ring';

  return (
    <div className="space-y-4">
      {/* Formation Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-slate-800/90 bg-slate-950/75 p-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToMap}
            className="flex items-center gap-1.5 rounded-none border border-[#00f2fe]/55 bg-[#00f2fe]/15 px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#00f2fe] transition hover:bg-[#00f2fe]/25"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sector 4 Map
          </button>

          <div className="flex items-center gap-2 font-mono text-xs">
            <Move3d className="h-4 w-4 text-[#a855f7]" />
            <span className="font-bold text-white">{target.name}</span>
            <span className="text-slate-400">· {formationLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewPerspective('orbit')}
            className={`flex items-center gap-1.5 rounded-none border px-2.5 py-1 font-mono text-[11px] transition ${
              viewPerspective === 'orbit'
                ? 'border-[#00f2fe]/60 bg-[#00f2fe]/20 text-[#00f2fe]'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Orbit className="h-3.5 w-3.5" />
            Orbital View
          </button>

          <button
            type="button"
            onClick={() => setViewPerspective('transit')}
            className={`flex items-center gap-1.5 rounded-none border px-2.5 py-1 font-mono text-[11px] transition ${
              viewPerspective === 'transit'
                ? 'border-[#a855f7]/60 bg-[#a855f7]/20 text-purple-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-600'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Transit Alignment
          </button>

          <button
            type="button"
            onClick={resetCamera}
            className="flex items-center gap-1 rounded-none border border-slate-700/80 bg-slate-900/70 px-2.5 py-1 font-mono text-[11px] text-slate-300 transition hover:border-[#00f2fe]/50 hover:text-[#00f2fe]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Split: Interactive 3D Canvas + Target Astrophysical Dossier */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 3D Interactive Three.js Viewport */}
        <div className="relative h-[340px] border border-[#00f2fe]/35 bg-[#04060b] sm:h-[400px] lg:col-span-8">
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            aria-label={`Interactive 3D formation for ${target.name}`}
          />

          <div className="pointer-events-none absolute left-3 top-3 border border-slate-800/90 bg-[#07090e]/85 px-3 py-1.5 font-mono text-[10px] backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-[#00f2fe]">
              <Sparkles className="h-3 w-3" />
              <span>DRAG TO ROTATE · SCROLL TO ZOOM · CLICK TO PULSE</span>
            </div>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 border border-slate-800/90 bg-[#07090e]/85 px-3 py-1.5 font-mono text-[10px] text-slate-300 backdrop-blur-md">
            {target.kic} · {target.koi} · RA {target.ra.toFixed(3)}° · DEC +{target.dec.toFixed(3)}°
          </div>
        </div>

        {/* Detailed Target Telemetry Dossier */}
        <div className="flex flex-col justify-between border border-slate-800/90 bg-slate-950/80 p-4 lg:col-span-4">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#00f2fe]">
                  {target.kic} · {target.koi}
                </p>
                <h3 className="mt-0.5 text-xl font-bold text-white">{target.name}</h3>
                <p className="font-mono text-[10px] text-slate-400">{target.sector}</p>
              </div>
              <span
                className={`rounded-none border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  target.disposition === DISPOSITION.CONFIRMED
                    ? 'border-[#00f2fe]/50 bg-[#00f2fe]/15 text-[#00f2fe]'
                    : target.disposition === DISPOSITION.CANDIDATE
                    ? 'border-[#a855f7]/50 bg-[#a855f7]/15 text-purple-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                }`}
              >
                {target.disposition}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">{target.notes}</p>

            <div className="mt-4 grid grid-cols-2 gap-2 font-mono text-[11px]">
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Orbital Period</span>
                <span className="font-bold text-[#00f2fe]">{target.period.toFixed(4)} d</span>
              </div>
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Transit Depth</span>
                <span className="font-bold text-purple-300">{target.depthPpm.toLocaleString()} ppm</span>
              </div>
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Duration</span>
                <span className="font-bold text-white">{target.duration.toFixed(2)} hr</span>
              </div>
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Planet Radius</span>
                <span className="font-bold text-emerald-300">
                  {target.planetRadius ? `${target.planetRadius} R⊕` : 'EB / N/A'}
                </span>
              </div>
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Host Teff / Spec</span>
                <span className="font-bold text-amber-300">
                  {target.teff}K · {target.spectralType}
                </span>
              </div>
              <div className="border border-slate-800 bg-slate-900/65 p-2">
                <span className="block text-[9px] uppercase text-slate-500">Transit SNR</span>
                <span className="font-bold text-white">{target.snr.toFixed(1)} σ</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onJumpTelemetry}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-none border border-[#a855f7]/55 bg-[#a855f7]/15 px-3 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-purple-200 transition hover:bg-[#a855f7]/25"
          >
            <ArrowDown className="h-3.5 w-3.5" />
            Inspect Light Curve &amp; AI Vetting
          </button>
        </div>
      </div>
    </div>
  );
}
