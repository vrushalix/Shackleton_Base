import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, PointerLockControls, Line } from '@react-three/drei'
import * as THREE from 'three'
import { modsAt, tunnelsAt, extentAt, TGEO, type Mod } from '../data/habitat'
import { ModuleView, TunnelView } from './Modules'
import { Exterior } from './Exterior'
import { Ground, Boulders, Tracks, Footprints, Sky, SUN_DIR } from './Terrain'
import { Player } from './Player'

export type ViewMode = 'walk' | 'external' | 'topdown' | 'exploded' | 'plan' | 'connections'

function camFor(mode: ViewMode, step: number) {
  const e = extentAt(step)
  const big = step >= 9
  const cx = big ? -4 : e.cx, cz = big ? 2 : e.cz
  const r = big ? Math.max(e.r, 60) : Math.max(e.r, 22)
  switch (mode) {
    case 'topdown': return { pos: [cx, r * 2.3, cz + 0.01] as [number, number, number], target: [cx, 0, cz] as [number, number, number] }
    case 'exploded': return { pos: [cx + r * 1.7, r * 1.25, cz + r * 2.0] as [number, number, number], target: [cx, 2, cz] as [number, number, number] }
    case 'connections': return { pos: [cx, r * 2.1, cz + r * 0.5] as [number, number, number], target: [cx, 0, cz] as [number, number, number] }
    default: return { pos: [cx + r * 1.15, r * 0.7, cz + r * 1.45] as [number, number, number], target: [cx, 1, cz] as [number, number, number] }
  }
}

function CameraRig({ mode, step }: { mode: ViewMode; step: number }) {
  const { camera } = useThree()
  const controls = useRef<any>(null)
  const goal = useRef(camFor('external', step))
  useEffect(() => {
    if (mode === 'walk' || mode === 'plan') return
    goal.current = camFor(mode, step)
    camera.up.set(0, 1, 0)
  }, [mode, step, camera])
  useFrame(() => {
    if (mode === 'walk' || mode === 'plan' || !controls.current) return
    const g = goal.current
    camera.position.lerp(new THREE.Vector3(...g.pos), 0.06)
    controls.current.target.lerp(new THREE.Vector3(...g.target), 0.06)
    controls.current.update()
  })
  if (mode === 'walk' || mode === 'plan') return null
  return <OrbitControls ref={controls} makeDefault maxPolarAngle={mode === 'topdown' ? Math.PI : Math.PI / 2.02} minDistance={4} maxDistance={500} enableDamping dampingFactor={0.1} onStart={() => { goal.current = { pos: camera.position.toArray() as any, target: controls.current.target.toArray() as any } }} />
}

