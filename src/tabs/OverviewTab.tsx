import { MODS, STEPS } from '../data/habitat'
import { useStep } from '../data/sharedStep'
import { loadKw, sleepCap, modCount, tunCount, fmt } from '../data/models'
import { Ev, Cite, StepPicker, RefList } from '../ui/bits'
import type { Evidence } from '../data/habitat'

const CONSTRAINTS: { name: string; value: string; ev: Evidence; impact: string; refs?: string[] }[] = [
  { name: 'Vacuum', value: 'Effectively none: the Moon only has a tenuous exosphere', ev: 'MEASURED', impact: 'Everything habitable needs a sealed pressure hull. Hull leakage, seals and hatch integrity set the consumables budget.' },
  { name: 'Gravity', value: '1.62 m/s² (about 1/6 of Earth)', ev: 'MEASURED', impact: 'Long-term health effects at 1/6 g are not well known. Exercise and medical support are provided (medical drum).' },
  { name: 'Day–night cycle', value: '≈29.5 Earth days per cycle; ≈354 h of night at low latitudes', ev: 'MEASURED', impact: 'Long darkness dominates energy storage. This is why polar sites with long illumination are attractive.' },
  { name: 'Temperature extremes', value: 'Roughly −170 °C to +120 °C at the equator; permanently shadowed craters near the poles are far colder', ev: 'MEASURED', impact: 'Strong thermal control is needed: radiators, insulation and regolith cover.', refs: ['paige2010'] },
  { name: 'Radiation', value: '≈1.37 mSv/day dose equivalent measured by Chang\'e-4 on the far side (solar particle events add to this)', ev: 'MEASURED', impact: 'Regolith shielding on all pressurised volumes, and a storm shelter for solar particle events.', refs: ['zhang2020'] },
  { name: 'Micrometeoroids', value: 'Continuous small-impact flux with no atmosphere to slow it', ev: 'OBSERVED', impact: 'Hull and tunnel covers need impact protection; regolith bags help.' },
  { name: 'Lunar dust', value: 'Fine, abrasive, electrostatically clinging grains reported by Apollo crews', ev: 'OBSERVED', impact: 'Dedicated dust control: a regolith booth, suit lock and filtration.', refs: ['heiken1991'] },
  { name: 'Moonquakes', value: 'Shallow moonquakes recorded by the Apollo seismometers', ev: 'OBSERVED', impact: 'Flexible tunnel connections (bellows) and a foundation that tolerates shaking.', refs: ['heiken1991'] },
  { name: 'Low sun angle at the poles', value: 'Sun stays within about 1.5° of the horizon at the poles', ev: 'MEASURED', impact: 'Long shadows and low-angle solar arrays; vertical panel farms are one response.' },
  { name: 'Communication delay', value: '≈1.3 s one way to Earth; far side needs a relay', ev: 'MEASURED', impact: 'Local autonomy for routine operations; relay satellites for the far side and some polar sites.' },
  { name: 'Terrain and rocks', value: 'Boulders, craters and slopes vary strongly by site', ev: 'OBSERVED', impact: 'Landing pad site preparation and a berm; rover routes.' },
  { name: 'Resources', value: 'Regolith everywhere; water ice in some permanently shadowed craters (e.g. ~5.6 wt% in Cabeus ejecta)', ev: 'MEASURED', impact: 'Regolith is used for shielding. Water extraction and oxygen from oxides are possible but unproven at scale.', refs: ['colaprete2010'] },
]

