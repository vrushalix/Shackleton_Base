import { useState } from 'react'
import { MODS, EXTERIOR, MOD } from '../data/habitat'
import { useStep } from '../data/sharedStep'
import { loadKw, sleepCap, panelArea, batteryMass, radiatorArea, shieldFactor, shieldedArea, REGOLITH_DENSITY, LUNAR_NIGHT_H, SOLAR, fmt } from '../data/models'
import { Ev, Box, Num, Out, StepPicker, RefList, Cite } from '../ui/bits'

const SITE_NIGHT: Record<string, { h: number; label: string; ev: 'MEASURED' | 'ESTIMATED' }> = {
  eq: { h: LUNAR_NIGHT_H, label: 'Equatorial / mid latitude: ≈354 h of continuous night', ev: 'MEASURED' },
  pole: { h: 100, label: 'Polar illuminated ridge: assumed up to ~100 h dark (site-dependent, needs illumination data)', ev: 'ESTIMATED' },
}

export default function EngineeringTab() {
  const [step, setStep] = useStep(1)
  const load = loadKw(step)
  // power
  const [site, setSite] = useState<'eq' | 'pole'>('eq')
  const [eff, setEff] = useState(0.28)
  const [derate, setDerate] = useState(0.6)
  const [dod, setDod] = useState(0.8)
  const [whkg, setWhkg] = useState(200)
  const nightH = SITE_NIGHT[site].h
  const area = panelArea(load, eff, derate)
  const batt = batteryMass(load, nightH, dod, whkg)
  // thermal
  const [eps, setEps] = useState(0.85)
  const [Trad, setTrad] = useState(290)
  const [Tsink, setTsink] = useState(220)
  const rad = radiatorArea(load, eps, Trad, Tsink)
  // shielding
  const [thick, setThick] = useState(2)
  const [lam, setLam] = useState(2.5)
  const [base, setBase] = useState(1.37)
  const [limit, setLimit] = useState(600)
  const f = shieldFactor(thick, lam)
  const shieldedMods = MODS.filter(m => m.step <= step && m.kind !== 'tower')
  const regKg = shieldedMods.reduce((s, m) => s + shieldedArea(m) * thick * REGOLITH_DENSITY, 0)
  // life support
  const [crew, setCrew] = useState(4)
  const [wRec, setWRec] = useState(0.9)
  const [o2Rec, setO2Rec] = useState(0)
  const O2 = 0.84, WATER = 3.5
  const o2Year = crew * O2 * 365 * (1 - o2Rec)
  const waterYear = crew * WATER * 365 * (1 - wRec)
  // isru
  const [yieldO2, setYield] = useState(0.1)
  const O2FRAC = 0.43
  const regPerKgO2 = 1 / (O2FRAC * yieldO2)
  // economics
  const [cost, setCost] = useState(1000000)
  const massOf = (s: number) => MODS.filter(m => m.step <= s).reduce((a, m) => a + ({ lander: 10000, tower: 12000, drum: 8000, node: 2500, box: 6000 } as Record<string, number>)[m.kind], 0) + EXTERIOR.filter(e => e.step <= s).length * 1200
  const kg = massOf(step)

  return (
    <div className="page wide-page">
      <div className="label">Engineering & economics</div>
      <h1 className="sm">Sizing the habitat: power, heat, shielding, life support, cost</h1>
      <p className="lead">First-order calculators tied to the module list in the 3D model. They show how the numbers move when you change an assumption; they are not a design. Every input is an editable assumption with its evidence label, and the equations are written out below.</p>
      <StepPicker step={step} setStep={setStep} />
      <div className="note">Selected configuration: {MODS.filter(m => m.step <= step).length} modules, total load <b>{fmt(load, 1)} kW</b> (ESTIMATED: sum of per-module planning loads). Sleeping capacity assumed {sleepCap(step)}.</div>

      <h2>Power system</h2>
      <div className="grid2">
        <Box title="Solar array and night storage" ev="MODELLED">
          <div className="eq">A = P / (S · η · k)       E = P · t_night / DoD       m = E / e_batt</div>
          <label className="num"><span>Site illumination case<em>{SITE_NIGHT[site].label}</em></span>
            <select value={site} onChange={e => setSite(e.target.value as 'eq' | 'pole')} style={{ gridColumn: 'span 2', background: '#000', color: '#fff', border: '1px solid #3a3a3a', padding: 6 }}>
              <option value="eq">Equatorial</option><option value="pole">Polar ridge</option>
            </select></label>
          <Num label="Array efficiency η" value={eff} onChange={setEff} min={0.1} max={0.4} step={0.01} hint="Space-grade cells ≈ 0.25–0.32" />
          <Num label="Derate k (pointing, dust, packing, degradation)" value={derate} onChange={setDerate} min={0.2} max={1} step={0.05} hint="Assumed" />
          <Num label="Depth of discharge" value={dod} onChange={setDod} min={0.3} max={1} step={0.05} />
          <Num label="Battery specific energy" unit="Wh/kg" value={whkg} onChange={setWhkg} min={50} max={400} step={10} hint="Li-ion pack level ≈ 150–250" />
          <Out label="Solar constant S" value={fmt(SOLAR)} unit="W/m²" note="MEASURED, at 1 AU" />
          <Out label="Array area" value={fmt(area)} unit="m²" note={`Average-power sizing at normal incidence. Real polar arrays see low sun angles, so more area is needed.`} />
          <Out label="Night energy" value={fmt((load * nightH) / 1000, 1)} unit="MWh" />
          <Out label="Battery mass" value={fmt(batt / 1000, 1)} unit="tonnes" note={site === 'eq' ? 'A 354 h night makes pure battery storage very heavy. This is why fuel cells, polar sites or nuclear power are studied.' : undefined} />
        </Box>
        <Box title="Per-module electrical load" ev="ESTIMATED">
          <table className="dt"><thead><tr><th>Module</th><th>kW</th><th>Why</th></tr></thead><tbody>
            {MODS.filter(m => m.step <= step && m.loadKw >= 1).map(m => <tr key={m.id}><td>{m.name}</td><td>{m.loadKw}</td><td>{m.id === 'D4' ? 'Grow lighting' : m.id === 'D3' ? 'ECLSS and fuel cells' : m.id === 'O3' ? 'Regolith processing' : m.id === 'D2' ? 'Lab instruments' : '—'}</td></tr>)}
          </tbody></table>
          <p className="muted">Planning numbers chosen for plausible relative sizes (greenhouse lighting and ECLSS dominate). They are not derived from hardware data.</p>
        </Box>
      </div>

      <h2>Thermal control</h2>
      <div className="grid2">
        <Box title="Radiator sizing" ev="MODELLED">
          <div className="eq">A = Q / ( ε · σ · (T_rad⁴ − T_sink⁴) )</div>
          <Num label="Emissivity ε" value={eps} onChange={setEps} min={0.5} max={1} step={0.01} />
          <Num label="Radiator temperature" unit="K" value={Trad} onChange={setTrad} min={250} max={400} step={5} />
          <Num label="Effective sink temperature" unit="K" value={Tsink} onChange={setTsink} min={3} max={320} step={5} hint="Hot daytime surface raises the sink; vacuum sky ≈ 3 K" />
          <Out label="Heat to reject Q (all electrical power becomes heat)" value={fmt(load, 1)} unit="kW" />
          <Out label="Radiator area (one side)" value={fmt(rad)} unit="m²" note="Double-sided panels need about half." />
        </Box>
        <Box title="Thermal notes" ev="ESTIMATED">
          <ul>
            <li>No convection outside: heat leaves only by radiation, so radiators must face cold sky and be shielded from the hot surface.</li>
            <li>Regolith berms also insulate the hulls and tunnels against the large day–night swing.</li>
            <li>The model places radiator fins on the hub tower, the life-support drum and the power module for this reason.</li>
          </ul>
        </Box>
      </div>

      <h2>Radiation shielding</h2>
      <div className="grid2">
        <Box title="Regolith thickness versus dose" ev="SPECULATIVE">
          <div className="eq">D = D₀ · exp(−x / λ)       M = Σ ( A_i · x · ρ )</div>
          <p className="muted">Real shielding does not follow a single exponential: for galactic cosmic rays, secondary particles make thin shields less effective than the formula suggests. Use this to see scaling only; real dose needs transport codes and validation data.</p>
          <Num label="Regolith thickness x" unit="m" value={thick} onChange={setThick} min={0} max={5} step={0.25} />
          <Num label="Attenuation length λ (placeholder)" unit="m" value={lam} onChange={setLam} min={0.5} max={10} step={0.25} hint="Not a measured value" />
          <Num label="Unshielded surface dose D₀" unit="mSv/day" value={base} onChange={setBase} min={0.1} max={5} step={0.01} hint="Chang'e-4 measurement" />
          <Num label="Career limit" unit="mSv" value={limit} onChange={setLimit} min={100} max={1000} step={50} hint="NASA adopted 600 mSv (verify)" />
          <Out label="Dose behind shield" value={fmt(base * f, 2)} unit="mSv/day" note="Illustrative" />
          <Out label="Days on the surface to reach the limit" value={fmt(limit / (base * f))} unit="days" />
          <Out label="Regolith to cover all occupied modules to this thickness" value={fmt(regKg / 1000)} unit="tonnes" note={`Bulk density ${REGOLITH_DENSITY} kg/m³ (order of magnitude). Excludes the tower and tunnel covers; about ${shieldedMods.length} modules counted.`} />
        </Box>
        <Box title="Reference measurements" ev="MEASURED">
          <p>Chang'e-4 measured ≈1.37 mSv/day on the far-side surface<Cite ids={['zhang2020']} />. Solar particle events can add large short-term doses, so a heavily shielded shelter is needed independently of the long-term average.</p>
          <p className="muted">The “Hub tower” is not counted in the mass above because its upper part is not pressurised in this concept.</p>
          <p>Design implication shown in the 3D model: every drum has a berm ring and every tunnel has regolith bags piled on its flanks.</p>
        </Box>
      </div>

      <h2>Life support</h2>
      <div className="grid2">
        <Box title="Consumables per year" ev="ESTIMATED">
          <p className="muted">Per-person baselines are order-of-magnitude values from NASA life-support documents<Cite ids={['bvad']} />; check the source for exact figures.</p>
          <Num label="Crew size" value={crew} onChange={setCrew} min={1} max={16} hint={`Sleeping capacity at this step ≈ ${sleepCap(step)}`} />
          <Num label="Water recovery fraction" value={wRec} onChange={setWRec} min={0} max={0.99} step={0.01} hint="ISS-class systems recover most water" />
          <Num label="Oxygen loop closure" value={o2Rec} onChange={setO2Rec} min={0} max={0.9} step={0.05} hint="0 = no CO₂→O₂ recycling" />
          <Out label={`Oxygen use (≈${O2} kg/person/day)`} value={fmt(o2Year)} unit="kg/yr" />
          <Out label={`Water makeup (≈${WATER} kg/person/day potable)`} value={fmt(waterYear)} unit="kg/yr" />
          <Out label="Resupply mass if not made on site" value={fmt((o2Year + waterYear) / 1000, 2)} unit="t/yr" />
        </Box>
        <Box title="Oxygen from regolith (ISRU)" ev="SPECULATIVE">
          <div className="eq">m_regolith = m_O₂ / (f_O · y)</div>
          <p className="muted">Lunar regolith is roughly 43% oxygen by mass, locked in oxides<Cite ids={['heiken1991']} />. Extraction at scale has not been demonstrated on the Moon; the extraction yield below is a placeholder.</p>
          <Num label="Extraction yield y" value={yieldO2} onChange={setYield} min={0.01} max={0.4} step={0.01} hint="Fraction of the oxygen actually recovered" />
          <Out label="Regolith processed per kg of O₂" value={fmt(regPerKgO2, 0)} unit="kg" />
          <Out label={`Regolith for ${crew} crew's O₂ for a year`} value={fmt((crew * O2 * 365 * regPerKgO2) / 1000, 0)} unit="tonnes" />
          <p className="muted">Water ice at the poles (≈5.6 wt% in Cabeus ejecta<Cite ids={['colaprete2010']} />) may be an easier source in some places, if accessible.</p>
        </Box>
      </div>

      <h2>Economics</h2>
      <div className="grid2">
        <Box title="Delivery cost estimate" ev="SPECULATIVE">
          <div className="eq">Cost = M_surface × ($ per kg delivered)</div>
          <Num label="Cost to deliver 1 kg to the surface" unit="USD" value={cost} onChange={setCost} min={10000} step={50000} hint="Current commercial lunar delivery is of the order of a million USD per kg; future values uncertain" />
          <Out label="Surface mass at this step (default module masses)" value={fmt(kg / 1000, 1)} unit="t" note="Same default masses as the Mission tab." />
          <Out label="Delivery cost" value={fmt((kg * cost) / 1e9, 2)} unit="billion USD" />
          <Out label="… at 10× cheaper delivery" value={fmt((kg * cost) / 1e10, 2)} unit="billion USD" />
          <p className="muted">Excludes development, operations, crew and launch-insurance costs. Using local regolith for shielding avoids delivering that mass, which is why it matters economically.</p>
        </Box>
        <Box title="Helium-3: a caveat" ev="SPECULATIVE">
          <p>Helium-3 is present in lunar regolith at parts per billion concentration. Using it would need huge volumes of regolith processed and, importantly, fusion reactors that burn He-3, which do not exist yet. This platform does <b>not</b> assume any He-3 revenue; it is mentioned only because it often appears in lunar business cases.</p>
          <p className="muted">More realistic nearer-term economics: scientific access, technology demonstration, propellant (water ice) and services to other missions.</p>
        </Box>
      </div>

      <h2>Equations used (with units)</h2>
      <div className="eq">Rocket equation: m_f/m_0 = exp(−Δv/(g₀·Isp))      [Δv m/s, g₀ 9.80665 m/s², Isp s]</div>
      <div className="eq">Array area: A = P/(S·η·k)      [P W, S 1361 W/m², η and k dimensionless] → m²</div>
      <div className="eq">Battery: E = P·t/DoD, m = E/e      [P W, t h, e Wh/kg] → kg</div>
      <div className="eq">Radiator: A = Q/(ε·σ·(T⁴−T_s⁴))      [Q W, σ 5.67×10⁻⁸ W/m²/K⁴, T K] → m²</div>
      <div className="eq">Shield mass: M = A·x·ρ      [A m², x m, ρ ≈ 1500 kg/m³] → kg</div>
      <div className="eq">Shield dose: D = D₀·exp(−x/λ)      [illustrative only]</div>

      <h2>Assumptions to review</h2>
      <ul>
        <li>All modules are conceptual and inspired by a TV production set; dimensions beyond the CAD sheets are inferred (see development log).</li>
        <li>Per-module load, crew capacity and mass are planning assumptions, not design data.</li>
        <li>Calculators use first-order relations; none replaces thermal, radiation-transport or structural analysis.</li>
        <li>Reference module sizing: inner module {MOD['D1'].r! * 2} m diameter, 3.0 m interior height (CAD: 19'-9" overall, 7'-3" height).</li>
      </ul>

      <h2>References</h2>
      <RefList />
    </div>
  )
}
