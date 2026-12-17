import { useMemo, useState } from 'react'
import { MODS, TUNNELS, STEPS, MAX_STEP, EXTERIOR } from '../data/habitat'
import { rocketMassRatio, fmt } from '../data/models'
import { Ev, Box, Num, Out, RefList } from '../ui/bits'

const EDL = [
  { n: 'Trans-lunar injection', dv: '≈3.1 km/s from low Earth orbit', hazard: 'Launch and upper-stage reliability', ev: 'ESTIMATED' as const, note: 'Typical value for a direct trajectory; transfer type varies.' },
  { n: 'Lunar orbit insertion', dv: '≈0.8–1.0 km/s', hazard: 'Single burn; no second chance', ev: 'ESTIMATED' as const, note: 'Depends on the target orbit.' },
  { n: 'Descent orbit and deorbit burn', dv: '≈0.02 km/s (small)', hazard: 'Navigation accuracy', ev: 'ESTIMATED' as const, note: 'Lowers periapsis for powered descent.' },
  { n: 'Powered braking', dv: '≈1.6–1.8 km/s', hazard: 'Throttle control, engine performance', ev: 'ESTIMATED' as const, note: 'Removes most orbital speed. Apollo LM used on the order of 2 km/s for the whole descent.' },
  { n: 'Approach and hazard avoidance', dv: 'tens of m/s', hazard: 'Boulders, craters, slopes, low sun glare and long shadows near the poles', ev: 'ESTIMATED' as const, note: 'Hazard detection and avoidance.' },
  { n: 'Terminal descent and touchdown', dv: 'a few m/s', hazard: 'Dust ejected by the plume; landing stability on slopes', ev: 'ESTIMATED' as const, note: 'Bermed pads reduce ejecta damage to nearby assets.' },
]

// default delivered mass per module (kg): ESTIMATED scaling from ISS modules (e.g. Destiny ≈ 14.5 t), editable
const DEF_MASS: Record<string, number> = { lander: 10000, tower: 12000, drum: 8000, node: 2500, box: 6000 }
const DEF_TUNNEL = 700

