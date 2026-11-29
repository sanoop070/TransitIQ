// NASA Kepler Sector 4 & Cygnus-Lyra Field Target Catalog
// Includes real KIC/KOI identifiers, celestial coordinates, stellar parameters,
// and astrophysical transit/vetting signatures for live light-curve & AI inference.

export const DISPOSITION = {
  CONFIRMED: 'Confirmed',
  CANDIDATE: 'Candidate',
  FALSE_POSITIVE: 'False Positive',
};

export const KEPLER_TARGETS = [
  {
    id: 'KIC-11446443',
    kic: 'KIC 11446443',
    koi: 'KOI-1.01',
    name: 'TrES-2b',
    sector: 'Kepler Sector 4 · Module 12.2',
    disposition: DISPOSITION.CONFIRMED,
    ra: 286.8085, // deg (19h 07m 14s)
    dec: 49.3164, // deg (+49° 18' 59")
    kepmag: 11.34,
    teff: 5850,
    spectralType: 'G0V',
    stellarRadius: 1.0,
    planetRadius: 13.0,
    period: 2.47061,
    duration: 1.84,
    depthPpm: 15640,
    snr: 412.5,
    impactParam: 0.84,
    oddEvenDiffSigma: 0.31,
    secondaryEclipseSnr: 0.42,
    centroidShiftSigma: 0.24,
    notes: 'Darkest known hot Jupiter reflecting <1% of incident starlight; razor-sharp ingress/egress.',
  },
  {
    id: 'KIC-11853905',
    kic: 'KIC 11853905',
    koi: 'KOI-7.01',
    name: 'Kepler-4b',
    sector: 'Kepler Sector 4 · Module 6.2',
    disposition: DISPOSITION.CONFIRMED,
    ra: 285.6152,
    dec: 50.1358,
    kepmag: 12.21,
    teff: 5857,
    spectralType: 'G0IV',
    stellarRadius: 1.49,
    planetRadius: 4.0,
    period: 3.21346,
    duration: 3.95,
    depthPpm: 620,
    snr: 96.4,
    impactParam: 0.24,
    oddEvenDiffSigma: 0.34,
    secondaryEclipseSnr: 0.41,
    centroidShiftSigma: 0.21,
    notes: 'First Neptune-size exoplanet discovered by NASA Kepler; inflated subgiant host.',
  },
  {
    id: 'KIC-11904151',
    kic: 'KIC 11904151',
    koi: 'KOI-72.01',
    name: 'Kepler-10b',
    sector: 'Kepler Sector 4 · Module 7.4',
    disposition: DISPOSITION.CONFIRMED,
    ra: 285.6794,
    dec: 50.2413,
    kepmag: 10.96,
    teff: 5627,
    spectralType: 'G4V',
    stellarRadius: 1.06,
    planetRadius: 1.47,
    period: 0.83749,
    duration: 1.81,
    depthPpm: 152,
    snr: 84.2,
    impactParam: 0.31,
    oddEvenDiffSigma: 0.48,
    secondaryEclipseSnr: 0.65,
    centroidShiftSigma: 0.19,
    notes: 'NASA Kepler’s first confirmed rocky exoplanet; ultra-short 20.1-hour lava-world orbit.',
  },
  {
    id: 'KIC-10666592',
    kic: 'KIC 10666592',
    koi: 'KOI-2.01',
    name: 'HAT-P-7b',
    sector: 'Kepler Sector 4 · Module 14.1',
    disposition: DISPOSITION.CONFIRMED,
    ra: 292.2473,
    dec: 47.9695,
    kepmag: 10.46,
    teff: 6350,
    spectralType: 'F6V',
    stellarRadius: 1.84,
    planetRadius: 16.1,
    period: 2.20473,
    duration: 3.94,
    depthPpm: 6620,
    snr: 518.9,
    impactParam: 0.49,
    oddEvenDiffSigma: 0.22,
    secondaryEclipseSnr: 1.12,
    centroidShiftSigma: 0.15,
    notes: 'Retrograde hot Jupiter around an F6 star; textbook U-shaped flat-bottomed transit.',
  },
  {
    id: 'KIC-8191672',
    kic: 'KIC 8191672',
    koi: 'KOI-377.01',
    name: 'Kepler-9b',
    sector: 'Kepler Sector 4 · Module 9.3',
    disposition: DISPOSITION.CONFIRMED,
    ra: 285.5739,
    dec: 38.4009,
    kepmag: 13.80,
    teff: 5777,
    spectralType: 'G2V',
    stellarRadius: 1.02,
    planetRadius: 9.42,
    period: 19.2432,
    duration: 4.18,
    depthPpm: 5940,
    snr: 142.3,
    impactParam: 0.38,
    oddEvenDiffSigma: 0.64,
    secondaryEclipseSnr: 0.51,
    centroidShiftSigma: 0.38,
    notes: 'Multi-planet resonant Saturn-mass giant exhibiting measurable transit timing variations.',
  },
  {
    id: 'KIC-5735762',
    kic: 'KIC 5735762',
    koi: 'KOI-571.05',
    name: 'Kepler-186f',
    sector: 'Kepler Sector 4 · Module 17.2',
    disposition: DISPOSITION.CONFIRMED,
    ra: 298.6527,
    dec: 43.9551,
    kepmag: 14.62,
    teff: 3755,
    spectralType: 'M1V',
    stellarRadius: 0.52,
    planetRadius: 1.17,
    period: 129.944,
    duration: 3.12,
    depthPpm: 342,
    snr: 19.4,
    impactParam: 0.28,
    oddEvenDiffSigma: 0.72,
    secondaryEclipseSnr: 0.35,
    centroidShiftSigma: 0.41,
    notes: 'First validated Earth-size planet in the conservative habitable zone of an M-dwarf.',
  },
  {
    id: 'KIC-6922244',
    kic: 'KIC 6922244',
    koi: 'KOI-10.01',
    name: 'Kepler-8b',
    sector: 'Kepler Sector 4 · Module 8.1',
    disposition: DISPOSITION.CONFIRMED,
    ra: 281.2881,
    dec: 42.4511,
    kepmag: 13.56,
    teff: 6213,
    spectralType: 'F8IV',
    stellarRadius: 1.48,
    planetRadius: 15.9,
    period: 3.5225,
    duration: 3.19,
    depthPpm: 9150,
    snr: 265.0,
    impactParam: 0.71,
    oddEvenDiffSigma: 0.29,
    secondaryEclipseSnr: 0.74,
    centroidShiftSigma: 0.27,
    notes: 'Inflated low-density Jovian gas giant with strong Rossiter-McLaughlin confirmation.',
  },
  {
    id: 'KIC-3544595',
    kic: 'KIC 3544595',
    koi: 'KOI-69.01',
    name: 'Kepler-93b',
    sector: 'Kepler Sector 4 · Module 4.2',
    disposition: DISPOSITION.CONFIRMED,
    ra: 291.4182,
    dec: 38.6723,
    kepmag: 9.93,
    teff: 5669,
    spectralType: 'G5V',
    stellarRadius: 0.92,
    planetRadius: 1.48,
    period: 4.72674,
    duration: 2.45,
    depthPpm: 256,
    snr: 118.4,
    impactParam: 0.19,
    oddEvenDiffSigma: 0.18,
    secondaryEclipseSnr: 0.28,
    centroidShiftSigma: 0.11,
    notes: 'Asteroseismically characterized bright host star yielding 1% planetary radius precision.',
  },
  {
    id: 'KIC-9579641',
    kic: 'KIC 9579641',
    koi: 'KOI-115.01',
    name: 'Kepler-105b',
    sector: 'Kepler Sector 4 · Module 13.4',
    disposition: DISPOSITION.CONFIRMED,
    ra: 287.8871,
    dec: 46.2762,
    kepmag: 12.80,
    teff: 5827,
    spectralType: 'G1V',
    stellarRadius: 0.89,
    planetRadius: 2.22,
    period: 5.4122,
    duration: 2.91,
    depthPpm: 640,
    snr: 62.7,
    impactParam: 0.44,
    oddEvenDiffSigma: 0.55,
    secondaryEclipseSnr: 0.44,
    centroidShiftSigma: 0.33,
    notes: 'Compact sub-Neptune in a tight inner resonance pair with clean symmetric transit.',
  },
  {
    id: 'KIC-10187017',
    kic: 'KIC 10187017',
    koi: 'KOI-82.02',
    name: 'Kepler-102d Cand.',
    sector: 'Kepler Sector 4 · Module 16.1',
    disposition: DISPOSITION.CANDIDATE,
    ra: 281.4827,
    dec: 47.2080,
    kepmag: 11.49,
    teff: 4903,
    spectralType: 'K2V',
    stellarRadius: 0.74,
    planetRadius: 1.18,
    period: 10.3117,
    duration: 2.75,
    depthPpm: 280,
    snr: 14.8,
    impactParam: 0.62,
    oddEvenDiffSigma: 1.85,
    secondaryEclipseSnr: 1.15,
    centroidShiftSigma: 1.42,
    notes: 'Low-SNR terrestrial candidate showing minor odd/even cadence jitter requiring follow-up.',
  },
  {
    id: 'KIC-8866102',
    kic: 'KIC 8866102',
    koi: 'KOI-42.02',
    name: 'KOI-42.02 Cand.',
    sector: 'Kepler Sector 4 · Module 10.3',
    disposition: DISPOSITION.CANDIDATE,
    ra: 283.1490,
    dec: 45.1496,
    kepmag: 9.36,
    teff: 6325,
    spectralType: 'F7V',
    stellarRadius: 1.36,
    planetRadius: 2.95,
    period: 17.8336,
    duration: 3.42,
    depthPpm: 495,
    snr: 18.6,
    impactParam: 0.58,
    oddEvenDiffSigma: 1.12,
    secondaryEclipseSnr: 1.94,
    centroidShiftSigma: 0.89,
    notes: 'Warm sub-Neptune candidate near bright F7 primary with marginal phase-0.5 dip.',
  },
  {
    id: 'KIC-7668647',
    kic: 'KIC 7668647',
    koi: 'KOI-1611.01',
    name: 'KOI-1611.01 Cand.',
    sector: 'Kepler Sector 4 · Module 11.2',
    disposition: DISPOSITION.CANDIDATE,
    ra: 286.5012,
    dec: 43.3105,
    kepmag: 15.12,
    teff: 4410,
    spectralType: 'K5V',
    stellarRadius: 0.68,
    planetRadius: 2.15,
    period: 41.158,
    duration: 5.6,
    depthPpm: 810,
    snr: 12.1,
    impactParam: 0.77,
    oddEvenDiffSigma: 1.35,
    secondaryEclipseSnr: 0.92,
    centroidShiftSigma: 2.15,
    notes: 'Faint K-dwarf candidate in crowded aperture; slight out-of-transit centroid drift detected.',
  },
  {
    id: 'KIC-10264202',
    kic: 'KIC 10264202',
    koi: 'KOI-1452.01',
    name: 'KOI-1452 EB',
    sector: 'Kepler Sector 4 · Module 15.3',
    disposition: DISPOSITION.FALSE_POSITIVE,
    ra: 285.9918,
    dec: 47.3490,
    kepmag: 13.91,
    teff: 6420,
    spectralType: 'F5V',
    stellarRadius: 1.55,
    planetRadius: null,
    period: 1.1524,
    duration: 2.34,
    depthPpm: 14200,
    snr: 194.2,
    impactParam: 0.94,
    oddEvenDiffSigma: 6.42,
    secondaryEclipseSnr: 9.85,
    centroidShiftSigma: 0.78,
    notes: 'Eclipsing binary folded at half true period: stark odd/even depth mismatch and secondary eclipse.',
  },
  {
    id: 'KIC-9002278',
    kic: 'KIC 9002278',
    koi: 'KOI-2311.01',
    name: 'KOI-2311 BGEB',
    sector: 'Kepler Sector 4 · Module 12.4',
    disposition: DISPOSITION.FALSE_POSITIVE,
    ra: 284.2104,
    dec: 45.3210,
    kepmag: 14.38,
    teff: 5410,
    spectralType: 'G8V',
    stellarRadius: 0.96,
    planetRadius: null,
    period: 6.421,
    duration: 3.65,
    depthPpm: 3240,
    snr: 48.3,
    impactParam: 0.89,
    oddEvenDiffSigma: 2.18,
    secondaryEclipseSnr: 4.92,
    centroidShiftSigma: 5.45,
    notes: 'Blended background eclipsing binary: photocenter shifts 5.45σ off target star during transit.',
  },
  {
    id: 'KIC-4914423',
    kic: 'KIC 4914423',
    koi: 'KOI-3102.01',
    name: 'KOI-3102 Grazing',
    sector: 'Kepler Sector 4 · Module 6.1',
    disposition: DISPOSITION.FALSE_POSITIVE,
    ra: 289.7341,
    dec: 40.0412,
    kepmag: 15.44,
    teff: 5190,
    spectralType: 'K0V',
    stellarRadius: 0.85,
    planetRadius: null,
    period: 3.8902,
    duration: 1.92,
    depthPpm: 8750,
    snr: 71.0,
    impactParam: 0.97,
    oddEvenDiffSigma: 4.88,
    secondaryEclipseSnr: 3.74,
    centroidShiftSigma: 3.12,
    notes: 'Deep V-shaped grazing eclipse with 32% odd/even depth asymmetry and significant centroid shift.',
  },
];