const SYSTEMS: { name: string; where: string; what: string }[] = [
  { name: 'Structure and pressure shell', where: 'All drums, hub, junctions, tunnels', what: 'Cylindrical hulls and bellows tunnels hold the cabin atmosphere.' },
  { name: 'Environmental control and life support (ECLSS)', where: 'Life-Support Drum (M3)', what: 'Oxygen supply, CO₂ removal, water recovery, air recirculation.' },
  { name: 'Power generation and storage', where: 'Solar fields / farm, Power & Utility module (U1)', what: 'Solar arrays, batteries, power conditioning.' },
  { name: 'Thermal control', where: 'Radiators on hub, life-support drum and landed module', what: 'Rejects all electrical power as heat.' },
  { name: 'Radiation and impact shielding', where: 'Regolith berms and bag covers', what: 'Mass shielding around hulls and along tunnels.' },
  { name: 'Communications and data', where: 'Hub tower mast, landed module dish, ground dish', what: 'Link to Earth or relay; local network.' },
  { name: 'Habitation', where: 'Habitation Drum (M1)', what: 'Bunks, galley, dining, water storage.' },
  { name: 'Science and laboratory', where: 'Laboratory Drum (M2)', what: 'Sample analysis, regolith booth, experiments.' },
  { name: 'Food production (research)', where: 'Greenhouse Drum (M4)', what: 'Plant growth; supplements food, not a full supply.' },
  { name: 'Medical and exercise', where: 'Medical & Exercise Drum (M5)', what: 'Medical care and exercise countermeasures.' },
  { name: 'Logistics and maintenance', where: 'Storage, workshop and cargo modules', what: 'Spares, repair, cargo handling.' },
  { name: 'Surface access and mobility', where: 'Junction airlock stubs, pads, rovers, hangar', what: 'EVA entry points and surface vehicles.' },
]

const LAYERS = [
  ['1 · Pressure structure', 'Drum hulls, hub tower, junctions, bellows tunnels and hatches (CAD reference: hatch 0.94 × 1.92 m, floor platform ≈ 0.53 m).'],
  ['2 · Shielding layer', 'Regolith bags piled against hulls and along tunnel flanks; berm ring at each drum base.'],
  ['3 · Utility layer', 'Power, data and fluids routed through the hub and ring junctions.'],
  ['4 · Interior layer', 'Equipment racks, bunks, galley, laboratory benches on a raised floor with cargo-track rails.'],
  ['5 · Surface infrastructure', 'Landing pads with berms, solar fields, antennas, rovers, hangar.'],
  ['6 · Operations layer', 'Crew routines, maintenance, resupply cadence and logistics.'],
]

const AGENCIES: [string, string, string][] = [
  ['NASA (USA)', 'Artemis programme; Artemis Base Camp concept (surface habitat, mobility, power)', 'Planned; schedule changes often'],
  ['ESA (Europe)', 'Contributions to Artemis (Orion service module, Gateway elements); Argonaut lander concept; "Moon Village" idea', 'Concept / partner contributions'],
  ['CNSA (China) + partners', 'Chang\'e series (Chang\'e-4 far side landing; Chang\'e-6 far-side sample return); International Lunar Research Station (ILRS) with Russia', 'Chang\'e missions flown; ILRS planned'],
  ['ISRO (India)', 'Chandrayaan-3 soft landing near the south polar region (2023)', 'Flown'],
  ['JAXA (Japan)', 'SLIM precision lander (2024); contributions to Artemis (pressurised rover)', 'Flown / partner contributions'],
  ['Commercial', 'Landers delivered under NASA\'s Commercial Lunar Payload Services (e.g. Intuitive Machines IM-1, Firefly Blue Ghost)', 'Flown / ongoing'],
]

