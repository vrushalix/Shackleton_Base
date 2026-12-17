import { useLayoutEffect, useMemo, useRef } from 'react'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import { regolithTextures, makeTerrainGeometry, makeBoulderGeometry, groundY, rng, FLAT_R, earthTexture } from './textures'
import { MOD } from '../data/habitat'

export function Ground() {
  const geo = useMemo(makeTerrainGeometry, [])
  const tx = useMemo(regolithTextures, [])
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial map={tx.map} bumpMap={tx.bump} bumpScale={0.9} vertexColors color="#ffffff" roughness={1} metalness={0} />
    </mesh>
  )
}

// Boulders scattered over the terrain, bigger and denser away from the base.
export function Boulders() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(makeBoulderGeometry, [])
  const N = 900
  useLayoutEffect(() => {
    const m = ref.current!, r = rng(7), d = new THREE.Object3D(), c = new THREE.Color()
    let k = 0
    while (k < N) {
      const a = r() * Math.PI * 2, dist = 18 + Math.pow(r(), 0.7) * 420
      const x = Math.cos(a) * dist, z = Math.sin(a) * dist
      // keep the construction area clear of large rocks
      const near = dist < 60
      const s = (near ? 0.12 + r() * 0.35 : 0.2 + Math.pow(r(), 3) * 2.8) * (dist > 200 ? 1.6 : 1)
      d.position.set(x, groundY(x, z) + s * 0.15, z)
      d.rotation.set(r() * 3, r() * 6, r() * 3)
      d.scale.set(s * (0.8 + r() * 0.5), s * (0.7 + r() * 0.4), s * (0.8 + r() * 0.5))
      d.updateMatrix(); m.setMatrixAt(k, d.matrix)
      const v = 0.32 + r() * 0.3
      m.setColorAt(k, c.setRGB(v, v, v * 0.99))
      k++
    }
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={ref} args={[geo, undefined, N]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial color="#ffffff" roughness={1} />
    </instancedMesh>
  )
}

// Rover tracks (two parallel tyre ribbons) and disturbed regolith, following polylines.
type Pt = [number, number]
function ribbon(path: Pt[], width: number, gap: number, seed: number): THREE.BufferGeometry {
  const r = rng(seed)
  const pos: number[] = [], idx: number[] = []
  const pts: Pt[] = []
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1]
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 2))
    for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n + (r() - 0.5) * 0.25, az + ((bz - az) * k) / n + (r() - 0.5) * 0.25])
  }
  pts.push(path[path.length - 1])
  for (const side of [-1, 1]) {
    const base = pos.length / 3
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]
      const dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1
      const nx = -dz / l, nz = dx / l
      const cx = p[0] + nx * side * gap / 2, cz = p[1] + nz * side * gap / 2
      for (const e of [-1, 1]) pos.push(cx + nx * e * width / 2, groundY(cx, cz) + 0.03, cz + nz * e * width / 2)
    }
    for (let i = 0; i < pts.length - 1; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx); g.computeVertexNormals()
  return g
}

export const TRACKS: { path: Pt[]; step: number }[] = [
  { path: [[-48, 34], [-30, 30], [-8, 20], [8, 8]], step: 0 },
  { path: [[-30, -26], [-22, -12], [-12, -4], [6, 4]], step: 0 },
  { path: [[8, 8], [24, 14], [40, 8], [62, -34]], step: 9 },
  { path: [[-12, -4], [-34, -34], [-60, -52], [-90, -60]], step: 9 },
  { path: [[20, 14], [34, 26], [56, 38], [74, 40]], step: 9 },
  { path: [[16, -6], [30, -14], [30, -34], [14, -34], [-2, -22]], step: 6 },
  { path: [[-6, 12], [-30, 24], [-48, 34]], step: 3 },
  { path: [[-60, 60], [-70, 30], [-60, 0], [-34, -4]], step: 5 },
]

