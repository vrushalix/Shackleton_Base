import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  MOD, TGEO, DOOR_W, DOOR_H, FLOOR_Y, CEIL_Y, DRUM_H, portsOf, isCircle,
  type Mod, type Tunnel, type EquipmentDef,
} from '../data/habitat'
import { EquipmentShape } from './Equipment'
import { hullTexture, quiltTexture, bagTexture, cellTexture } from './textures'

const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) }
export const CUT = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.9)

// ------------------------------------------------------------------ shared materials
interface MatOpts { clip: boolean; hl: boolean }
function useMats({ clip, hl }: MatOpts) {
  return useMemo(() => {
    const cp = clip ? [CUT] : []
    const hull = hullTexture()
    const emis = hl ? 0.35 : 0
    return {
      hull: new THREE.MeshStandardMaterial({ color: '#d4d5d1', map: hull, roughness: 0.5, metalness: 0.35, emissive: '#ffffff', emissiveIntensity: emis, clippingPlanes: cp }),
      inner: new THREE.MeshStandardMaterial({ color: '#c9c7c1', emissive: '#4d4c48', emissiveIntensity: 0.8, roughness: 0.9, side: THREE.BackSide, clippingPlanes: cp }),
      caps: new THREE.MeshStandardMaterial({ color: '#c4c5c1', emissive: '#4d4c48', emissiveIntensity: hl ? 0.9 : 0.7, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide, clippingPlanes: cp }),
      gold: new THREE.MeshStandardMaterial({ color: '#b98d33', roughness: 0.35, metalness: 0.8, emissive: '#ffffff', emissiveIntensity: emis * 0.6, clippingPlanes: cp }),
      dark: new THREE.MeshStandardMaterial({ color: '#35352f', roughness: 0.6, metalness: 0.5 }),
      floor: new THREE.MeshStandardMaterial({ color: '#6c6b67', emissive: '#2f2f2c', emissiveIntensity: 1, roughness: 0.8 }),
      solar: new THREE.MeshStandardMaterial({ color: '#cfd8ee', map: cellTexture(), roughness: 0.3, metalness: 0.6 }),
      white: new THREE.MeshStandardMaterial({ color: '#ecebe7', roughness: 0.7, metalness: 0.1 }),
      light: new THREE.MeshBasicMaterial({ color: '#fff6e0' }),
    }
  }, [clip, hl])
}

// ------------------------------------------------------------------ geometry helpers
function wallGeo(R: number, y0: number, y1: number, aStart: number, aLen: number) {
  const g = new THREE.CylinderGeometry(R, R, y1 - y0, Math.max(4, Math.ceil(aLen * 12)), 1, true, Math.PI / 2 - (aStart + aLen), aLen)
  g.translate(0, (y0 + y1) / 2, 0)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (R * aLen) / 2.2, uv.getY(i) * (y1 - y0) / 2.2)
  return g
}

// open tube from a section profile polyline (x across, y up), along z from -len/2 to len/2; outward normals
function profile(hw: number, y0: number, yw: number, n = 14): [number, number][] {
  const pts: [number, number][] = [[-hw, y0], [-hw, yw]]
  for (let i = 1; i < n; i++) { const a = Math.PI - (i / n) * Math.PI; pts.push([Math.cos(a) * hw, yw + Math.sin(a) * hw]) }
  pts.push([hw, yw], [hw, y0])
  return pts
}
function tubeGeo(pts: [number, number][], len: number, uvScale = 0.5) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  let acc = 0
  const cum = pts.map((p, i) => (i ? (acc += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0))
  for (const [i, p] of pts.entries()) {
    pos.push(p[0], p[1], -len / 2, p[0], p[1], len / 2)
    uv.push(cum[i] * uvScale, 0, cum[i] * uvScale, len * uvScale)
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = i * 2, b = (i + 1) * 2, c = a + 1, d = b + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx); g.computeVertexNormals()
  return g
}

