import * as THREE from 'three'

// Procedural textures (no external files). All neutral grey: lunar regolith has no brown/red tint.
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}
const sm = (t: number) => t * t * (3 - 2 * t)

// periodic fractal value noise on an N×N grid
function fbm(N: number, seed: number, octaves = 7, persist = 0.55): Float32Array {
  const out = new Float32Array(N * N)
  const r = rng(seed)
  let amp = 1, tot = 0
  for (let o = 0; o < octaves; o++) {
    const L = 4 << o
    if (L > N) break
    const g = new Float32Array(L * L)
    for (let i = 0; i < g.length; i++) g[i] = r()
    for (let y = 0; y < N; y++) {
      const fy = (y / N) * L, y0 = Math.floor(fy), ty = sm(fy - y0)
      for (let x = 0; x < N; x++) {
        const fx = (x / N) * L, x0 = Math.floor(fx), tx = sm(fx - x0)
        const a = g[(y0 % L) * L + (x0 % L)], b = g[(y0 % L) * L + ((x0 + 1) % L)]
        const c = g[((y0 + 1) % L) * L + (x0 % L)], d = g[((y0 + 1) % L) * L + ((x0 + 1) % L)]
        out[y * N + x] += amp * ((a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty)
      }
    }
    tot += amp; amp *= persist
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot
  return out
}

function stampCraters(h: Float32Array, N: number, count: number, seed: number) {
  const r = rng(seed)
  for (let c = 0; c < count; c++) {
    const R = 3 + Math.pow(r(), 2.6) * 46
    const cx = r() * N, cy = r() * N
    const depth = 0.05 + R * 0.006
    const ext = Math.ceil(R * 1.4)
    for (let dy = -ext; dy <= ext; dy++) {
      for (let dx = -ext; dx <= ext; dx++) {
        const t = Math.hypot(dx, dy) / R
        if (t > 1.4) continue
        const f = t < 1 ? -depth * (1 - t * t) : depth * 0.45 * Math.pow(1 - (t - 1) / 0.4, 2)
        const x = (((Math.round(cx) + dx) % N) + N) % N, y = (((Math.round(cy) + dy) % N) + N) % N
        h[y * N + x] += f
      }
    }
  }
}

let _reg: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null
export function regolithTextures() {
  if (_reg) return _reg
  const N = 1024
  const h = fbm(N, 11, 8, 0.6)
  stampCraters(h, N, 260, 5)
  const grain = fbm(N, 99, 8, 0.8)
  const mk = (fn: (i: number) => number) => {
    const c = document.createElement('canvas'); c.width = c.height = N
    const ctx = c.getContext('2d')!, img = ctx.createImageData(N, N)
    for (let i = 0; i < N * N; i++) { const v = Math.max(0, Math.min(255, fn(i))); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255 }
    ctx.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace
    return t
  }
  const map = mk(i => 165 + (h[i] - 0.5) * 110 + (grain[i] - 0.5) * 70)
  map.colorSpace = THREE.SRGBColorSpace
  const bump = mk(i => 128 + (h[i] - 0.5) * 520 + (grain[i] - 0.5) * 120)
  _reg = { map, bump }
  return _reg
}

// quilted regolith-bag / fabric cover texture (renders show beige-white quilted tunnel covers)
let _quilt: THREE.CanvasTexture | null = null
export function quiltTexture() {
  if (_quilt) return _quilt
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = '#d6d3cb'; x.fillRect(0, 0, 256, 256)
  const r = rng(3)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const g = x.createRadialGradient(i * 64 + 32, j * 64 + 32, 4, i * 64 + 32, j * 64 + 32, 46)
    const v = 220 + Math.floor(r() * 18)
    g.addColorStop(0, `rgb(${v},${v - 3},${v - 10})`); g.addColorStop(1, 'rgb(168,165,156)')
    x.fillStyle = g; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
  }
  x.strokeStyle = '#8f8c84'; x.lineWidth = 3
  for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, 256); x.stroke(); x.beginPath(); x.moveTo(0, k * 64); x.lineTo(256, k * 64); x.stroke() }
  _quilt = new THREE.CanvasTexture(c)
  _quilt.wrapS = _quilt.wrapT = THREE.RepeatWrapping; _quilt.colorSpace = THREE.SRGBColorSpace; _quilt.anisotropy = 4
  return _quilt
}

// grey regolith-filled bag texture for berms
let _bags: THREE.CanvasTexture | null = null
export function bagTexture() {
  if (_bags) return _bags
  const c = document.createElement('canvas'); c.width = c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = '#6e6e6c'; x.fillRect(0, 0, 256, 256)
  const r = rng(8)
  for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
    const ox = (j % 2) * 32, v = 112 + Math.floor(r() * 40)
    x.fillStyle = `rgb(${v},${v},${v - 2})`
    x.fillRect(i * 64 + ox + 2, j * 32 + 2, 60, 28)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return (_bags = t)
}

// solar-cell grid texture
let _cells: THREE.CanvasTexture | null = null
export function cellTexture() {
  if (_cells) return _cells
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')!
  x.fillStyle = '#16213a'; x.fillRect(0, 0, 128, 128)
  x.strokeStyle = '#6f86b8'; x.lineWidth = 2
  for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, 128); x.stroke(); x.beginPath(); x.moveTo(0, k * 32); x.lineTo(128, k * 32); x.stroke() }
  _cells = new THREE.CanvasTexture(c)
  _cells.wrapS = _cells.wrapT = THREE.RepeatWrapping; _cells.colorSpace = THREE.SRGBColorSpace
  return _cells
}