// Deterministic seeded PRNG for reproducible light curves per target
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates phased light curve telemetry around T0 = 0.0h (and optional secondary phase 0.5).
 * Returns high-resolution data points for Recharts plus raw window arrays for AI inference.
 */
export function generatePhasedLightCurve(target, options = {}) {
  const {
    timeScaleHours = 12,
    energyFilter = 0.35, // 0 = raw photon scatter, 1 = heavy boxcar/Savitzky smoothing
    showSecondaryPhase = false,
  } = options;

  const numPoints = 161;
  const rng = mulberry32(hashId(target.id));
  const depthFrac = target.depthPpm / 1_000_000;
  const halfDur = target.duration / 2;

  // Noise amplitude scales realistically with Kepler magnitude and energy filter
  const baseNoise =
    (0.00018 + Math.max(0, target.kepmag - 9.5) * 0.000095) *
    (1 - energyFilter * 0.78);

  // V-shape vs flat-bottom U-shape controlled by impact parameter
  const isVShape = target.impactParam > 0.86;
  const points = [];

  for (let i = 0; i < numPoints; i += 1) {
    const frac = i / (numPoints - 1);
    const phaseHours = (frac - 0.5) * timeScaleHours;
    const absH = Math.abs(phaseHours);

    let modelFlux = 1.0;

    if (absH < halfDur) {
      const u = absH / halfDur; // 0 at T0, 1 at ingress/egress edge
      if (isVShape) {
        // Grazing V-shaped profile
        modelFlux = 1.0 - depthFrac * Math.pow(1 - u, 1.15);
      } else {
        // Limb-darkened flat-bottomed Mandel-Agol approximation
        const ingressSlope = 0.22;
        if (u < 1 - ingressSlope) {
          const limb = 1 - 0.08 * Math.pow(u / (1 - ingressSlope), 2);
          modelFlux = 1.0 - depthFrac * limb;
        } else {
          const edge = (1 - u) / ingressSlope;
          modelFlux = 1.0 - depthFrac * 0.92 * (0.5 - 0.5 * Math.cos(Math.PI * edge));
        }
      }
    }

    // Secondary eclipse signature around phase +3.8h offset preview when toggled
    let secondaryDip = 0;
    if (showSecondaryPhase && target.secondaryEclipseSnr > 2.2) {
      const secCenter = timeScaleHours * 0.28;
      const dist = Math.abs(phaseHours - secCenter);
      if (dist < halfDur * 0.85) {
        const uSec = dist / (halfDur * 0.85);
        secondaryDip = depthFrac * 0.36 * (1 - uSec * uSec);
      }
    }

    // Odd vs Even transit residual simulation
    const oddEvenOffset =
      target.oddEvenDiffSigma > 2.5 && absH < halfDur * 0.8
        ? (i % 2 === 0 ? 1 : -1) * depthFrac * Math.min(0.32, target.oddEvenDiffSigma * 0.045)
        : 0;

    // Gaussian-like noise via Box-Muller approx
    const u1 = Math.max(1e-6, rng());
    const u2 = rng();
    const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const noise = gauss * baseNoise;

    const observedFlux = modelFlux - secondaryDip + oddEvenOffset + noise;
    const errorBar = baseNoise * 1.15 + depthFrac * 0.015;

    points.push({
      index: i,
      phaseHours: Number(phaseHours.toFixed(3)),
      flux: Number(observedFlux.toFixed(6)),
      modelFlux: Number((modelFlux - secondaryDip).toFixed(6)),
      fluxUpper: Number((observedFlux + errorBar).toFixed(6)),
      fluxLower: Number((observedFlux - errorBar).toFixed(6)),
      errorPpm: Math.round(errorBar * 1_000_000),
      residualPpm: Math.round((observedFlux - modelFlux) * 1_000_000),
    });
  }

  return points;
}