// Centre-of-screen raycast used in walkthrough mode
function Interactor({ active, rootRef, onEq, onHover }: { active: boolean; rootRef: React.RefObject<THREE.Group | null>; onEq: (id: string) => void; onHover: (label: string | null) => void }) {
  const { camera, gl } = useThree()
  const ray = useMemo(() => new THREE.Raycaster(), [])
  const hover = useRef<string | null>(null)
  const t = useRef(0)
  const pick = () => {
    if (!rootRef.current) return null
    ray.setFromCamera(new THREE.Vector2(0, 0), camera)
    ray.far = 5
    const hits = ray.intersectObjects(rootRef.current.children, true)
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object
      while (o) { if (o.userData?.eqId) return o.userData.eqId as string; o = o.parent }
      if (h.object.type === 'Mesh' && (h.object as THREE.Mesh).material && !(h.object as THREE.Mesh).userData.passive) return null
    }
    return null
  }
  useEffect(() => {
    if (!active) return
    const down = () => { if (document.pointerLockElement) { const id = pick(); if (id) onEq(id) } }
    gl.domElement.addEventListener('pointerdown', down)
    return () => gl.domElement.removeEventListener('pointerdown', down)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
  useFrame((_, dt) => {
    if (!active) return
    t.current += dt
    if (t.current < 0.12) return
    t.current = 0
    const id = pick()
    if (id !== hover.current) { hover.current = id; onHover(id) }
  })
  return null
}

// A fixed pool of interior lights that follows the viewer (constant light count => no shader recompiles).
function LightPool({ active, step }: { active: boolean; step: number }) {
  const { camera } = useThree()
  const refs = useRef<(THREE.PointLight | null)[]>([])
  const anchors = useMemo(() => {
    const a: { x: number; z: number }[] = modsAt(step).map(m => ({ x: m.x, z: m.z }))
    for (const t of tunnelsAt(step)) { const g = TGEO[t.id]; a.push({ x: g.mx, z: g.mz }); if (g.len > 12) { a.push({ x: g.pa.x + (g.pb.x - g.pa.x) * 0.25, z: g.pa.z + (g.pb.z - g.pa.z) * 0.25 }, { x: g.pa.x + (g.pb.x - g.pa.x) * 0.75, z: g.pa.z + (g.pb.z - g.pa.z) * 0.75 }) } }
    return a
  }, [step])
  useFrame(() => {
    const p = camera.position
    const sorted = active ? [...anchors].sort((u, v) => (u.x - p.x) ** 2 + (u.z - p.z) ** 2 - ((v.x - p.x) ** 2 + (v.z - p.z) ** 2)) : []
    refs.current.forEach((l, i) => {
      if (!l) return
      const a = sorted[i]
      if (a) { l.position.set(a.x, 2.4, a.z); l.intensity = 4.5 } else l.intensity = 0
    })
  })
  return <>{[0, 1, 2, 3].map(i => <pointLight key={i} ref={el => { refs.current[i] = el }} intensity={0} distance={11} decay={1.6} color="#fff4e0" />)}</>
}

export interface SceneProps {
  mode: ViewMode
  step: number
  resetKey: number
  tourOn: boolean
  selectedRoom: string | null
  selectedEq: string | null
  onRoom: (id: string | null) => void
  onEq: (id: string) => void
  onHover: (id: string | null) => void
  onLock: (locked: boolean) => void
  onTourEnd: () => void
}

function World(p: SceneProps) {
  const { gl } = useThree()
  useEffect(() => { gl.localClippingEnabled = true }, [gl])
  const [armed, setArmed] = useState(false)
  useEffect(() => { const t = setTimeout(() => setArmed(true), 1200); return () => clearTimeout(t) }, [])

  const mods = useMemo(() => modsAt(p.step), [p.step])
  const tuns = useMemo(() => tunnelsAt(p.step), [p.step])
  const root = useRef<THREE.Group>(null)
  const kRef = useRef(1)
  const interactive = p.mode !== 'walk'
  const cut = p.mode === 'topdown'
  const showLabel = p.mode === 'external' || p.mode === 'topdown' || p.mode === 'exploded' || p.mode === 'connections'

  useFrame(() => { kRef.current += ((p.mode === 'exploded' ? 1.55 : 1) - kRef.current) * 0.06 })

  const sun = SUN_DIR.clone().multiplyScalar(220)
  const lineY = 4.6
  const byId = (m: Mod) => new THREE.Vector3(m.x, lineY, m.z)
  return (
    <>
      <Sky />
      {/* One hard directional light only: no ambient or hemisphere fill, so shadows are black like on the Moon. */}
      <directionalLight
        position={[sun.x, sun.y, sun.z]} intensity={4.6} castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-110} shadow-camera-right={110}
        shadow-camera-top={110} shadow-camera-bottom={-110} shadow-camera-near={10} shadow-camera-far={520} shadow-bias={-0.0004} shadow-normalBias={0.05}
      />
      <LightPool active={p.mode === 'walk' || p.mode === 'topdown'} step={p.step} />
      <Ground />
      <Boulders />
      <Tracks step={p.step} />
      <Footprints step={p.step} />
      <group ref={root}>
        {mods.map(m => (
          <ModuleView
            key={m.id} m={m} step={p.step} kRef={kRef} cut={cut} interactive={interactive} showLabel={showLabel}
            selectedRoom={p.selectedRoom} selectedEq={p.selectedEq} onRoom={id => p.onRoom(id)} onEq={p.onEq} anim={armed}
          />
        ))}
        {tuns.map(t => (
          <TunnelView key={t.id} t={t} kRef={kRef} anim={armed} interactive={interactive} onRoom={id => p.onRoom(id)} selected={p.selectedRoom === 'tunnel:' + t.id} />
        ))}
        <Exterior step={p.step} anim={armed} interactive={interactive} selectedEq={p.selectedEq} onEq={p.onEq} />
      </group>
      {p.mode === 'connections' && (
        <>
          {tuns.map(t => {
            const g = TGEO[t.id]
            return <Line key={t.id} points={[new THREE.Vector3(g.pa.x, lineY, g.pa.z), new THREE.Vector3(g.pb.x, lineY, g.pb.z)]} color="#ffffff" lineWidth={t.kind === 'ring' ? 2 : 3.5} />
          })}
          {mods.map(m => (
            <mesh key={m.id} position={byId(m)}><sphereGeometry args={[m.kind === 'node' ? 0.7 : 1.1, 16, 16]} /><meshBasicMaterial color="#ffffff" /></mesh>
          ))}
        </>
      )}
      <Player
        active={p.mode === 'walk'} step={p.step} resetKey={p.resetKey}
        tourOn={p.tourOn} onTourEnd={p.onTourEnd} onRoom={p.onRoom}
      />
      {p.mode === 'walk' && !p.tourOn && <PointerLockControls onLock={() => p.onLock(true)} onUnlock={() => p.onLock(false)} />}
      <Interactor active={p.mode === 'walk'} rootRef={root} onEq={p.onEq} onHover={p.onHover} />
      <CameraRig mode={p.mode} step={p.step} />
    </>
  )
}

export function HabitatScene(p: SceneProps) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 62, near: 0.08, far: 6000, position: [40, 30, 55] }} gl={{ antialias: true, logarithmicDepthBuffer: false }}>
      <World {...p} />
    </Canvas>
  )
}