const PROF_IN = profile(0.9, FLOOR_Y, 1.6)
const PROF_OUT = profile(1.2, 0.2, 1.6)
const PROF_RIB = profile(1.3, 0.2, 1.6)
const ribCache = new Map<string, THREE.BufferGeometry>()
function ribGeo(len: number) {
  const key = len.toFixed(1)
  if (ribCache.has(key)) return ribCache.get(key)!
  const parts: THREE.BufferGeometry[] = []
  const n = Math.max(1, Math.floor(len / 2.4))
  for (let i = 0; i < n; i++) {
    const g = tubeGeo(PROF_RIB, 0.16).toNonIndexed(); g.translate(0, 0, -len / 2 + ((i + 0.5) * len) / n)
    const c = new Float32Array(g.attributes.position.count * 3).fill(0.55); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g)
  }
  const r = mergeGeometries(parts)!
  ribCache.set(key, r)
  return r
}
let _bell: THREE.BufferGeometry | null = null
function bellowsGeo() {
  if (_bell) return _bell
  const parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 6; i++) {
    const g = tubeGeo(profile(1.26 + (i % 2 ? 0 : 0.07), 0.2, 1.6), 0.11).toNonIndexed(); g.translate(0, 0, 0.12 + i * 0.2)
    const v = i % 2 ? 0.1 : 0.2
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3)); parts.push(g)
  }
  return (_bell = mergeGeometries(parts)!)
}

