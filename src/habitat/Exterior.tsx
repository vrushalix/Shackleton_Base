import { useLayoutEffect, useMemo, useRef, type ReactElement } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { EXTERIOR, type ExtItem } from '../data/habitat'
import { bagTexture, cellTexture, quiltTexture } from './textures'

const M = {
  white: <meshStandardMaterial color="#e9e8e3" roughness={0.7} metalness={0.1} />,
  grey: <meshStandardMaterial color="#8d8e8a" roughness={0.6} metalness={0.4} />,
  dark: <meshStandardMaterial color="#35352f" roughness={0.6} metalness={0.5} />,
  gold: <meshStandardMaterial color="#b98d33" roughness={0.35} metalness={0.8} />,
}

function Pad() {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[10, 40]} /><meshStandardMaterial color="#6a6a68" roughness={1} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></mesh>
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]} castShadow receiveShadow><torusGeometry args={[11.4, 1.4, 12, 64]} /><meshStandardMaterial map={bagTexture()} color="#9c9c9a" roughness={1} /></mesh>
      {Array.from({ length: 4 }).map((_, i) => (
        <group key={i} position={[Math.cos((i * Math.PI) / 2 + 0.78) * 8.6, 0, Math.sin((i * Math.PI) / 2 + 0.78) * 8.6]}>
          <mesh position={[0, 0.45, 0]} castShadow>{M.grey}<cylinderGeometry args={[0.12, 0.16, 0.9, 8]} /></mesh>
          <mesh position={[0, 0.95, 0]}><sphereGeometry args={[0.14, 10, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  )
}

function Lander() {
  return (
    <group>
      <mesh position={[0, 3.2, 0]} castShadow>{M.white}<cylinderGeometry args={[2.0, 2.6, 3.2, 20]} /></mesh>
      <mesh position={[0, 5.2, 0]} castShadow>{M.gold}<cylinderGeometry args={[1.9, 2.0, 0.7, 20]} /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow>{M.dark}<coneGeometry args={[1.0, 1.0, 16, 1, true]} /></mesh>
      {[0, 1, 2, 3].map(i => {
        const a = (i * Math.PI) / 2 + 0.78
        return (
          <group key={i}>
            <mesh position={[Math.cos(a) * 3.2, 1.3, Math.sin(a) * 3.2]} rotation={[Math.sin(a) * 0.65, 0, -Math.cos(a) * 0.65]} castShadow>{M.grey}<cylinderGeometry args={[0.09, 0.09, 3.0, 6]} /></mesh>
            <mesh position={[Math.cos(a) * 4.0, 0.06, Math.sin(a) * 4.0]} castShadow>{M.white}<cylinderGeometry args={[0.55, 0.6, 0.12, 12]} /></mesh>
          </group>
        )
      })}
    </group>
  )
}

function SolarField({ n }: { n: number }) {
  const cols = Math.ceil(n / 2)
  const tex = cellTexture()
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[(i % cols) * 5.2 - ((cols - 1) * 5.2) / 2, 0, Math.floor(i / cols) * 4.4]}>
          <mesh position={[0, 0.5, 0]} castShadow>{M.grey}<boxGeometry args={[0.12, 1.0, 0.12]} /></mesh>
          <mesh position={[0, 1.15, 0]} rotation={[-0.75, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.4, 0.07, 2.4]} />
            <meshStandardMaterial map={tex} color="#cfd8ee" roughness={0.3} metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function SolarFarm({ rows }: { rows: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const per = 12, N = rows * per
  useLayoutEffect(() => {
    const m = ref.current!, d = new THREE.Object3D()
    let k = 0
    for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) {
      d.position.set(c * 4.4 - (per * 4.4) / 2, 1.9, r * 7.5); d.updateMatrix(); m.setMatrixAt(k++, d.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  }, [rows])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N]} castShadow receiveShadow frustumCulled={false}>
      <boxGeometry args={[4.0, 3.4, 0.08]} />
      <meshStandardMaterial map={cellTexture()} color="#cfd8ee" roughness={0.3} metalness={0.6} />
    </instancedMesh>
  )
}

function Cargo() {
  const boxes: [number, number, number, number, number, number, string][] = [[0, 0.6, 0, 2.2, 1.2, 1.6, '#b9b7b0'], [2.5, 0.5, 0.4, 1.6, 1.0, 1.4, '#7d7b75'], [0.2, 1.7, 0, 1.6, 1.0, 1.2, '#7d7b75'], [-2.4, 0.45, 0.8, 1.5, 0.9, 1.5, '#b9b7b0'], [1.2, 0.5, 2.2, 2.0, 1.0, 1.2, '#9a9892']]
  return <group>{boxes.map((b, i) => <mesh key={i} position={[b[0], b[1], b[2]]} rotation={[0, i * 0.4, 0]} castShadow receiveShadow><boxGeometry args={[b[3], b[4], b[5]]} /><meshStandardMaterial color={b[6]} roughness={0.7} metalness={0.2} /></mesh>)}</group>
}

function Rover() {
  return (
    <group>
      <mesh position={[0, 1.0, 0]} castShadow>{M.white}<boxGeometry args={[3.4, 0.7, 1.9]} /></mesh>
      <mesh position={[0.7, 1.55, 0]} castShadow>{M.grey}<boxGeometry args={[1.5, 0.5, 1.5]} /></mesh>
      {[[-1.2, -1], [-1.2, 1], [1.2, -1], [1.2, 1]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.45, z * 1.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>{M.dark}<cylinderGeometry args={[0.45, 0.45, 0.4, 16]} /></mesh>
      ))}
      <mesh position={[-1.4, 1.9, 0]} rotation={[-0.4, 0, 0]} castShadow><boxGeometry args={[0.9, 0.05, 1.4]} /><meshStandardMaterial map={cellTexture()} color="#cfd8ee" /></mesh>
    </group>
  )
}

function Hangar() {
  return (
    <group>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow><boxGeometry args={[18, 6.4, 9]} /><meshStandardMaterial map={quiltTexture()} color="#d8d4ca" roughness={0.9} /></mesh>
      <mesh position={[0, 6.55, 0]} castShadow>{M.grey}<boxGeometry args={[18.4, 0.3, 9.4]} /></mesh>
      <mesh position={[-9.03, 2.4, 0]}><boxGeometry args={[0.1, 4.6, 6]} /><meshStandardMaterial color="#0c0c0b" roughness={1} /></mesh>
    </group>
  )
}

function Gantry() {
  const posts: [number, number][] = [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]
  return (
    <group>
      {posts.map(([x, z], i) => <mesh key={i} position={[x, 8, z]} castShadow>{M.grey}<boxGeometry args={[0.18, 16, 0.18]} /></mesh>)}
      {[3, 6.5, 10, 13.5].map(y => <mesh key={y} position={[0, y, 0]} castShadow>{M.grey}<boxGeometry args={[3.2, 0.12, 3.2]} /></mesh>)}
      <mesh position={[3, 15.5, 0]} castShadow>{M.grey}<boxGeometry args={[7, 0.3, 0.3]} /></mesh>
    </group>
  )
}

function Dish() {
  return (
    <group>
      <mesh position={[0, 1.3, 0]} castShadow>{M.grey}<cylinderGeometry args={[0.12, 0.2, 2.6, 8]} /></mesh>
      <mesh position={[0, 3.0, 0]} rotation={[-0.7, 0.6, 0]} castShadow>{M.white}<sphereGeometry args={[2.3, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2.5]} /></mesh>
    </group>
  )
}

function Body({ it }: { it: ExtItem }): ReactElement {
  switch (it.kind) {
    case 'pad': return <Pad />
    case 'lander': return <Lander />
    case 'solarfield': return <SolarField n={it.n ?? 6} />
    case 'solarfarm': return <SolarFarm rows={it.n ?? 6} />
    case 'cargo': return <Cargo />
    case 'rover': return <Rover />
    case 'hangar': return <Hangar />
    case 'gantry': return <Gantry />
    case 'dish': return <Dish />
  }
}

function Item({ it, anim, interactive, selectedEq, onEq }: { it: ExtItem; anim: boolean; interactive: boolean; selectedEq: string | null; onEq: (id: string) => void }) {
  const g = useRef<THREE.Group>(null)
  const t = useRef(anim ? 0 : 10)
  useFrame((_, dt) => {
    t.current += dt
    const e = Math.min(1, t.current / 1.1), s = 1 - Math.pow(1 - e, 3)
    g.current?.scale.setScalar(Math.max(0.001, s))
  })
  return (
    <group ref={g} position={[it.x, 0, it.z]} rotation={[0, it.rot ?? 0, 0]} userData={{ eqId: it.id }}
      onClick={interactive ? e => { e.stopPropagation(); onEq(it.id) } : undefined}>
      <Body it={it} />
      {selectedEq === it.id && <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[(it.kind === 'pad' ? 13 : 5), (it.kind === 'pad' ? 13.4 : 5.2), 40]} /><meshBasicMaterial color="#ffffff" /></mesh>}
    </group>
  )
}

export function Exterior({ step, anim, interactive, selectedEq, onEq }: { step: number; anim: boolean; interactive: boolean; selectedEq: string | null; onEq: (id: string) => void }) {
  const items = useMemo(() => EXTERIOR.filter(i => i.step <= step), [step])
  return <group>{items.map(it => <Item key={it.id} it={it} anim={anim} interactive={interactive} selectedEq={selectedEq} onEq={onEq} />)}</group>
}
