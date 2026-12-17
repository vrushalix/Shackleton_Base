// Pure engineering relations used by the calculators. Each is a textbook relation; inputs are user-editable assumptions.
import { MODS, TUNNELS } from './habitat'

export const G0 = 9.80665          // m/s², standard gravity
export const SOLAR = 1361          // W/m², total solar irradiance at 1 AU (MEASURED)
export const SIGMA = 5.670374e-8   // W/m²/K⁴, Stefan–Boltzmann constant
export const LUNAR_NIGHT_H = 354   // h, ≈ half a synodic month (29.53 d) at low latitudes
export const REGOLITH_DENSITY = 1500 // kg/m³ near-surface bulk density (Lunar Sourcebook, order of magnitude)

export const rocketMassRatio = (dv: number, isp: number) => Math.exp(-dv / (G0 * isp))       // m_final / m_initial
export const panelArea = (kW: number, eff: number, derate: number) => (kW * 1000) / (SOLAR * eff * derate)
export const batteryMass = (kW: number, hours: number, dod: number, whPerKg: number) => (kW * 1000 * hours) / dod / whPerKg
export const radiatorArea = (kW: number, eps: number, T: number, Tsink: number) => (kW * 1000) / (eps * SIGMA * (T ** 4 - Tsink ** 4))
export const shieldFactor = (thicknessM: number, lambdaM: number) => Math.exp(-thicknessM / lambdaM)

export const loadKw = (step: number) => MODS.filter(m => m.step <= step).reduce((s, m) => s + m.loadKw, 0)
export const sleepCap = (step: number) => (step < 1 ? 0 : step < 3 ? 2 : 8)
export const modCount = (step: number) => MODS.filter(m => m.step <= step).length
export const tunCount = (step: number) => TUNNELS.filter(t => t.step <= step).length

// outer surface of a module that regolith shielding would cover (rough: cylinder side + roof)
export function shieldedArea(m: { r?: number; w?: number; d?: number; h: number; kind: string }): number {
  if (m.r) return 2 * Math.PI * m.r * m.h + Math.PI * m.r * m.r
  const R = (m.d ?? 4) / 2
  return 2 * Math.PI * R * (m.w ?? 6) + 2 * Math.PI * R * R
}

export const fmt = (x: number, d = 0) => (Number.isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—')
