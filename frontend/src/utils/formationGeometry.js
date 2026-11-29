import * as THREE from 'three';
import { DISPOSITION } from '../data/keplerCatalog';

export function clampUnit(v) {
  return Math.max(-1, Math.min(1, v));
}

export function createGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.24, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function hashTarget(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getTargetSpectralColors(target) {
  if (!target) {
    return [
      new THREE.Color('#00f2fe'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#a855f7'),
      new THREE.Color('#c084fc'),
    ];
  }

  let starCore = new THREE.Color('#fde047');
  let starCorona = new THREE.Color('#38bdf8');
  if (target.teff < 4500) {
    starCore = new THREE.Color('#fb7185');
    starCorona = new THREE.Color('#f97316');
  } else if (target.teff > 6100) {
    starCore = new THREE.Color('#e0f2fe');
    starCorona = new THREE.Color('#00f2fe');
  } else {
    starCore = new THREE.Color('#fef08a');
    starCorona = new THREE.Color('#38bdf8');
  }

  let planetAccent = new THREE.Color('#00f2fe');
  let ringAccent = new THREE.Color('#a855f7');

  if (target.disposition === DISPOSITION.FALSE_POSITIVE) {
    planetAccent = new THREE.Color('#f43f5e');
    ringAccent = new THREE.Color('#fb7185');
  } else if (target.disposition === DISPOSITION.CANDIDATE) {
    planetAccent = new THREE.Color('#a855f7');
    ringAccent = new THREE.Color('#38bdf8');
  } else if (target.id === 'KIC-11904151') {
    planetAccent = new THREE.Color('#fb923c');
    ringAccent = new THREE.Color('#facc15');
  } else if (target.id === 'KIC-5735762') {
    planetAccent = new THREE.Color('#10b981');
    ringAccent = new THREE.Color('#00f2fe');
  }

  return [starCore, starCorona, planetAccent, ringAccent];
}

export function buildFormationPositions(mode, count, target = null, viewPerspective = 'orbit') {
  const arr = new Float32Array(count * 3);
  const seedOffset = target ? (hashTarget(target.id) % 100) * 0.0628 : 0;

  if (mode === 'target-system' && target) {
    const isBinaryFP = target.disposition === DISPOSITION.FALSE_POSITIVE;
    const isRetrograde = target.id === 'KIC-10666592';
    const isHotJupiter = (target.planetRadius || 0) >= 8;
    const isMoltenRock = target.id === 'KIC-11904151';

    const starRadius = Math.max(6.2, Math.min(11.8, (target.stellarRadius || 1.0) * 7.4));
    const planetOrbitR = isHotJupiter
      ? 18.5
      : Math.min(26, 15.0 + Math.log10(Math.max(1, target.period)) * 5.8);
    const planetRadius = isBinaryFP
      ? 5.0
      : Math.max(2.2, Math.min(6.2, ((target.planetRadius || 2.2) / 14) * 5.0 + 1.9));
    const tilt =
      viewPerspective === 'transit'
        ? 0.06
        : isRetrograde
        ? -0.68
        : 0.24 + (target.impactParam || 0.4) * 0.25;

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;

      if (isBinaryFP) {
        if (i < count * 0.44) {
          const localTotal = Math.max(1, Math.floor(count * 0.44));
          const cosPhi = clampUnit(1 - 2 * ((i + 0.5) / localTotal));
          const phi = Math.acos(cosPhi);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = starRadius * 0.85;
          arr[i3] = r * Math.sin(phi) * Math.cos(theta) - 9.0;
          arr[i3 + 1] = r * Math.cos(phi);
          arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        } else if (i < count * 0.74) {
          const idx = i - Math.floor(count * 0.44);
          const localTotal = Math.max(1, Math.floor(count * 0.3));
          const cosPhi = clampUnit(1 - 2 * ((idx + 0.5) / localTotal));
          const phi = Math.acos(cosPhi);
          const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
          const r = starRadius * 0.56;
          arr[i3] = r * Math.sin(phi) * Math.cos(theta) + 10.5;
          arr[i3 + 1] = r * Math.cos(phi) + (viewPerspective === 'transit' ? 0.5 : 1.8);
          arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 2.0;
        } else {
          const idx = i - Math.floor(count * 0.74);
          const norm = idx / Math.max(1, count * 0.26);
          const angle = norm * Math.PI * 16 + seedOffset;
          const bridgeX = -9.0 + norm * 19.5;
          const spiralR = Math.sin(norm * Math.PI) * 3.8 + (idx % 3) * 0.75;
          arr[i3] = bridgeX;
          arr[i3 + 1] = Math.sin(angle) * spiralR;
          arr[i3 + 2] = Math.cos(angle) * spiralR;
        }
      } else if (i < count * 0.46) {
        const localTotal = Math.max(1, Math.floor(count * 0.46));
        const cosPhi = clampUnit(1 - 2 * ((i + 0.5) / localTotal));
        const phi = Math.acos(cosPhi);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const flare = i % 11 === 0 ? 1.16 : 1.0;
        const r = starRadius * flare;
        const starOffsetX = viewPerspective === 'transit' ? 0 : -6.5;
        arr[i3] = r * Math.sin(phi) * Math.cos(theta) + starOffsetX;
        arr[i3 + 1] = r * Math.cos(phi);
        arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      } else if (i < count * 0.7) {
        const idx = i - Math.floor(count * 0.46);
        const localTotal = Math.max(1, Math.floor(count * 0.24));
        const cosPhi = clampUnit(1 - 2 * ((idx + 0.5) / localTotal));
        const phi = Math.acos(cosPhi);
        const theta = Math.PI * (1 + Math.sqrt(5)) * idx;
        const band = Math.sin(phi * 10) * (isHotJupiter ? 0.28 : 0.12);
        const r = planetRadius + band;
        const px =
          viewPerspective === 'transit'
            ? -1.2
            : Math.cos(seedOffset) * planetOrbitR * 0.65 + 6.5;
        const py =
          viewPerspective === 'transit'
            ? (target.impactParam - 0.5) * 3.5
            : Math.sin(seedOffset) * 2.2;
        const pz =
          viewPerspective === 'transit'
            ? 14.5
            : Math.sin(seedOffset) * planetOrbitR * 0.4 + 5.5;
        arr[i3] = r * Math.sin(phi) * Math.cos(theta) + px;
        arr[i3 + 1] = r * Math.cos(phi) + py;
        arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta) + pz;
      } else {
        const idx = i - Math.floor(count * 0.7);
        const norm = idx / Math.max(1, count * 0.3);
        const angle = norm * Math.PI * 26;
        const ringBand = idx % 2 === 0 ? planetOrbitR : planetOrbitR + 3.0;
        const x = Math.cos(angle) * ringBand - (viewPerspective === 'transit' ? 0 : 3.2);
        const y = Math.sin(angle * (isMoltenRock ? 5 : 2)) * (isMoltenRock ? 1.4 : 0.4);
        const z = Math.sin(angle) * ringBand;

        const ry = y * Math.cos(tilt) - z * Math.sin(tilt);
        const rz = y * Math.sin(tilt) + z * Math.cos(tilt);
        arr[i3] = x;
        arr[i3 + 1] = ry;
        arr[i3 + 2] = rz;
      }
    }
    return arr;
  }

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const t = i / count;

    if (mode === 'planet') {
      if (i < count * 0.56) {
        const localTotal = Math.max(1, Math.floor(count * 0.56));
        const cosPhi = clampUnit(1 - 2 * ((i + 0.5) / localTotal));
        const phi = Math.acos(cosPhi);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 13.5 + Math.sin(phi * 9) * 0.35;
        arr[i3] = r * Math.sin(phi) * Math.cos(theta) + 8;
        arr[i3 + 1] = r * Math.cos(phi) + 1.5;
        arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      } else {
        const ringIdx = i - Math.floor(count * 0.56);
        const ringNorm = ringIdx / Math.max(1, count * 0.44);
        const angle = ringNorm * Math.PI * 38;
        const band = ringIdx % 3;
        const radius =
          band === 0
            ? 18.5 + ringNorm * 4.5
            : band === 1
            ? 24.5 + Math.sin(angle * 3) * 1.4
            : 29 + ringNorm * 6;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = Math.sin(angle * 5) * 0.45 + (band === 2 ? ((i % 7) - 3) * 0.25 : 0);

        const tilt = 0.42;
        const ry = y * Math.cos(tilt) - z * Math.sin(tilt);
        const rz = y * Math.sin(tilt) + z * Math.cos(tilt);
        arr[i3] = x + 8;
        arr[i3 + 1] = ry + 1.5;
        arr[i3 + 2] = rz;
      }
    } else if (mode === 'transit') {
      if (i < count * 0.62) {
        const localTotal = Math.max(1, Math.floor(count * 0.62));
        const cosPhi = clampUnit(1 - 2 * ((i + 0.5) / localTotal));
        const phi = Math.acos(cosPhi);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const r = 15 + (i % 7 === 0 ? (i % 5) * 0.9 : 0);
        arr[i3] = r * Math.sin(phi) * Math.cos(theta);
        arr[i3 + 1] = r * Math.cos(phi);
        arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      } else if (i < count * 0.78) {
        const localIdx = i - Math.floor(count * 0.62);
        const totalP = Math.max(1, Math.floor(count * 0.16));
        const cosPhi = clampUnit(1 - 2 * ((localIdx + 0.5) / totalP));
        const phi = Math.acos(cosPhi);
        const theta = Math.PI * (1 + Math.sqrt(5)) * localIdx;
        const r = 4.4;
        arr[i3] = r * Math.sin(phi) * Math.cos(theta) - 2.5;
        arr[i3 + 1] = r * Math.cos(phi) - 1.2;
        arr[i3 + 2] = r * Math.sin(phi) * Math.sin(theta) + 17;
      } else {
        const angle = t * Math.PI * 24;
        const r = 24 + Math.sin(angle * 2) * 1.6;
        arr[i3] = Math.cos(angle) * r;
        arr[i3 + 1] = Math.sin(angle * 3) * 1.2;
        arr[i3 + 2] = Math.sin(angle) * r;
      }
    } else if (mode === 'constellation') {
      const cluster = i % 16;
      const gx = ((cluster % 4) - 1.5) * 13.5;
      const gy = (Math.floor(cluster / 4) - 1.5) * 9.5;
      const angle = t * Math.PI * 18;
      const spread = 2.6 + (i % 5) * 0.65;
      arr[i3] = gx + Math.cos(angle) * spread;
      arr[i3 + 1] = gy + Math.sin(angle * 1.3) * spread;
      arr[i3 + 2] = Math.sin(cluster * 1.7 + angle) * 6.5;
    } else {
      const arm = i % 3;
      const radius = 6 + Math.pow(t, 0.72) * 44;
      const spin = radius * 0.16 + (arm * Math.PI * 2) / 3;
      arr[i3] = Math.cos(spin) * radius + ((i % 11) - 5) * 0.45;
      arr[i3 + 1] = ((i % 19) - 9) * 0.85 * (1 - t * 0.45);
      arr[i3 + 2] = Math.sin(spin) * radius + ((i % 13) - 6) * 0.45;
    }
  }

  return arr;
}

export function buildColorBuffer(mode, count, target = null) {
  const colors = new Float32Array(count * 3);
  const palette =
    mode === 'target-system' && target
      ? getTargetSpectralColors(target)
      : [
          new THREE.Color('#00f2fe'),
          new THREE.Color('#38bdf8'),
          new THREE.Color('#a855f7'),
          new THREE.Color('#c084fc'),
          new THREE.Color('#f472b6'),
          new THREE.Color('#fbbf24'),
        ];

  for (let i = 0; i < count; i += 1) {
    let c;
    if (mode === 'target-system' && target) {
      if (i < count * 0.46) {
        c = i % 3 === 0 ? palette[1] : palette[0];
      } else if (i < count * 0.72) {
        c = palette[2];
      } else {
        c = palette[3] || palette[2];
      }
    } else {
      c = palette[i % palette.length];
    }
    const jitter = 0.86 + (i % 7) * 0.03;
    colors[i * 3] = Math.min(1, c.r * jitter);
    colors[i * 3 + 1] = Math.min(1, c.g * jitter);
    colors[i * 3 + 2] = Math.min(1, c.b * jitter);
  }
  return colors;
}
