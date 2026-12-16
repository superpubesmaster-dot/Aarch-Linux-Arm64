import { GpuPowerProfile } from '../types/system';

export type GpuSceneId = 'pbr-crystal' | 'compute-vortex' | 'terrain-mesh';
export type RenderResolution = '1080p' | '1440p' | '4k';
export type MsaaLevel = 1 | 4 | 8;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface TriFace {
  a: number;
  b: number;
  c: number;
  baseHue: number;
}

export interface ParticlePoint {
  angle: number;
  radius: number;
  height: number;
  speed: number;
  layer: number;
}

export interface WorkloadMetrics {
  gpuLoadPct: number;
  vramMB: number;
  estimatedFps: number;
  frameTimeMs: number;
  activeGflops: number;
  trianglesPerFrame: number;
}

export function rotatePoint3D(p: Vec3, yaw: number, pitch: number): Vec3 {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = p.y * cosP - z1 * sinP;
  const z2 = p.y * sinP + z1 * cosP;

  return { x: x1, y: y2, z: z2 };
}

export function projectPoint3D(
  p: Vec3,
  width: number,
  height: number,
  fov: number = 420,
  cameraDistance: number = 4.2
): ProjectedPoint | null {
  const depth = p.z + cameraDistance;
  if (depth <= 0.15) return null;
  const scale = fov / depth;
  return {
    x: width / 2 + p.x * scale,
    y: height / 2 - p.y * scale,
    z: depth,
    scale,
  };
}

export function generateSubdividedMesh(subdivisions: number = 2): {
  vertices: Vec3[];
  faces: TriFace[];
} {
  const phi = (1 + Math.sqrt(5)) / 2;
  const baseVerts: Vec3[] = [
    { x: -1, y: phi, z: 0 },
    { x: 1, y: phi, z: 0 },
    { x: -1, y: -phi, z: 0 },
    { x: 1, y: -phi, z: 0 },
    { x: 0, y: -1, z: phi },
    { x: 0, y: 1, z: phi },
    { x: 0, y: -1, z: -phi },
    { x: 0, y: 1, z: -phi },
    { x: phi, y: 0, z: -1 },
    { x: phi, y: 0, z: 1 },
    { x: -phi, y: 0, z: -1 },
    { x: -phi, y: 0, z: 1 },
  ].map(normalizeVec3);

  let faces: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  const vertices = [...baseVerts];
  const midpointCache = new Map<string, number>();

  const getMidpoint = (i1: number, i2: number): number => {
    const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
    const cached = midpointCache.get(key);
    if (cached !== undefined) return cached;
    const v1 = vertices[i1];
    const v2 = vertices[i2];
    const mid = normalizeVec3({
      x: (v1.x + v2.x) / 2,
      y: (v1.y + v2.y) / 2,
      z: (v1.z + v2.z) / 2,
    });
    const idx = vertices.length;
    vertices.push(mid);
    midpointCache.set(key, idx);
    return idx;
  };

  for (let s = 0; s < subdivisions; s++) {
    const nextFaces: [number, number, number][] = [];
    for (const [a, b, c] of faces) {
      const ab = getMidpoint(a, b);
      const bc = getMidpoint(b, c);
      const ca = getMidpoint(c, a);
      nextFaces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = nextFaces;
  }

  return {
    vertices,
    faces: faces.map(([a, b, c], idx) => ({
      a,
      b,
      c,
      baseHue: idx % 2 === 0 ? 210 : 215,
    })),
  };
}

export function normalizeVec3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function generateParticleCloud(count: number = 320): ParticlePoint[] {
  const points: ParticlePoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    points.push({
      angle: i * 2.39996, // golden angle spiral
      radius: 0.35 + Math.sqrt(t) * 1.65,
      height: (t - 0.5) * 1.9,
      speed: 0.6 + (1 - t) * 1.2,
      layer: i % 3,
    });
  }
  return points;
}

export function generateTerrainGrid(gridSize: number = 14): Vec3[][] {
  const rows: Vec3[][] = [];
  const half = (gridSize - 1) / 2;
  for (let z = 0; z < gridSize; z++) {
    const row: Vec3[] = [];
    for (let x = 0; x < gridSize; x++) {
      const nx = (x - half) / half;
      const nz = (z - half) / half;
      row.push({ x: nx * 1.9, y: 0, z: nz * 1.9 });
    }
    rows.push(row);
  }
  return rows;
}

export function calculateWorkloadMetrics(params: {
  scene: GpuSceneId;
  resolution: RenderResolution;
  msaa: MsaaLevel;
  powerProfile: GpuPowerProfile;
  isBenchmarking: boolean;
  isPaused: boolean;
}): WorkloadMetrics {
  if (params.isPaused) {
    return {
      gpuLoadPct: 4,
      vramMB: 420,
      estimatedFps: 0,
      frameTimeMs: 0,
      activeGflops: 0,
      trianglesPerFrame: 0,
    };
  }

  const sceneWeight =
    params.scene === 'pbr-crystal'
      ? { baseLoad: 44, baseVram: 1840, tris: 486000 }
      : params.scene === 'compute-vortex'
      ? { baseLoad: 52, baseVram: 2420, tris: 720000 }
      : { baseLoad: 48, baseVram: 2100, tris: 612000 };

  const resMult =
    params.resolution === '4k' ? 1.55 : params.resolution === '1440p' ? 1.24 : 1.0;
  const msaaMult = params.msaa === 8 ? 1.25 : params.msaa === 4 ? 1.12 : 1.0;
  const benchBoost = params.isBenchmarking ? 18 : 0;

  const profileCeiling =
    params.powerProfile === 'overdrive'
      ? 42100
      : params.powerProfile === 'performance'
      ? 37300
      : 32600;

  const profileSpeedMult =
    params.powerProfile === 'overdrive'
      ? 1.15
      : params.powerProfile === 'performance'
      ? 1.0
      : 0.84;

  const gpuLoadPct = Math.min(
    99,
    Math.round(sceneWeight.baseLoad * resMult * msaaMult + benchBoost)
  );
  const vramMB = Math.round(
    sceneWeight.baseVram * (params.resolution === '4k' ? 1.8 : params.resolution === '1440p' ? 1.35 : 1.0) +
      (params.msaa === 8 ? 780 : params.msaa === 4 ? 360 : 0) +
      (params.isBenchmarking ? 940 : 0)
  );

  const rawFps = (188 * profileSpeedMult) / (resMult * msaaMult * (params.isBenchmarking ? 1.1 : 1.0));
  const estimatedFps = Math.max(30, Math.min(240, Math.round(rawFps)));
  const frameTimeMs = Number((1000 / estimatedFps).toFixed(2));
  const activeGflops = Math.round((profileCeiling * gpuLoadPct) / 100);

  return {
    gpuLoadPct,
    vramMB,
    estimatedFps,
    frameTimeMs,
    activeGflops,
    trianglesPerFrame: Math.round(sceneWeight.tris * resMult),
  };
}
