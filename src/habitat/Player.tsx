import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildNav, buildTour, FLOOR_Y, type TourPoint } from '../data/habitat'

const EYE = 1.65
const RADIUS = 0.3

interface Props {
  active: boolean
  step: number
  resetKey: number
  tourOn: boolean
  onTourEnd: () => void
  onRoom: (id: string | null) => void
}

export function spawnFor(step: number) {
  if (step <= 0) return { x: -14, z: 14, yaw: Math.PI * 0.55 }        // outside, looking toward the pad and solar field
  if (step === 1) return { x: 11.4, z: 0.2, yaw: -Math.PI / 2 }        // inside the landed module, facing the exit hatch
  return { x: 0, z: -1.9, yaw: -2.06 }                          // in the hub tower, facing the first tunnel
}

export function Player({ active, step, resetKey, tourOn, onTourEnd, onRoom }: Props) {
  const { camera } = useThree()
  ;(window as any).__cam = camera
  const keys = useRef<Record<string, boolean>>({})
  const saved = useRef({ x: 0, z: 0, yaw: 0 })
  const lastRoom = useRef<string | null | undefined>(undefined)
  const tour = useRef({ idx: 0, wait: 0, pts: [] as TourPoint[] })
  const nav = useMemo(() => buildNav(step), [step])
  const eyeY = useRef(EYE)
  const settle = useRef(0) // re-apply the spawn for a few frames: orbit controls may still touch the camera on mode switch

  function place() {
    const s = saved.current
    camera.up.set(0, 1, 0)
    eyeY.current = step >= 1 ? FLOOR_Y + EYE : EYE
    camera.position.set(s.x, eyeY.current, s.z)
    camera.rotation.set(0, s.yaw, 0, 'YXZ')
  }

  useEffect(() => {
    saved.current = spawnFor(step)
    lastRoom.current = undefined
    if (active) { place(); settle.current = 4 }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, step])

  useEffect(() => { if (active) { saved.current = spawnFor(step); lastRoom.current = undefined; place(); settle.current = 4 } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [active])

  useEffect(() => {
    const dn = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up) }
  }, [])

  useEffect(() => {
    if (tourOn) {
      tour.current = { idx: 0, wait: 0, pts: buildTour(step) }
      const p0 = tour.current.pts[0]
      if (p0) { camera.position.set(p0.x, FLOOR_Y + EYE, p0.z); camera.rotation.set(0, 0, 0, 'YXZ') }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourOn])

  const v = useRef(new THREE.Vector3()).current
  const free = (x: number, z: number) => nav.allowed(x, z) && nav.allowed(x + RADIUS, z) && nav.allowed(x - RADIUS, z) && nav.allowed(x, z + RADIUS) && nav.allowed(x, z - RADIUS)

  useFrame((_, dtRaw) => {
    if (!active) return
    const dt = Math.min(dtRaw, 0.05)
    const p = camera.position
    if (settle.current > 0) { settle.current--; if (!tourOn) place() }

    if (tourOn) {
      const t = tour.current
      const target = t.pts[t.idx]
      if (!target) { onTourEnd(); return }
      if (t.wait > 0) { t.wait -= dt }
      else {
        const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz)
        if (dist < 0.12) {
          if (target.stop) t.wait = 3.5
          t.idx++
        } else {
          const stp = Math.min(dist, 2.6 * dt)
          p.x += (dx / dist) * stp; p.z += (dz / dist) * stp
          const want = Math.atan2(-dx, -dz)
          const cur = camera.rotation.y
          const diff = ((want - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI
          camera.rotation.set(0, cur + diff * Math.min(1, dt * 3), 0, 'YXZ')
        }
      }
    } else {
      const k = keys.current
      const f = (k['KeyW'] || k['ArrowUp'] ? 1 : 0) - (k['KeyS'] || k['ArrowDown'] ? 1 : 0)
      const s = (k['KeyD'] || k['ArrowRight'] ? 1 : 0) - (k['KeyA'] || k['ArrowLeft'] ? 1 : 0)
      if (f || s) {
        const speed = (k['ShiftLeft'] || k['ShiftRight'] ? 5.5 : 2.8) * dt
        camera.getWorldDirection(v); v.y = 0; v.normalize()
        const rx = -v.z, rz = v.x
        let mx = (v.x * f + rx * s), mz = (v.z * f + rz * s)
        const len = Math.hypot(mx, mz) || 1
        mx = (mx / len) * speed; mz = (mz / len) * speed
        if (free(p.x + mx, p.z)) p.x += mx
        if (free(p.x, p.z + mz)) p.z += mz
      }
    }
    // eye height follows the floor: interior floors sit on the +0.5 m platform from the CAD plans
    const inside = nav.inside(p.x, p.z)
    const want = inside ? FLOOR_Y + EYE : EYE
    eyeY.current += (want - eyeY.current) * Math.min(1, dt * 6)
    p.y = eyeY.current
    if (settle.current <= 0) saved.current = { x: p.x, z: p.z, yaw: camera.rotation.y }

    const found = nav.roomAt(p.x, p.z)
    if (found !== lastRoom.current) { lastRoom.current = found; onRoom(found) }
  })
  return null
}