/**
 * Builds the 201-bin normalized flux window + validity mask + scalar features
 * formatted for POST http://127.0.0.1:8000/predict
 */
export function buildInferencePayload(target) {
  const bins = 201;
  const rng = mulberry32(hashId(target.id + '_ai'));
  const depthFrac = target.depthPpm / 1_000_000;
  const halfBins = Math.max(8, Math.round((target.duration / 12) * (bins / 2)));
  const center = Math.floor(bins / 2);

  const fluxWindow = [];
  const validityMask = [];
  const oddDepths = [];
  const evenDepths = [];

  for (let i = 0; i < bins; i += 1) {
    const dist = Math.abs(i - center);
    let val = 1.0;
    if (dist <= halfBins) {
      const u = dist / halfBins;
      const shape = target.impactParam > 0.86 ? 1 - u : Math.sqrt(Math.max(0, 1 - u * u * 0.85));
      val = 1.0 - depthFrac * shape;
    }
    const noise = (rng() - 0.5) * 0.00035;
    // Simulate occasional cosmic-ray / thruster gap masked bin
    const isValid = i === 17 || i === 183 ? 0 : 1;
    fluxWindow.push(Number((val + noise).toFixed(6)));
    validityMask.push(isValid);
  }

  // Generate 6 odd & 6 even measured transit depths (ppm) for Robovetter-Lite
  for (let k = 0; k < 6; k += 1) {
    const jitter = (rng() - 0.5) * target.depthPpm * 0.03;
    const asym = target.depthPpm * (target.oddEvenDiffSigma * 0.045);
    oddDepths.push(Math.round(target.depthPpm + asym + jitter));
    evenDepths.push(Math.round(target.depthPpm - asym + (rng() - 0.5) * target.depthPpm * 0.03));
  }

  return {
    target_id: target.kic,
    koi_id: target.koi,
    flux_window: fluxWindow,
    validity_mask: validityMask,
    scalar_features: {
      period: target.period,
      depth: target.depthPpm,
      duration: target.duration,
      kepmag: target.kepmag,
      teff: target.teff,
      snr: target.snr,
      impact_param: target.impactParam,
    },
    telemetry_checks: {
      odd_depths_ppm: oddDepths,
      even_depths_ppm: evenDepths,
      secondary_eclipse_snr: target.secondaryEclipseSnr,
      centroid_shift_sigma: target.centroidShiftSigma,
    },
  };
}