// ------------------------------------------------------------------ hatch frame (local +x = outward)
function HatchFrame({ capped, mats }: { capped: boolean; mats: ReturnType<typeof useMats> }) {
  const w = DOOR_W + 0.3, y0 = FLOOR_Y - 0.1, h = DOOR_H + 0.2
  return (
    <group>
      <mesh position={[0.05, y0 + h / 2, -w / 2 + 0.07]} material={mats.dark}><boxGeometry args={[0.22, h, 0.14]} /></mesh>
      <mesh position={[0.05, y0 + h / 2, w / 2 - 0.07]} material={mats.dark}><boxGeometry args={[0.22, h, 0.14]} /></mesh>
      <mesh position={[0.05, y0 + h - 0.07, 0]} material={mats.dark}><boxGeometry args={[0.22, 0.14, w]} /></mesh>
      <mesh position={[0.05, y0 + 0.07, 0]} material={mats.dark}><boxGeometry args={[0.22, 0.14, w]} /></mesh>
      {capped && (
        <>
          <mesh position={[0.08, y0 + h / 2, 0]} material={mats.hull} castShadow><boxGeometry args={[0.12, h - 0.2, w - 0.2]} /></mesh>
          <mesh position={[0.16, y0 + h * 0.62, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.dark}><cylinderGeometry args={[0.16, 0.16, 0.06, 20]} /></mesh>
          <mesh position={[0.17, y0 + h * 0.4, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.gold}><torusGeometry args={[0.2, 0.025, 8, 20]} /></mesh>
        </>
      )}
    </group>
  )
}

// ------------------------------------------------------------------ equipment (module-local frame)
function Equip({ e, interactive, selectedEq, onEq }: { e: EquipmentDef; interactive: boolean; selectedEq: string | null; onEq: (id: string) => void }) {
  return (
    <group
      position={[e.pos[0], FLOOR_Y, e.pos[1]]} rotation={[0, e.rotY ?? 0, 0]} userData={{ eqId: e.id }}
      onClick={interactive ? ev => { ev.stopPropagation(); onEq(e.id) } : undefined}
    >
      <EquipmentShape e={e} hl={selectedEq === e.id} />
    </group>
  )
}

// ------------------------------------------------------------------ vertical drum / tower / node
function DrumBody({ m, ports, capPorts, mats, cut }: { m: Mod; ports: number[]; capPorts: number[]; mats: ReturnType<typeof useMats>; cut: boolean }) {
  const R = m.r!, H = m.kind === 'tower' ? DRUM_H : m.h
  const ha = Math.asin(Math.min(0.95, (DOOR_W / 2 + 0.05) / R))
  const norm = (a: number) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const gaps = useMemo(() => ports.map(norm).sort((a, b) => a - b), [ports])
  const geos = useMemo(() => {
    const outer: THREE.BufferGeometry[] = [], inner: THREE.BufferGeometry[] = []
    const add = (r: number, list: THREE.BufferGeometry[], top: number) => {
      if (!gaps.length) { list.push(wallGeo(r, 0, top, 0, Math.PI * 2)); return }
      for (let i = 0; i < gaps.length; i++) {
        const s = gaps[i] + ha, e = (i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + Math.PI * 2) - ha
        if (e > s) list.push(wallGeo(r, 0, top, s, e - s))
        // sill and lintel across the opening
        list.push(wallGeo(r, 0, FLOOR_Y, gaps[i] - ha, ha * 2))
        list.push(wallGeo(r, FLOOR_Y + DOOR_H, top, gaps[i] - ha, ha * 2))
      }
    }
    add(R, outer, H); add(R - 0.12, inner, CEIL_Y)
    return { outer, inner }
  }, [gaps, R, H, ha])
  const roofY = H
  return (
    <group>
      {geos.outer.map((g, i) => <mesh key={'o' + i} geometry={g} material={mats.hull} castShadow receiveShadow />)}
      {geos.inner.map((g, i) => <mesh key={'i' + i} geometry={g} material={mats.inner} />)}
      {/* floor and ceiling */}
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow><circleGeometry args={[R - 0.1, 40]} /></mesh>
      {!cut && <mesh position={[0, CEIL_Y, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.caps}><circleGeometry args={[R - 0.1, 40]} /></mesh>}
      {/* ceiling light ring */}
      <mesh position={[0, CEIL_Y - 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.light}><torusGeometry args={[R * 0.6, 0.04, 6, 36]} /></mesh>
      {/* cargo-track rails on the floor, as in the CAD flooring plan */}
      {m.kind === 'drum' && [-0.9, 0.9].map(z => <mesh key={z} position={[0, FLOOR_Y + 0.03, z]} material={mats.dark}><boxGeometry args={[R * 1.6, 0.04, 0.07]} /></mesh>)}
      {/* gold trim bands (continuous, kept clear of doorways) */}
      <mesh position={[0, 0.2, 0]} material={mats.gold} castShadow><cylinderGeometry args={[R + 0.03, R + 0.03, 0.22, 40, 1, true]} /></mesh>
      <mesh position={[0, 2.95, 0]} material={mats.gold} castShadow><cylinderGeometry args={[R + 0.03, R + 0.03, 0.22, 40, 1, true]} /></mesh>
      {/* open hatch frames and capped (future) hatches */}
      {ports.map(a => (
        <group key={'p' + a} position={[Math.cos(a) * (R + 0.02), 0, Math.sin(a) * (R + 0.02)]} rotation={[0, -a, 0]}><HatchFrame capped={false} mats={mats} /></group>
      ))}
      {capPorts.map(a => (
        <group key={'c' + a} position={[Math.cos(a) * (R + 0.02), 0, Math.sin(a) * (R + 0.02)]} rotation={[0, -a, 0]}><HatchFrame capped mats={mats} /></group>
      ))}
      {!cut && <Roof m={m} roofY={roofY} mats={mats} />}
    </group>
  )
}

function Roof({ m, roofY, mats }: { m: Mod; roofY: number; mats: ReturnType<typeof useMats> }) {
  const R = m.r!
  if (m.kind === 'tower') {
    return (
      <group>
        {/* solid upper tower (upper deck not modelled) with solar facets */}
        <mesh position={[0, (roofY + 8.2) / 2, 0]} material={mats.hull} castShadow><cylinderGeometry args={[R, R, 8.2 - roofY, 8, 1, true]} /></mesh>
        <mesh position={[0, 6.0, 0]} castShadow><cylinderGeometry args={[R + 0.06, R + 0.06, 3.4, 8, 1, true]} /><meshStandardMaterial map={cellTexture()} color="#9fb2dd" roughness={0.3} metalness={0.6} flatShading /></mesh>
        <mesh position={[0, 8.4, 0]} material={mats.gold} castShadow><cylinderGeometry args={[R + 0.1, R + 0.1, 0.5, 8]} /></mesh>
        <mesh position={[0, 8.7, 0]} material={mats.hull} castShadow><cylinderGeometry args={[R * 0.75, R * 0.75, 0.2, 8]} /></mesh>
        {/* radiator fins */}
        {[0, 1, 2, 3].map(i => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 2 + 0.39) * (R + 0.9), 4.6, Math.sin((i * Math.PI) / 2 + 0.39) * (R + 0.9)]} rotation={[0, -((i * Math.PI) / 2 + 0.39), 0]} material={mats.white} castShadow>
            <boxGeometry args={[1.8, 2.4, 0.06]} />
          </mesh>
        ))}
        {/* antenna mast, lattice and dish */}
        <mesh position={[0, 12, 0]} material={mats.white} castShadow><cylinderGeometry args={[0.1, 0.16, 6.6, 8]} /></mesh>
        {[10.5, 12, 13.5].map(y => <mesh key={y} position={[0, y, 0]} material={mats.dark}><boxGeometry args={[1.0, 0.05, 0.05]} /></mesh>)}
        <mesh position={[0.5, 14.6, 0]} rotation={[0, 0, -0.9]} material={mats.white} castShadow><sphereGeometry args={[0.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4]} /></mesh>
        <mesh position={[0, 15.4, 0]} material={mats.dark}><cylinderGeometry args={[0.02, 0.02, 1.6, 6]} /></mesh>
      </group>
    )
  }
  const solarRing = m.kind === 'drum'
  return (
    <group>
      <mesh position={[0, roofY, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.hull} castShadow receiveShadow><circleGeometry args={[R, 40]} /></mesh>
      <mesh position={[0, roofY + 0.06, 0]} material={mats.gold} castShadow><cylinderGeometry args={[R + 0.05, R + 0.05, 0.3, 40]} /></mesh>
      {solarRing && (
        <mesh position={[0, roofY + 0.24, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.solar} receiveShadow castShadow><ringGeometry args={[1.35, R - 0.35, 40]} /></mesh>
      )}
      {/* roof hatch dome */}
      <mesh position={[0, roofY + 0.2, 0]} material={mats.hull} castShadow><sphereGeometry args={[0.85, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, roofY + 0.9, 0]} material={mats.gold}><torusGeometry args={[0.28, 0.03, 8, 16]} /></mesh>
      {m.id === 'D3' && [-1, 1].map(s => <mesh key={s} position={[s * 1.2, roofY + 1.4, -1.2]} material={mats.white} castShadow><boxGeometry args={[0.06, 1.8, 1.5]} /></mesh>)}
      {m.id === 'D2' && (
        <group position={[1.4, roofY + 0.4, 1.0]}>
          <mesh position={[0, 0.6, 0]} material={mats.dark}><cylinderGeometry args={[0.04, 0.04, 1.2, 6]} /></mesh>
          <mesh position={[0, 1.3, 0]} rotation={[-0.6, 0, 0]} material={mats.white} castShadow><sphereGeometry args={[0.55, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4]} /></mesh>
        </group>
      )}
      {m.kind === 'node' && <mesh position={[0, roofY + 0.5, 0]} material={mats.dark}><cylinderGeometry args={[0.04, 0.04, 1.4, 6]} /></mesh>}
    </group>
  )
}

// ------------------------------------------------------------------ horizontal capsule modules (lander, utility, outer)
function capGeo(R: number, ya: number, holes: boolean) {
  const s = new THREE.Shape(); s.absarc(0, ya, R, 0, Math.PI * 2, false)
  if (holes) {
    const h = new THREE.Path(); const x = DOOR_W / 2 + 0.02, y0 = FLOOR_Y, y1 = FLOOR_Y + DOOR_H
    h.moveTo(-x, y0); h.lineTo(-x, y1); h.lineTo(x, y1); h.lineTo(x, y0); h.lineTo(-x, y0); s.holes.push(h)
  }
  return new THREE.ShapeGeometry(s, 36)
}

function CapsuleBody({ m, ports, capPorts, mats, cut }: { m: Mod; ports: number[]; capPorts: number[]; mats: ReturnType<typeof useMats>; cut: boolean }) {
  const w = m.w!, R = m.d! / 2, ya = m.kind === 'lander' ? 2.3 : 2.0
  const west = ports.some(a => Math.cos(a) < -0.5), east = ports.some(a => Math.cos(a) > 0.5)
  const capW = useMemo(() => capGeo(R, ya, west), [R, ya, west])
  const capE = useMemo(() => capGeo(R, ya, east), [R, ya, east])
  const chord = Math.sqrt(Math.max(0.1, (R - 0.12) ** 2 - (ya - FLOOR_Y) ** 2))
  const solarW = w - 1.6
  return (
    <group>
      <mesh position={[0, ya, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.hull} castShadow receiveShadow><cylinderGeometry args={[R, R, w, 40, 1, true]} /></mesh>
      <mesh position={[0, ya, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.inner}><cylinderGeometry args={[R - 0.12, R - 0.12, w, 36, 1, true]} /></mesh>
      <mesh geometry={capW} position={[-w / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={mats.caps} castShadow />
      <mesh geometry={capE} position={[w / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.caps} castShadow />
      {[-1, 1].map(s => <mesh key={s} position={[s * (w / 2 - 0.1), ya, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.gold} castShadow><cylinderGeometry args={[R + 0.04, R + 0.04, 0.3, 40, 1, true]} /></mesh>)}
      <mesh position={[0, FLOOR_Y, 0]} material={mats.floor} receiveShadow><boxGeometry args={[w - 0.3, 0.08, chord * 2]} /></mesh>
      {[-0.7, 0.7].map(z => <mesh key={z} position={[0, FLOOR_Y + 0.06, z]} material={mats.dark}><boxGeometry args={[w - 0.6, 0.04, 0.07]} /></mesh>)}
      {[-0.9, 0.9].map(z => <mesh key={z} position={[0, ya + R - 0.35, z]} material={mats.light}><boxGeometry args={[w - 1, 0.04, 0.08]} /></mesh>)}
      {/* hatch frames: west / east end caps */}
      {ports.map(a => <group key={'p' + a} position={[Math.cos(a) > 0 ? w / 2 : -w / 2, 0, 0]} rotation={[0, Math.cos(a) > 0 ? 0 : Math.PI, 0]}><HatchFrame capped={false} mats={mats} /></group>)}
      {capPorts.map(a => <group key={'c' + a} position={[Math.cos(a) > 0 ? w / 2 : -w / 2, 0, 0]} rotation={[0, Math.cos(a) > 0 ? 0 : Math.PI, 0]}><HatchFrame capped mats={mats} /></group>)}
      {!cut && (
        <group>
          {/* folded solar panels (cell texture) */}
          {[-0.75, 0.75].map(z => (
            <mesh key={z} position={[0, ya + R * Math.cos(Math.asin(Math.min(0.9, z / R))) + 0.1, z]} rotation={[0, 0, 0]} material={mats.solar} castShadow><boxGeometry args={[solarW, 0.07, 1.25]} /></mesh>
          ))}
          {m.id === 'L' && <LanderGear m={m} ya={ya} R={R} mats={mats} />}
          {m.id === 'U1' && [-1.6, 0, 1.6].map(x => <mesh key={x} position={[x, ya + R + 1.0, 0]} material={mats.white} castShadow><boxGeometry args={[0.06, 1.6, 2.2]} /></mesh>)}
          {m.id === 'O3' && (
            <group position={[0, ya + R, 0]}>
              <mesh position={[1.2, 1.1, 0]} material={mats.dark} castShadow><cylinderGeometry args={[0.5, 0.6, 2.2, 14]} /></mesh>
              <mesh position={[-1.2, 0.7, 0]} material={mats.hull} castShadow><boxGeometry args={[1.4, 1.4, 1.2]} /></mesh>
            </group>
          )}
        </group>
      )}
      {m.kind === 'box' && <mesh position={[0, 0.12, 0]} material={mats.gold}><boxGeometry args={[w - 0.4, 0.1, 0.1]} /></mesh>}
    </group>
  )
}

function LanderGear({ ya, R, mats }: { m: Mod; ya: number; R: number; mats: ReturnType<typeof useMats> }) {
  return (
    <group>
      {/* descent-stage cradle, landing legs and engine bells (visible in the 'semi scale' render) */}
      <mesh position={[0, 0.25, 0]} material={mats.dark} castShadow><boxGeometry args={[5.4, 0.5, 3.4]} /></mesh>
      {[-1, 1].flatMap(sx => [-1, 1].map(sz => (
        <group key={sx + '_' + sz} position={[sx * 2.5, 0, sz * 2.0]}>
          <mesh position={[sx * 0.4, 0.9, sz * 0.5]} rotation={[sz * 0.5, 0, -sx * 0.45]} material={mats.white} castShadow><cylinderGeometry args={[0.07, 0.07, 2.2, 6]} /></mesh>
          <mesh position={[sx * 0.75, 0.06, sz * 1.0]} material={mats.hull} castShadow><cylinderGeometry args={[0.45, 0.5, 0.12, 14]} /></mesh>
        </group>
      )))}
      {[-1, 1].map(s => <mesh key={s} position={[s * 1.4, 0.05, 0]} rotation={[Math.PI, 0, 0]} material={mats.dark} castShadow><coneGeometry args={[0.5, 0.9, 16, 1, true]} /></mesh>)}
      {/* ladder + platform at the access hatch */}
      {[-0.3, 0.3].map(z => <mesh key={z} position={[2.6, ya - 0.6, R + 0.15 + z * 0 + 0]} material={mats.dark}><boxGeometry args={[0.04, 3, 0.04]} /></mesh>)}
      {/* dish antenna on a mast */}
      <mesh position={[-2.4, ya + R + 1.0, 0]} material={mats.white} castShadow><cylinderGeometry args={[0.07, 0.07, 2.0, 6]} /></mesh>
      <mesh position={[-2.4, ya + R + 2.2, 0]} rotation={[-0.5, 0.4, 0]} material={mats.white} castShadow><sphereGeometry args={[1.3, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.5]} /></mesh>
    </group>
  )
}

// ------------------------------------------------------------------ airlock stub (surface access)
function Stub({ x0, mats }: { x0: number; mats: ReturnType<typeof useMats> }) {
  const len = 3.0
  const outer = useMemo(() => tubeGeo(PROF_OUT, len), [])
  const inner = useMemo(() => tubeGeo(PROF_IN, len), [])
  return (
    <group position={[x0 + len / 2 - 0.2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <mesh geometry={outer} material={mats.hull} castShadow />
      <mesh geometry={inner} material={mats.inner} />
      <mesh position={[0, FLOOR_Y - 0.03, 0]} material={mats.floor}><boxGeometry args={[1.8, 0.06, len]} /></mesh>
      <mesh position={[0, 2.3, 0]} material={mats.light}><boxGeometry args={[0.08, 0.04, len - 0.4]} /></mesh>
      <group position={[0, 0, len / 2]} rotation={[0, -Math.PI / 2, 0]}><HatchFrame capped={false} mats={mats} /></group>
      {/* access steps down to the regolith */}
      {[0, 1].map(i => <mesh key={i} position={[0, 0.34 - i * 0.18, len / 2 + 0.35 + i * 0.4]} material={mats.dark}><boxGeometry args={[1.5, 0.05, 0.4]} /></mesh>)}
    </group>
  )
}

// ------------------------------------------------------------------ the module
export interface ModProps {
  m: Mod
  step: number
  kRef: MutableRefObject<number>
  cut: boolean
  interactive: boolean
  showLabel: boolean
  selectedRoom: string | null
  selectedEq: string | null
  onRoom: (id: string) => void
  onEq: (id: string) => void
  anim: boolean
}

const STD_DEG: Record<string, number[]> = {
  tower: [0, 45, 90, 135, 180, 225, 270, 315],
  drum: [180, 0],
  node: [180, 0, 112.5, -112.5],
  box: [180, 0],
  lander: [180, 0],
}

let _marks: Record<string, THREE.CanvasTexture> = {}
function markTex(t: string) {
  if (_marks[t]) return _marks[t]
  const c = document.createElement('canvas'); c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  x.fillStyle = '#2b2b29'; x.fillRect(0, 0, 256, 128)
  x.fillStyle = '#e8e6df'; x.font = 'bold 84px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 128, 70)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  return (_marks[t] = tex)
}

export function ModuleView(p: ModProps) {
  const { m, step } = p
  const grp = useRef<THREE.Group>(null)
  const t0 = useRef(p.anim ? 0 : 10)
  const sel = p.selectedRoom === m.id
  const mats = useMats({ clip: p.cut, hl: sel })
  const open = useMemo(() => portsOf(m, step).map(q => q.local), [m, step])
  const std = (STD_DEG[m.kind] ?? []).map(d => (d * Math.PI) / 180)
  const near = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.08
  const capPorts = useMemo(() => std.filter(a => !open.some(o => near(o, a)) && !(m.exits ?? []).some(e => near(e, a))), [open, m]) // eslint-disable-line react-hooks/exhaustive-deps
  const exits = (m.exits ?? []).filter(e => !open.some(o => near(o, e)))
  const circ = isCircle(m)
  const click = p.interactive ? (e: any) => { e.stopPropagation(); p.onRoom(m.id) } : undefined

  useFrame((_, dt) => {
    const g = grp.current; if (!g) return
    t0.current += dt
    const e = ease(t0.current / 1.2), k = p.kRef.current
    g.position.set(m.x * k, 0, m.z * k)
    g.scale.setScalar(Math.max(0.001, e))
    g.visible = e > 0.001
  })

  const markAng = circ ? Math.PI / 2 : 0
  return (
    <group ref={grp}>
      <group rotation={[0, -m.rot, 0]} onClick={click}>
        {circ
          ? <DrumBody m={m} ports={open} capPorts={capPorts} mats={mats} cut={p.cut} />
          : <CapsuleBody m={m} ports={open} capPorts={capPorts} mats={mats} cut={p.cut} />}
        {exits.map(e => <group key={e} rotation={[0, -e, 0]}><Stub x0={m.kind === 'lander' || m.kind === 'box' ? (m.w! / 2) : m.r!} mats={mats} /></group>)}
        {/* regolith berm ring at the base (shielding) */}
        {circ && (
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.55]} receiveShadow castShadow>
            <torusGeometry args={[m.r! + 0.95, 0.85, 10, 40]} /><meshStandardMaterial map={bagTexture()} color="#9c9c9a" roughness={1} />
          </mesh>
        )}
        {!circ && m.kind === 'box' && (
          <group>
            {[-1, 1].map(s => <mesh key={s} position={[0, 0.25, s * (m.d! / 2 + 0.6)]} scale={[1, 0.55, 1]} castShadow receiveShadow><cylinderGeometry args={[0.85, 1.0, m.w! - 0.4, 12]} /><meshStandardMaterial map={bagTexture()} color="#9c9c9a" roughness={1} /></mesh>)}
          </group>
        )}
        {/* hull marking */}
        {m.mark && circ && (
          <mesh position={[Math.cos(markAng) * (m.r! + 0.06), 1.6, Math.sin(markAng) * (m.r! + 0.06)]} rotation={[0, Math.PI / 2 - markAng, 0]}>
            <planeGeometry args={[1.2, 0.6]} /><meshBasicMaterial map={markTex(m.mark)} toneMapped={false} />
          </mesh>
        )}
        {m.mark && !circ && (
          <mesh position={[0, m.id === 'L' ? 3.6 : 3.1, -(m.d! / 2 + 0.06)]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.4, 0.7]} /><meshBasicMaterial map={markTex(m.mark)} toneMapped={false} />
          </mesh>
        )}
        {/* equipment (interior) */}
        {m.equipment.map(e => <Equip key={e.id} e={e} interactive={p.interactive} selectedEq={p.selectedEq} onEq={p.onEq} />)}
        {p.showLabel && (
          <Html position={[0, (m.kind === 'tower' ? 16 : m.h + 2.4), 0]} center distanceFactor={55} zIndexRange={[4, 0]} style={{ pointerEvents: 'none' }}>
            <div className={'room-tag' + (sel ? ' sel' : '')}>{m.short}</div>
          </Html>
        )}
      </group>
    </group>
  )
}

// ------------------------------------------------------------------ tunnel
export function TunnelView({ t, kRef, anim, interactive, onRoom, selected }: { t: Tunnel; kRef: MutableRefObject<number>; anim: boolean; interactive: boolean; onRoom: (id: string) => void; selected: boolean }) {
  const g = TGEO[t.id]
  const A = MOD[t.a], B = MOD[t.b]
  const root = useRef<THREE.Group>(null), tube = useRef<THREE.Group>(null), endA = useRef<THREE.Group>(null), endB = useRef<THREE.Group>(null)
  const t0 = useRef(anim ? -0.9 : 10)
  const D1 = Math.hypot(B.x - A.x, B.z - A.z), ra = Math.hypot(g.pa.x - A.x, g.pa.z - A.z)
  const dir = [Math.cos(g.ang), Math.sin(g.ang)]
  const geos = useMemo(() => ({ outer: tubeGeo(PROF_OUT, g.len, 0.5), inner: tubeGeo(PROF_IN, g.len), ribs: ribGeo(g.len) }), [g.len])
  const mats = useMemo(() => ({
    quilt: new THREE.MeshStandardMaterial({ map: quiltTexture(), color: selected ? '#ffffff' : '#e8e5dc', roughness: 0.95, emissive: '#ffffff', emissiveIntensity: selected ? 0.3 : 0 }),
    inner: new THREE.MeshStandardMaterial({ color: '#c9c7c1', emissive: '#4d4c48', emissiveIntensity: 0.8, side: THREE.BackSide, roughness: 0.9 }),
    ribs: new THREE.MeshStandardMaterial({ vertexColors: true, color: '#bdbdb8', roughness: 0.5, metalness: 0.5 }),
    bell: new THREE.MeshStandardMaterial({ vertexColors: true, color: '#d8d6cf', roughness: 1 }),
    floor: new THREE.MeshStandardMaterial({ color: '#6c6b67', emissive: '#2f2f2c', emissiveIntensity: 1, roughness: 0.8 }),
    light: new THREE.MeshBasicMaterial({ color: '#fff6e0' }),
    berm: new THREE.MeshStandardMaterial({ map: bagTexture(), color: '#9c9c9a', roughness: 1 }),
  }), [selected])
  const bell = bellowsGeo()

  useFrame((_, dt) => {
    const r = root.current; if (!r) return
    t0.current += dt
    const e = Math.min(1, Math.max(0, t0.current / 1.0))
    const k = kRef.current
    const len = (g.len + (k - 1) * D1) * Math.max(0.001, e)
    const sx = A.x * k + dir[0] * ra, sz = A.z * k + dir[1] * ra
    r.position.set(sx + (dir[0] * len) / 2, 0, sz + (dir[1] * len) / 2)
    r.visible = e > 0.01
    tube.current?.scale.set(1, 1, len / g.len)
    endA.current?.position.set(0, 0, -len / 2)
    endB.current?.position.set(0, 0, len / 2)
  })

  const click = interactive ? (e: any) => { e.stopPropagation(); onRoom('tunnel:' + t.id) } : undefined
  return (
    <group ref={root} rotation={[0, Math.PI / 2 - g.ang, 0]} onClick={click}>
      <group ref={tube}>
        <mesh geometry={geos.outer} material={mats.quilt} castShadow receiveShadow />
        <mesh geometry={geos.ribs} material={mats.ribs} castShadow />
        <mesh geometry={geos.inner} material={mats.inner} />
        <mesh position={[0, FLOOR_Y - 0.03, 0]} material={mats.floor}><boxGeometry args={[1.8, 0.06, g.len]} /></mesh>
        <mesh position={[0, 2.38, 0]} material={mats.light}><boxGeometry args={[0.08, 0.04, Math.max(0.1, g.len - 1.4)]} /></mesh>
        {/* regolith bags piled along both flanks (shielding berm) */}
        {[-1, 1].map(s => (
          <mesh key={s} position={[s * 1.75, 0.2, 0]} scale={[1, 0.62, 1]} castShadow receiveShadow material={mats.berm}>
            <cylinderGeometry args={[0.95, 1.15, g.len - 1.0, 10]} />
          </mesh>
        ))}
      </group>
      <group ref={endA}><mesh geometry={bell} material={mats.bell} castShadow /></group>
      <group ref={endB} rotation={[0, Math.PI, 0]}><mesh geometry={bell} material={mats.bell} castShadow /></group>
    </group>
  )
}
