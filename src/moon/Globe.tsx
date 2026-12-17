import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import { MARKERS, type MoonMarker, type MarkerKind } from '../data/moon'

export const R = 5

// Selenographic lat/lon (deg, +E) → point on sphere. Matches three.js SphereGeometry UV layout
// for an equirectangular map centred on longitude 0 (near side faces +x).
export function latLonToVec(lat: number, lon: number, r = R) {
  const phi = ((lon + 180) / 360) * Math.PI * 2
  const th = ((90 - lat) / 180) * Math.PI
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th))
}

export interface View { lat: number; lon: number; dist: number; key: number }

function Rig({ view }: { view: View }) {
  const { camera } = useThree()
  const controls = useRef<any>(null)
  const goal = useRef<THREE.Vector3 | null>(null)
  useEffect(() => {
    const dir = latLonToVec(view.lat, view.lon, 1)
    // avoid gimbal singularity at the poles by nudging the camera slightly toward the near side
    if (Math.abs(view.lat) > 85) dir.x += 0.18 * Math.sign(1)
    goal.current = dir.normalize().multiplyScalar(view.dist)
  }, [view])
  useFrame(() => {
    if (goal.current) {
      camera.position.lerp(goal.current, 0.07)
      if (camera.position.distanceTo(goal.current) < 0.02) goal.current = null
    }
    controls.current?.update()
  })
  return (
    <OrbitControls
      ref={controls} enablePan={false} minDistance={R + 1.3} maxDistance={30} enableDamping dampingFactor={0.08}
      rotateSpeed={0.6} zoomSpeed={0.7} onStart={() => { goal.current = null }}
    />
  )
}

const GEOS: Record<MarkerKind, () => ReactElement> = {
  landing: () => <sphereGeometry args={[1, 12, 12]} />,
  impact: () => <boxGeometry args={[1.5, 1.5, 1.5]} />,
  landmark: () => <ringGeometry args={[0.7, 1, 20]} />,
  candidate: () => <octahedronGeometry args={[1.5]} />,
}
const COLORS: Record<MarkerKind, string> = { landing: '#ffffff', impact: '#d8d8d8', landmark: '#b5b5b5', candidate: '#ffffff' }

function Marker({ m, selected, hovered, onSelect, onHover, showLabel }: {
  m: MoonMarker; selected: boolean; hovered: boolean; onSelect: (id: string) => void; onHover: (id: string | null) => void; showLabel: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const pos = useMemo(() => latLonToVec(m.lat, m.lon, R + 0.09), [m])
  const normal = useMemo(() => pos.clone().normalize(), [pos])
  useFrame(({ camera }) => {
    if (!ref.current) return
    const d = camera.position.length() - R
    const base = m.kind === 'landmark' ? 0.0075 : 0.0042
    const s = Math.max(0.006, Math.min(0.07, d * base)) * (selected || hovered ? 1.7 : 1)
    ref.current.scale.setScalar(s)
    ref.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal)
  })
  return (
    <group position={pos}>
      <group ref={ref}>
        <mesh
          onClick={e => { e.stopPropagation(); onSelect(m.id) }}
          onPointerOver={e => { e.stopPropagation(); onHover(m.id); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { onHover(null); document.body.style.cursor = '' }}
        >
          {GEOS[m.kind]()}
          <meshBasicMaterial color={selected ? '#ffffff' : COLORS[m.kind]} side={THREE.DoubleSide} wireframe={m.kind === 'impact'} />
        </mesh>
        {m.kind === 'landmark' && (
          <mesh><ringGeometry args={[1.0, 1.15, 24]} /><meshBasicMaterial color="#000" side={THREE.DoubleSide} /></mesh>
        )}
      </group>
      {(selected || hovered || showLabel) && (
        <Html center distanceFactor={undefined} style={{ pointerEvents: 'none', transform: 'translate(0,-22px)' }} zIndexRange={[20, 0]}>
          <div className={'marker-label' + (selected ? ' on' : '')}>{m.name}</div>
        </Html>
      )}
    </group>
  )
}

export interface GlobeProps {
  layers: Record<string, boolean>
  selected: string | null
  onSelect: (id: string | null) => void
  view: View
  poleMode: boolean
  relief: boolean
}

function Moon({ relief }: { relief: boolean }) {
  const [color, elev] = useLoader(THREE.TextureLoader, ['./textures/moon_color_4k.jpg', './textures/moon_elevation_1k.jpg'])
  const { gl } = useThree()
  useEffect(() => {
    color.colorSpace = THREE.SRGBColorSpace
    color.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  }, [color, gl])
  return (
    <mesh>
      <sphereGeometry args={[R, 256, 128]} />
      <meshStandardMaterial
        map={color} bumpMap={elev} bumpScale={relief ? 2.5 : 0}
        displacementMap={relief ? elev : null} displacementScale={relief ? 0.09 : 0} displacementBias={relief ? -0.045 : 0}
        roughness={1} metalness={0}
      />
    </mesh>
  )
}

function Scene(p: GlobeProps) {
  const [hover, setHover] = useState<string | null>(null)
  const shown = MARKERS.filter(m => p.layers[m.kind])
  return (
    <>
      <color attach="background" args={['#000']} />
      <ambientLight intensity={p.poleMode ? 0.7 : 0.28} />
      {p.poleMode && <directionalLight position={[0, -30, 6]} intensity={1.4} />}
      <directionalLight position={[30, 8, 18]} intensity={2.6} />
      <Stars radius={200} depth={60} count={4000} factor={5} saturation={0} fade />
      <Moon relief={p.relief} />
      {shown.map(m => (
        <Marker
          key={m.id} m={m} selected={p.selected === m.id} hovered={hover === m.id}
          onSelect={p.onSelect} onHover={setHover}
          showLabel={p.poleMode && m.kind === 'candidate'}
        />
      ))}
      <Rig view={p.view} />
    </>
  )
}

export function GlobeCanvas(p: GlobeProps) {
  return (
    <Canvas dpr={[1, 2]} camera={{ fov: 40, near: 0.05, far: 600, position: [18, 3, 0] }} gl={{ antialias: true }} onPointerMissed={() => p.onSelect(null)}>
      <Scene {...p} />
    </Canvas>
  )
}
