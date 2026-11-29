import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildColorBuffer,
  buildFormationPositions,
  createGlowTexture,
} from '../utils/formationGeometry';

const PARTICLE_COUNT = 3400;
const DUST_COUNT = 850;

/**
 * Steady Deep-Space Ambient Particle-Morphing Background.
 * Reacts smoothly to scroll progress, HUD preset mode, cursor gravitational lensing, and click shockwaves.
 */
export default function ParticleMorphCanvas({ morphMode = 'planet', scrollProgress = 0 }) {
  const containerRef = useRef(null);
  const morphModeRef = useRef(morphMode);
  const scrollRef = useRef(scrollProgress);
  const targetBufferRef = useRef(null);

  useEffect(() => {
    morphModeRef.current = morphMode;
    targetBufferRef.current = buildFormationPositions(morphMode, PARTICLE_COUNT);
  }, [morphMode]);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      54,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      300
    );
    camera.position.set(0, 2, 54);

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
    renderer.setClearColor(0x07090e, 0);
    container.appendChild(renderer.domElement);

    const glowTex = createGlowTexture();
    const positions = buildFormationPositions(morphModeRef.current, PARTICLE_COUNT);
    targetBufferRef.current = new Float32Array(positions);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const colors = buildColorBuffer(morphModeRef.current, PARTICLE_COUNT);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.72,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    const morphPoints = new THREE.Points(geometry, material);
    scene.add(morphPoints);

    const dustPos = new Float32Array(DUST_COUNT * 3);
    const dustColors = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i += 1) {
      dustPos[i * 3] = (Math.random() - 0.5) * 165;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 115;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 120 - 20;
      const shade = 0.45 + Math.random() * 0.55;
      dustColors[i * 3] = shade * 0.75;
      dustColors[i * 3 + 1] = shade * 0.92;
      dustColors[i * 3 + 2] = shade;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustColors, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.42,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    const pointerWorld = new THREE.Vector3(999, 999, 0);
    const pointerNDC = new THREE.Vector2(0, 0);
    let pointerActive = false;
    let pulseEnergy = 0;
    const pulseOrigin = new THREE.Vector3(0, 0, 0);

    const updatePointerWorld = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const vec = new THREE.Vector3(pointerNDC.x, pointerNDC.y, 0.5);
      vec.unproject(camera);
      const dir = vec.sub(camera.position).normalize();
      if (Math.abs(dir.z) > 1e-4) {
        const distance = -camera.position.z / dir.z;
        pointerWorld.copy(camera.position).add(dir.multiplyScalar(distance));
      }
      pointerActive = true;
    };

    const handlePointerMove = (e) => updatePointerWorld(e.clientX, e.clientY);
    const handlePointerDown = (e) => {
      updatePointerWorld(e.clientX, e.clientY);
      pulseOrigin.copy(pointerWorld);
      pulseEnergy = 1.0;
    };
    const handlePointerLeave = () => {
      pointerActive = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      const posAttr = geometry.getAttribute('position');
      const posArr = posAttr.array;
      const targets = targetBufferRef.current;

      const scrollZoom = scrollRef.current * 14;
      camera.position.z += (54 - scrollZoom - camera.position.z) * 0.05;
      camera.position.x += (pointerNDC.x * 3.5 - camera.position.x) * 0.03;
      camera.position.y += (2 + pointerNDC.y * 2.2 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);

      morphPoints.rotation.y = elapsed * 0.08 + scrollRef.current * 0.85;
      morphPoints.rotation.x = Math.sin(elapsed * 0.14) * 0.06;
      dustPoints.rotation.y = -elapsed * 0.015;
      dustPoints.position.y = scrollRef.current * 8;

      if (pulseEnergy > 0.001) pulseEnergy *= 0.94;
      else pulseEnergy = 0;

      const invMatrix = new THREE.Matrix4().copy(morphPoints.matrixWorld).invert();
      const localPointer = pointerWorld.clone().applyMatrix4(invMatrix);
      const localPulse = pulseOrigin.clone().applyMatrix4(invMatrix);

      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const i3 = i * 3;
        const tx = targets[i3];
        const ty = targets[i3 + 1];
        const tz = targets[i3 + 2];

        const px = posArr[i3];
        const py = posArr[i3 + 1];
        const pz = posArr[i3 + 2];

        const shimmer = Math.sin(elapsed * 1.4 + i * 0.07) * 0.02;
        let ax = (tx - px) * 0.042 + shimmer;
        let ay = (ty - py) * 0.042;
        let az = (tz - pz) * 0.042;

        if (pointerActive) {
          const dx = px - localPointer.x;
          const dy = py - localPointer.y;
          const distSq = dx * dx + dy * dy + 6;
          if (distSq < 190) {
            const force = 18 / distSq;
            ax += (dx * 0.45 - dy * 0.85) * force * 0.18;
            ay += (dy * 0.45 + dx * 0.85) * force * 0.18;
            az += force * 0.14;
          }
        }

        if (pulseEnergy > 0.02) {
          const sx = px - localPulse.x;
          const sy = py - localPulse.y;
          const sz = pz - localPulse.z;
          const sDist = Math.sqrt(sx * sx + sy * sy + sz * sz) + 0.5;
          if (sDist < 28) {
            const wave = (1 - sDist / 28) * pulseEnergy * 1.4;
            ax += (sx / sDist) * wave;
            ay += (sy / sDist) * wave;
            az += (sz / sDist) * wave;
          }
        }

        velocities[i3] = velocities[i3] * 0.82 + ax;
        velocities[i3 + 1] = velocities[i3 + 1] * 0.82 + ay;
        velocities[i3 + 2] = velocities[i3 + 2] * 0.82 + az;

        posArr[i3] += velocities[i3];
        posArr[i3 + 1] += velocities[i3 + 1];
        posArr[i3 + 2] += velocities[i3 + 2];
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      geometry.dispose();
      material.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#07090e]">
      <div
        className="absolute -top-40 -left-32 h-[540px] w-[540px] opacity-30 blur-[140px]"
        style={{
          background: 'radial-gradient(circle, rgba(0,242,254,0.28) 0%, rgba(7,9,14,0) 72%)',
        }}
      />
      <div
        className="absolute top-1/4 -right-40 h-[620px] w-[620px] opacity-25 blur-[150px]"
        style={{
          background: 'radial-gradient(circle, rgba(168,85,247,0.34) 0%, rgba(7,9,14,0) 70%)',
        }}
      />
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, transparent 35%, rgba(7, 9, 14, 0.78) 100%)',
        }}
      />
    </div>
  );
}