export default function MissionTab() {
  const [cap, setCap] = useState(6000)      // kg delivered to the surface per lander flight
  const [cadence, setCadence] = useState(3) // landings per year
  const [dv, setDv] = useState(2000)
  const [isp, setIsp] = useState(450)
  const [tunKg, setTunKg] = useState(DEF_TUNNEL)
  const [mass, setMass] = useState<Record<string, number>>(DEF_MASS)

  const perStep = useMemo(() => STEPS.map(s => {
    const mods = MODS.filter(m => m.step === s.id)
    const tuns = TUNNELS.filter(t => t.step === s.id)
    const ext = EXTERIOR.filter(e => e.step === s.id)
    const kg = mods.reduce((a, m) => a + (mass[m.kind] ?? 0), 0) + tuns.length * tunKg + ext.length * 1200
    return { s, mods, tuns, ext, kg }
  }), [mass, tunKg])
  const flightsFor = (kg: number) => Math.ceil(kg / cap)
  let cum = 0, cumF = 0
  const rows = perStep.map(r => { const f = flightsFor(r.kg); cum += r.kg; cumF += f; return { ...r, f, cum, cumF, months: (cumF / cadence) * 12 } })
  const maxF = Math.max(...rows.map(r => r.f), 1)
  const ratio = rocketMassRatio(dv, isp)

  return (
    <div className="page wide-page">
      <div className="label">Mission & deployment</div>
      <h1 className="sm">How the base gets there, and in what order</h1>
      <p className="lead">The base is delivered in stages. Each stage depends on the previous one: power before life support, life support before crew, the hub before more drums. Mass and flight counts below are driven by the same module list as the 3D model; the mass values are editable assumptions, not mission data.</p>

      <h2>1 · Entry, descent and landing (EDL) stages</h2>
      <table className="dt">
        <thead><tr><th>Stage</th><th>Typical Δv</th><th>Main hazard</th><th>Evidence</th><th>Note</th></tr></thead>
        <tbody>{EDL.map(e => <tr key={e.n}><td><b>{e.n}</b></td><td>{e.dv}</td><td>{e.hazard}</td><td><Ev e={e.ev} /></td><td>{e.note}</td></tr>)}</tbody>
      </table>
      <p className="muted">The Moon has no atmosphere, so there is no aerobraking or parachute: all braking is propulsive. “Entry” is just the powered descent.</p>

      <div className="grid2">
        <Box title="Landing mass fraction (Tsiolkovsky)" ev="MODELLED">
          <div className="eq">m_final / m_initial = exp( −Δv / (g₀ · Isp) )</div>
          <Num label="Descent Δv" unit="m/s" value={dv} onChange={setDv} min={500} max={4000} step={50} hint="Orbit to surface, typical ≈ 2000" />
          <Num label="Specific impulse Isp" unit="s" value={isp} onChange={setIsp} min={200} max={480} step={5} hint="Hydrolox ≈ 450, storable ≈ 320" />
          <Out label="Landed fraction of pre-descent mass" value={fmt(ratio * 100, 1)} unit="%" note="The rest of the mass is propellant burned during descent. Dry structure also takes a share." />
        </Box>
        <Box title="Delivery assumptions" ev="ESTIMATED">
          <Num label="Payload delivered per lander flight" unit="kg" value={cap} onChange={setCap} min={500} step={500} hint="Depends entirely on the lander chosen" />
          <Num label="Landings per year" unit="/yr" value={cadence} onChange={setCadence} min={1} max={24} />
          <Num label="Tunnel mass each" unit="kg" value={tunKg} onChange={setTunKg} min={100} step={50} />
          {Object.keys(DEF_MASS).map(k => <Num key={k} label={`Module mass: ${k}`} unit="kg" value={mass[k]} onChange={v => setMass(m => ({ ...m, [k]: v }))} min={500} step={500} />)}
          <p className="muted">Defaults are order-of-magnitude scalings from ISS module masses (e.g. Destiny ≈ 14.5 t). Replace them once a real design exists.</p>
        </Box>
      </div>

      <h2>2 · Deployment sequence, cargo and flights</h2>
      <table className="dt">
        <thead><tr><th>Step</th><th>Adds</th><th>Depends on</th><th>Cargo mass</th><th>Flights</th><th>Cumulative flights</th><th>Elapsed (months)</th></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.s.id}>
            <td><b>{r.s.id}</b> · {r.s.name}</td>
            <td>{[...r.mods.map(m => m.short), ...(r.tuns.length ? [`${r.tuns.length} tunnel${r.tuns.length > 1 ? 's' : ''}`] : []), ...r.ext.map(e => e.label)].join(', ') || '—'}</td>
            <td>{r.s.id === 0 ? 'Robotic precursors' : `Step ${r.s.id - 1} operational`}</td>
            <td>{fmt(r.kg)} kg</td><td>{r.f}</td><td>{r.cumF}</td><td>{fmt(r.months, 1)}</td>
          </tr>
        ))}</tbody>
      </table>
      <div className="bars">{rows.map(r => <div key={r.s.id} className="bar"><span>{r.s.id} · {r.s.name}</span><div><i style={{ width: `${(r.f / maxF) * 100}%` }} /></div><span>{r.f} flights</span></div>)}</div>
      <div className="grid3">
        <div className="box"><div className="label">Total surface mass (step {MAX_STEP})</div><h3>{fmt(rows[rows.length - 1].cum / 1000, 1)} t</h3></div>
        <div className="box"><div className="label">Total lander flights</div><h3>{rows[rows.length - 1].cumF}</h3></div>
        <div className="box"><div className="label">Elapsed at {cadence}/yr</div><h3>{fmt(rows[rows.length - 1].months / 12, 1)} years</h3></div>
      </div>
      <p className="note">Assumes flights are filled to capacity and that one module does not need to share a flight with another. Real manifests are constrained by module size and lander volume, not just mass; this is a first-order estimate only.</p>

      <h2>3 · Order of operations on the surface</h2>
      <ol>
        <li><b>Site preparation:</b> robots level a landing pad, build its berm, place the first solar field and a dish antenna.</li>
        <li><b>First module:</b> the landed module powers up, deploys arrays, and is checked out before crew arrive.</li>
        <li><b>Hub and tunnel:</b> the tower is placed at its planned location; the first tunnel is connected and leak-tested.</li>
        <li><b>Drums in sequence:</b> habitation first, then life support and laboratory, then greenhouse and medical.</li>
        <li><b>Regolith shielding</b> is added as each volume is occupied: berms and bags over tunnels and drums.</li>
        <li><b>Ring and outer modules</b> add redundancy and capacity; the pads, solar farm and hangar come last.</li>
      </ol>

      <h2>4 · Main mission risks</h2>
      <table className="dt">
        <thead><tr><th>Risk</th><th>Mitigation in this concept</th></tr></thead>
        <tbody>
          <tr><td><b>Landing failure or hard landing</b></td><td>Multiple flights; modules attach through tolerant bellows and are leak-tested individually.</td></tr>
          <tr><td><b>Plume ejecta damaging assets</b></td><td>Bermed landing pads kept away from the cluster (pad A and B).</td></tr>
          <tr><td><b>Loss of one tunnel or module</b></td><td>Outer ring gives a second route; hatches isolate sections.</td></tr>
          <tr><td><b>Power gap during lunar night</b></td><td>Battery storage plus site choice; see the Engineering tab calculator.</td></tr>
          <tr><td><b>Communications outage</b></td><td>Local autonomy; relay satellite for the far side or some polar sites.</td></tr>
        </tbody>
      </table>

      <h2>Sources</h2>
      <RefList ids={['sutton', 'smad', 'artemis2020', 'jennings']} />
    </div>
  )
}