export function Tracks({ step }: { step: number }) {
  const geos = useMemo(() => TRACKS.map((t, i) => ribbon(t.path, 0.34, 1.3, 30 + i)), [])
  return (
    <group>
      {TRACKS.map((t, i) => t.step <= step && (
        <mesh key={i} geometry={geos[i]} receiveShadow renderOrder={1}>
          <meshStandardMaterial color="#4b4b4a" roughness={1} transparent opacity={0.7} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

// Footprints in front of access points + disturbed regolith around the base.
export function Footprints({ step }: { step: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const N = 220
  const { list, patches } = useMemo(() => {
    const r = rng(19)
    const list: { x: number; z: number; a: number; s: number }[] = []
    const anchors: { x: number; z: number; a: number; s: number; n: number }[] = [
      { x: 20, z: 0, a: 0, s: 1, n: 40 }, { x: 33, z: 0, a: 0, s: 7, n: 30 }, { x: 0, z: 40, a: Math.PI / 2, s: 7, n: 30 },
      { x: -33, z: 0, a: Math.PI, s: 8, n: 26 }, { x: 24, z: 24, a: 0.7, s: 7, n: 24 }, { x: -24, z: 24, a: 2.3, s: 8, n: 24 },
    ]
    for (const an of anchors) {
      for (let i = 0; i < an.n; i++) {
        const dist = 2 + i * 0.55 + r() * 0.2
        const wob = (r() - 0.5) * 0.7 + Math.sin(i * 0.5) * 0.4
        const side = i % 2 ? 1 : -1
        const dx = Math.cos(an.a), dz = Math.sin(an.a)
        list.push({ x: an.x + dx * dist - dz * (wob + side * 0.17), z: an.z + dz * dist + dx * (wob + side * 0.17), a: an.a + (r() - 0.5) * 0.4, s: an.s })
      }
    }
    const patches: { x: number; z: number; s: number; sc: number }[] = []
    for (const m of Object.values(MOD)) patches.push({ x: m.x * 1.04, z: m.z * 1.04, s: m.step, sc: (m.r ?? 4) * 2.1 + 3 })
    return { list, patches }
  }, [])
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D()
    let k = 0
    for (const f of list) {
      if (f.s > step || k >= N) { continue }
      d.position.set(f.x, 0.035, f.z); d.rotation.set(-Math.PI / 2, 0, f.a); d.scale.set(0.14, 0.32, 1); d.updateMatrix()
      m.setMatrixAt(k++, d.matrix)
    }
    d.scale.set(0, 0, 0); d.updateMatrix()
    for (; k < N; k++) m.setMatrixAt(k, d.matrix)
    m.instanceMatrix.needsUpdate = true
  }, [step, list])
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}>
        <circleGeometry args={[1, 10]} />
        <meshStandardMaterial color="#3d3d3c" roughness={1} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </instancedMesh>
      {patches.map((p, i) => p.s <= step && (
        <mesh key={i} position={[p.x, 0.02, p.z]} rotation={[-Math.PI / 2, 0, i]} scale={[p.sc, p.sc * 0.8, 1]} receiveShadow>
          <circleGeometry args={[1, 28]} />
          <meshStandardMaterial color="#5c5c5b" roughness={1} transparent opacity={0.55} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Sky() {
  const tex = useMemo(earthTexture, [])
  return (
    <>
      <color attach="background" args={['#000000']} />
      <Stars radius={1400} depth={200} count={9000} factor={9} saturation={0} fade={false} speed={0} />
      {/* Earth: stylised, decorative. Position/size are not an astronomical computation. */}
      <mesh position={[1300, 560, -1100]} rotation={[0.3, 2.2, 0.2]}>
        <sphereGeometry args={[85, 48, 32]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
    </>
  )
}

export const SUN_DIR = new THREE.Vector3(-0.72, 0.34, 0.6).normalize() // low sun: ~11° elevation, long hard shadows
export { FLAT_R }