// stylised Earth (decorative; not a data product)
let _earth: THREE.CanvasTexture | null = null
export function earthTexture() {
  if (_earth) return _earth
  const N = 512
  const land = fbm(N, 21, 6, 0.55), cloud = fbm(N, 77, 6, 0.6)
  const c = document.createElement('canvas'); c.width = N; c.height = N / 2
  const ctx = c.getContext('2d')!, img = ctx.createImageData(N, N / 2)
  for (let y = 0; y < N / 2; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, p = (y * N + x) * 4
    const isLand = land[i] > 0.52
    let r = isLand ? 70 : 20, g = isLand ? 110 : 60, b = isLand ? 60 : 130
    const cl = Math.max(0, (cloud[i] - 0.5) * 3.4)
    r += (240 - r) * cl; g += (240 - g) * cl; b += (245 - b) * cl
    const polar = Math.abs(y / (N / 2) - 0.5) * 2
    if (polar > 0.88) { r = g = b = 235 }
    img.data[p] = r; img.data[p + 1] = g; img.data[p + 2] = b; img.data[p + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  _earth = new THREE.CanvasTexture(c); _earth.colorSpace = THREE.SRGBColorSpace
  return _earth
}

// brushed-metal / panelled hull
let _hull: THREE.CanvasTexture | null = null
export function hullTexture() {
  if (_hull) return _hull
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const x = c.getContext('2d')!
  x.fillStyle = '#b9bab6'; x.fillRect(0, 0, 256, 256)
  const r = rng(4)
  for (let i = 0; i < 700; i++) { const v = 150 + Math.floor(r() * 70); x.fillStyle = `rgba(${v},${v},${v - 4},0.25)`; x.fillRect(r() * 256, r() * 256, 40 + r() * 80, 1) }
  x.strokeStyle = '#6b6c69'; x.lineWidth = 2
  for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 64, 0); x.lineTo(k * 64, 256); x.stroke() }
  x.beginPath(); x.moveTo(0, 128); x.lineTo(256, 128); x.stroke()
  _hull = new THREE.CanvasTexture(c)
  _hull.wrapS = _hull.wrapT = THREE.RepeatWrapping; _hull.colorSpace = THREE.SRGBColorSpace; _hull.anisotropy = 4
  return _hull
}

// ---------------------------------------------------------------- terrain height
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
function vnoise(x: number, y: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y), tx = sm(x - x0), ty = sm(y - y0)
  const a = hash(x0, y0), b = hash(x0 + 1, y0), c = hash(x0, y0 + 1), d = hash(x0 + 1, y0 + 1)
  return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty
}

const BIG: { x: number; z: number; R: number }[] = (() => {
  const r = rng(42), out: { x: number; z: number; R: number }[] = []
  out.push({ x: -190, z: -140, R: 70 }, { x: 230, z: 120, R: 55 }, { x: 40, z: 250, R: 85 }, { x: -260, z: 190, R: 45 })
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = 200 + r() * 1400, R = 18 + r() * 110
    out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, R })
  }
  return out
})()

export const FLAT_R = 95
export function groundY(x: number, z: number): number {
  const d = Math.hypot(x, z)
  const mask = sm(Math.min(1, Math.max(0, (d - FLAT_R) / 80)))
  let h = (vnoise(x / 60, z / 60) - 0.5) * 5 + (vnoise(x / 17, z / 17) - 0.5) * 1.2 + (vnoise(x / 5, z / 5) - 0.5) * 0.25
  h *= mask
  for (const c of BIG) {
    const t = Math.hypot(x - c.x, z - c.z) / c.R
    if (t < 1) h -= c.R * 0.16 * (1 - t * t)
    else if (t < 1.3) h += c.R * 0.045 * Math.pow(1 - (t - 1) / 0.3, 2)
  }
  const far = Math.max(0, d - 500)
  return h - far * far * 0.00035 // stylised horizon fall-off (exaggerated vs the real 1737 km radius)
}

export function makeTerrainGeometry(): THREE.BufferGeometry {
  const NR = 120, NA = 200, RMAX = 3600
  const pos: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = []
  for (let i = 0; i <= NR; i++) {
    const r = RMAX * Math.pow(i / NR, 2.4)
    for (let j = 0; j <= NA; j++) {
      const a = (j / NA) * Math.PI * 2
      const x = r * Math.cos(a), z = r * Math.sin(a)
      pos.push(x, groundY(x, z), z)
      uv.push(x / 32, z / 32)
      const v = 0.82 + 0.28 * (vnoise(x / 40, z / 40) - 0.5) + 0.2 * (vnoise(x / 9, z / 9) - 0.5)
      col.push(v, v, v)
    }
  }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) {
    const a = i * (NA + 1) + j, b = a + 1, c = a + NA + 1, d = c + 1
    idx.push(a, b, c, b, d, c)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function makeBoulderGeometry(): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 2)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const n = 0.72 + 0.5 * hash(Math.round(x * 6) + 31, Math.round(y * 6) + Math.round(z * 6) * 7)
    p.setXYZ(i, x * n, y * n * 0.7, z * n)
  }
  g.computeVertexNormals()
  return g
}

export { rng }