export default function OverviewTab() {
  const [step, setStep] = useStep(1)
  return (
    <div className="page wide-page">
      <div className="label">Overview</div>
      <h1 className="sm">A scalable lunar habitat, from one module to a settlement</h1>
      <p className="lead">This platform explores a surface habitat that starts as a single landed module and grows by plugging new pressurised modules into a hub through tunnels. Its geometry is inspired by the reference renders and CAD drawings supplied with the project. Everything here is a <b>proposed concept</b>, not an approved design, and every figure carries an evidence label.</p>
      <div className="toc">
        {['constraints', 'systems', 'layers', 'configuration', 'siting', 'agencies', 'sources'].map(a => <a key={a} href={'#ov-' + a}>{a}</a>)}
      </div>
      <img className="hero-img" src="reference/stage-3-complete.jpg" alt="Reference render of the fully grown base" />
      <p className="muted" style={{ marginTop: 6 }}>Reference render supplied by the project owner (growth end state).</p>

      <h2 id="ov-constraints">Why a lunar habitat is hard: 12 environmental constraints</h2>
      <table className="dt">
        <thead><tr><th>Constraint</th><th>Value / description</th><th>Evidence</th><th>Design implication</th></tr></thead>
        <tbody>{CONSTRAINTS.map(c => (
          <tr key={c.name}><td><b>{c.name}</b></td><td>{c.value}{c.refs && <Cite ids={c.refs} />}</td><td><Ev e={c.ev} /></td><td>{c.impact}</td></tr>
        ))}</tbody>
      </table>

      <h2 id="ov-systems">Functional systems</h2>
      <p>Each system is mapped to the physical module that hosts it in the 3D model.</p>
      <table className="dt">
        <thead><tr><th>System</th><th>Where it lives</th><th>What it does</th></tr></thead>
        <tbody>{SYSTEMS.map(s => <tr key={s.name}><td><b>{s.name}</b></td><td>{s.where}</td><td>{s.what}</td></tr>)}</tbody>
      </table>

      <h2 id="ov-layers">Architectural layers</h2>
      <div className="grid3">{LAYERS.map(([t, d]) => <div className="box" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>

      <h2 id="ov-configuration">Configuration at each growth step</h2>
      <StepPicker step={step} setStep={setStep} />
      <div className="grid3">
        <div className="box"><div className="label">Modules</div><h3>{modCount(step)} modules, {tunCount(step)} tunnels</h3></div>
        <div className="box"><div className="label">Sleeping capacity (assumed)</div><h3>{sleepCap(step)} crew</h3></div>
        <div className="box"><div className="label">Total power load (assumed)</div><h3>{fmt(loadKw(step), 1)} kW</h3></div>
      </div>
      <table className="dt">
        <thead><tr><th>Module</th><th>Type</th><th>Added at step</th><th>Load (kW, assumed)</th></tr></thead>
        <tbody>{MODS.map(m => (
          <tr key={m.id} className={m.step <= step ? 'cur' : ''} style={m.step > step ? { opacity: 0.35 } : undefined}>
            <td><b>{m.name}</b></td><td>{m.kind}</td><td>{m.step} · {STEPS[m.step].name}</td><td>{m.loadKw}</td>
          </tr>
        ))}</tbody>
      </table>
      <p className="muted">Load and capacity figures are planning assumptions (ESTIMATED). They are explained and made editable on the Engineering tab.</p>

      <h2 id="ov-siting">Surface habitat versus lava tube</h2>
      <table className="dt">
        <thead><tr><th>Aspect</th><th>Modular surface habitat (this model)</th><th>Lava tube or pit</th><th>Evidence</th></tr></thead>
        <tbody>
          <tr><td><b>Existence</b></td><td>Buildable anywhere with a landing site</td><td>Skylights observed (e.g. Marius Hills) but intact tubes are not confirmed<Cite ids={['haruyama2009']} /></td><td><Ev e="OBSERVED" /></td></tr>
          <tr><td><b>Radiation and micrometeoroid protection</b></td><td>Needs imported or local regolith mass on every hull</td><td>Natural rock roof could give large protection if the tube is stable</td><td><Ev e="ESTIMATED" /></td></tr>
          <tr><td><b>Thermal environment</b></td><td>Full thermal cycling at the surface</td><td>Interior temperature expected to be more stable</td><td><Ev e="MODELLED" /></td></tr>
          <tr><td><b>Access and construction</b></td><td>Straightforward by landers and rovers; incremental growth</td><td>Hard access via a skylight; stability and size unknown</td><td><Ev e="SPECULATIVE" /></td></tr>
          <tr><td><b>Scalability</b></td><td>Modular plug-in growth, as shown in 3D</td><td>Limited by the geometry of the tube</td><td><Ev e="ESTIMATED" /></td></tr>
        </tbody>
      </table>

      <h2 id="ov-agencies">Who is doing what</h2>
      <p className="muted">Public programme summaries; schedules change often, so verify with each agency before relying on them.</p>
      <table className="dt">
        <thead><tr><th>Agency</th><th>Relevant activity</th><th>Status</th></tr></thead>
        <tbody>{AGENCIES.map(a => <tr key={a[0]}><td><b>{a[0]}</b></td><td>{a[1]}</td><td>{a[2]}</td></tr>)}</tbody>
      </table>
      <p className="note">Landing sites and a weighted candidate comparison are on the <b>Lunar Atlas</b> tab. The 3D habitat and its growth timeline are on <b>Habitat Experience</b>.</p>

      <h2 id="ov-sources">Sources used on this page</h2>
      <RefList ids={['zhang2020', 'colaprete2010', 'paige2010', 'heiken1991', 'haruyama2009', 'artemis2020', 'jennings']} />
    </div>
  )
}
