// Habitat data model, revised from the reference material in "Reference Pictures".
// SOURCES: CAD sheets (Jamestown Phase 1: drum Ø≈6.0 m, interior height ≈2.2 m, hatch ≈0.94 x 1.92 m, floor platform ≈0.53 m,
// four flat hatch alcoves at 90°, neoprene bellows, cylindrical airlock) and the three growth renders (landed module ->
// hub tower + drums -> spoke-and-ring base). The references are a TV production set, NOT a validated engineering design:
// everything here is PROPOSED / conceptual. Coordinates: metres. x east, z south, y up. Angles: from +x toward +z.

export type Evidence = 'MEASURED' | 'OBSERVED' | 'MODELLED' | 'ESTIMATED' | 'PROPOSED' | 'SPECULATIVE'
export type Side = 'N' | 'S' | 'E' | 'W'
export type EqKind = 'tank' | 'box' | 'bench' | 'rack' | 'console' | 'bunk' | 'planter' | 'door' | 'table' | 'solar' | 'mast' | 'isru' | 'panel' | 'galley' | 'bags' | 'booth'

export interface EquipmentDef {
  id: string; label: string; kind: EqKind
  pos: [number, number]            // local x (outward) / z offset from module centre
  size: [number, number, number]   // w,h,d metres
  rotY?: number; color?: string
  desc: string; evidence: Evidence; refs?: string[]
}

export type ModKind = 'lander' | 'tower' | 'drum' | 'node' | 'box'

export interface Mod {
  id: string; name: string; short: string; kind: ModKind
  x: number; z: number; rot: number          // rot = world angle of local +x
  r?: number; w?: number; d?: number; h: number
  step: number
  purpose: string; activities: string[]; systems: string[]
  resources: string; environment: string
  loadKw: number; crewCap: number             // ASSUMED planning values (see Engineering tab)
  equipment: EquipmentDef[]
  exits?: number[]                            // local angles (circular modules) with a surface hatch
  mark?: string                               // hull marking (like M5/M9 in the renders)
}

export const FLOOR_Y = 0.5          // CAD: floor platform ≈ +21 in
export const DRUM_R = 3.0           // CAD: ≈19'-9" overall
export const DRUM_H = 3.4
export const CEIL_Y = 3.0           // CAD: 7'-3" interior height
export const TUN_IN = 1.8           // inner tunnel width
export const TUN_OUT = 2.4
export const DOOR_W = 1.4
export const DOOR_H = 2.2

const pol = (r: number, deg: number): [number, number] => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]
const rad = (deg: number) => (deg * Math.PI) / 180
const ENV = 'Pressurised, shirt-sleeve environment kept by the ECLSS. Target pressure, composition and temperature set-points are not yet specified (design decision pending).'

// equipment sitting against the hull in a quadrant (local angle a, deg), facing the centre
function quad(a: number, r = 2.15): { pos: [number, number]; rotY: number } {
  return { pos: [r * Math.cos(rad(a)), r * Math.sin(rad(a))], rotY: Math.PI / 2 - rad(a) }
}

let _n = 0
const eq = (id: string, label: string, kind: EqKind, at: { pos: [number, number]; rotY: number }, size: [number, number, number], desc: string, evidence: Evidence = 'PROPOSED', color?: string): EquipmentDef =>
  ({ id: id + (++_n), label, kind, pos: at.pos, size, rotY: at.rotY, desc, evidence, color })

const lat = (id: string, label: string, kind: EqKind, pos: [number, number], size: [number, number, number], desc: string, color?: string): EquipmentDef =>
  ({ id: id + (++_n), label, kind, pos, size, rotY: pos[1] < 0 ? Math.PI : 0, desc, evidence: 'PROPOSED', color })

// ---------------------------------------------------------------- modules
const D = (id: string, name: string, short: string, deg: number, step: number, mark: string, p: Partial<Mod> & Pick<Mod, 'purpose' | 'activities' | 'systems' | 'resources' | 'loadKw' | 'crewCap' | 'equipment'>): Mod => {
  const [x, z] = pol(13, deg)
  return { id, name, short, kind: 'drum', x, z, rot: rad(deg), r: DRUM_R, h: DRUM_H, step, environment: ENV, mark, ...p }
}

export const MODS: Mod[] = [
  // ---- Step 1: the single landed module ("semi scale" render)
  {
    id: 'L', name: 'Landed Habitat Module', short: 'Landed module', kind: 'lander', x: 13, z: 0, rot: 0, w: 7.2, d: 5.0, h: 5.2, step: 1, mark: 'M0',
    purpose: 'The first module on the surface and the seed of the whole base. A cylindrical pressurised hull delivered on its own landing stage, with solar arrays and a dish antenna on top. It carries an initial airlock, life support, sleeping and control equipment in one compact volume, so a small crew can live here before anything else exists.',
    activities: ['Initial crew habitation', 'Systems commissioning', 'EVA preparation', 'Communications'],
    systems: ['Pressure hull', 'Airlock and suit servicing', 'Compact ECLSS', 'Solar arrays and batteries', 'Dish antenna'],
    resources: 'Own solar arrays and batteries; consumables delivered with the module.',
    environment: ENV, loadKw: 6, crewCap: 2, exits: [0],
    equipment: [
      lat('L-bunk', 'Crew bunks', 'bunk', [-2.2, -1.1], [1.9, 0.9, 0.5], 'Folding bunks built from satin-aluminium extrusions, as in the reference interior views.'),
      lat('L-rack', 'Life-support rack', 'rack', [0.2, 1.2], [1.4, 1.9, 0.4], 'Compact air recirculation and water handling for a small crew.', '#c4c6c2'),
      lat('L-console', 'Control console', 'console', [-2.4, 1.2], [1.1, 1.0, 0.4], 'Main control panel for habitat and landing-stage systems.', '#4a4a48'),
      lat('L-suit', 'Suit storage & EVA gear', 'rack', [2.2, -1.1], [1.0, 1.9, 0.4], 'Suit storage and servicing next to the exterior hatch.', '#9a9c98'),
    ],
  },
  // ---- Step 2: hub tower
  {
    id: 'T', name: 'Hub Tower', short: 'Hub tower', kind: 'tower', x: 0, z: 0, rot: 0, r: 3.6, h: 9, step: 2, mark: 'HUB',
    purpose: 'Central tower: the junction where eight pressurised spokes meet, so any module can be isolated if another fails. Houses operations and communications and carries the antenna mast. Its blue facets are solar panels, following the reference renders.',
    activities: ['Operations and monitoring', 'Communications with Earth and surface assets', 'Emergency coordination'],
    systems: ['Command and data handling', 'Communications equipment', 'Power conditioning', 'Antenna mast'],
    resources: 'Power and data trunk lines to all spokes.',
    environment: ENV, loadKw: 4, crewCap: 2,
    equipment: [
      { id: 'T-core', label: 'Core: power distribution & ladder', kind: 'rack', pos: [0, 0], size: [1.1, 2.6, 1.1], color: '#8d8f8b', desc: 'Central core carrying cabling, power distribution and the ladder to the upper deck. (Upper deck not modelled.)', evidence: 'PROPOSED' },
      { id: 'T-c1', label: 'Operations console', kind: 'console', pos: [2.9 * Math.cos(rad(22.5)), 2.9 * Math.sin(rad(22.5))], size: [0.8, 1.0, 0.4], rotY: Math.PI / 2 - rad(22.5), color: '#4a4a48', desc: 'Monitoring of habitat systems.', evidence: 'PROPOSED' },
      { id: 'T-c2', label: 'Communications rack', kind: 'rack', pos: [2.9 * Math.cos(rad(112.5)), 2.9 * Math.sin(rad(112.5))], size: [0.8, 2.0, 0.4], rotY: Math.PI / 2 - rad(112.5), color: '#3a3a38', desc: 'Radio-frequency equipment. Earth visibility depends strongly on the site; polar sites may need relay satellites.', evidence: 'PROPOSED' },
      { id: 'T-c3', label: 'Surface-asset console', kind: 'console', pos: [2.9 * Math.cos(rad(202.5)), 2.9 * Math.sin(rad(202.5))], size: [0.8, 1.0, 0.4], rotY: Math.PI / 2 - rad(202.5), color: '#4a4a48', desc: 'Supervision of rovers and robotic assets.', evidence: 'PROPOSED' },
    ],
  },
  D('D1', 'Habitation Drum', 'Habitation', 180, 3, 'M1', {
    purpose: 'Main living space following the CAD Phase 1 drum: four-fold plan with a central aisle on cargo-track rails, bunks, galley and water storage against the hull. Where the crew sleeps, eats and relaxes.',
    activities: ['Sleeping and rest', 'Meal preparation and dining', 'Hygiene', 'Crew meetings'],
    systems: ['Air recirculation', 'Potable water supply', 'Lighting', 'Greywater collection'],
    resources: 'Power, potable water, cabin air supply and return, data.', loadKw: 5, crewCap: 8,
    equipment: [
      eq('d1-bunks', 'Crew bunks', 'bunk', quad(45), [2.0, 1.1, 0.9], 'Stacked bunks in satin-aluminium extrusions with privacy curtains, as in the CAD interior views. Bunk count scales with crew size.'),
      eq('d1-galley', 'Galley unit', 'galley', quad(135), [2.0, 2.0, 0.6], 'Galley wall with cabinet grid, window, hot-water dispensers and a stowage panel, modelled on the CAD galley detail sheet.'),
      eq('d1-bags', 'Water & stores bags', 'bags', quad(225), [1.6, 2.0, 0.7], 'Cloth water and consumables bags on an aluminium rack, as shown in the interior views.'),
      eq('d1-table', 'Dining table & stools', 'table', quad(315, 1.7), [1.5, 0.75, 0.9], 'Laminate table with aluminium edging and stools. Shared meals support crew cohesion on long missions.'),
    ],
  }),
  D('D2', 'Laboratory Drum', 'Laboratory', 225, 4, 'M2', {
    purpose: 'Analysis of regolith and rock samples, materials and biological experiments, and technology testing. Contains the regolith booth, a sealed enclosure where dusty samples are handled away from the cabin air.',
    activities: ['Sample analysis', 'Materials and regolith testing', 'Experiments', 'Equipment maintenance'],
    systems: ['Sealed regolith booth', 'Dedicated data acquisition', 'Particulate filtration'],
    resources: 'Power, data, ventilation, sample storage.', loadKw: 8, crewCap: 3,
    equipment: [
      eq('d2-bench', 'Laboratory bench', 'bench', quad(45), [2.2, 0.9, 0.8], 'General laboratory work surface.'),
      eq('d2-booth', 'Regolith booth', 'booth', quad(135), [1.6, 2.0, 0.9], 'Mill-finish aluminium enclosure for handling samples; lunar dust is abrasive and hazardous if inhaled, so contained handling matters (labelled "regolith booth" in the CAD interior views).'),
      eq('d2-instr', 'Analytical instrument rack', 'rack', quad(225), [0.9, 2.0, 1.6], 'Placeholder for instruments such as spectrometers or microscopes. No selection made.', 'PROPOSED', '#3a3a38'),
      eq('d2-sample', 'Sample storage', 'box', quad(315), [1.0, 1.1, 1.3], 'Cabinets for returned and collected samples.'),
    ],
  }),
  D('D3', 'Life-Support Drum', 'Life support', 135, 4, 'M3', {
    purpose: 'Environmental control and life support: oxygen, carbon dioxide removal, water recovery and air recirculation. Fuel cells and power distribution are racked here, as in the CAD cutaway.',
    activities: ['Atmosphere control', 'Water processing', 'Maintenance and repair'],
    systems: ['Oxygen generation and storage', 'CO2 removal', 'Water recovery', 'Air recirculation', 'Fuel cells and power distribution'],
    resources: 'Continuous power; water and gas storage.', loadKw: 12, crewCap: 1,
    equipment: [
      eq('d3-o2', 'Oxygen storage tanks', 'tank', quad(45), [0.9, 2.1, 0.9], 'Stores oxygen for breathing and for emergencies. Sizing depends on crew size, leakage and resupply.', 'PROPOSED', '#d6d4cf'),
      eq('d3-co2', 'CO₂ removal unit', 'box', quad(135), [1.6, 1.8, 0.9], 'Removes carbon dioxide from cabin air. Amine- and zeolite-based systems are used on the ISS; none is selected here.', 'PROPOSED', '#7d7b77'),
      eq('d3-water', 'Water recovery unit', 'rack', quad(225), [1.2, 2.0, 1.3], 'Recovers water from urine, condensate and wash water. Real recovery efficiency depends on the design.', 'PROPOSED', '#9a9894'),
      eq('d3-fc', 'Fuel cells & power distribution', 'rack', quad(315), [1.4, 2.0, 0.8], 'Fuel cells and distribution panels, as in the CAD cutaway ("fuel cells and power distribution").', 'PROPOSED', '#3a3a38'),
    ],
  }),
  D('D4', 'Greenhouse Drum', 'Greenhouse', 270, 5, 'M4', {
    purpose: 'Plant cultivation for research and to supplement crew food. A bioregenerative life-support element and a research topic, not a proven stand-alone food supply.',
    activities: ['Plant growth experiments', 'Food supplementation', 'Atmosphere and water regeneration research'],
    systems: ['Grow lighting', 'Irrigation and nutrients', 'Humidity control'],
    resources: 'High power demand for lighting; water, nutrients, CO2.', loadKw: 18, crewCap: 1,
    equipment: [
      eq('d4-a', 'Planting bed A', 'planter', quad(45, 2.0), [2.0, 0.6, 0.9], 'Plant growth bed. Crop choice and yield on the Moon are subjects of research.'),
      eq('d4-b', 'Planting bed B', 'planter', quad(135, 2.0), [2.0, 0.6, 0.9], 'Plant growth bed.'),
      eq('d4-c', 'Planting bed C', 'planter', quad(225, 2.0), [2.0, 0.6, 0.9], 'Plant growth bed.'),
      eq('d4-w', 'Nutrient & water tank', 'tank', quad(315), [0.9, 1.6, 0.9], 'Supplies irrigation water and nutrients.', 'PROPOSED', '#bdbbb6'),
    ],
  }),
  D('D5', 'Medical & Exercise Drum', 'Medical / exercise', 90, 5, 'M5', {
    purpose: 'Crew health: a medical bay for treatment and monitoring and an exercise area. Exercise is a countermeasure against bone and muscle loss; its effectiveness at lunar gravity is still being studied.',
    activities: ['Medical care', 'Exercise', 'Crew recreation', 'Personal storage'],
    systems: ['Medical equipment', 'Exercise equipment', 'Privacy partitions'],
    resources: 'Power, data, medical supplies.', loadKw: 4, crewCap: 4,
    equipment: [
      eq('d5-bed', 'Medical bed', 'bunk', quad(45), [2.0, 1.0, 0.9], 'Examination and treatment bed.'),
      eq('d5-gym', 'Exercise station', 'box', quad(135), [1.4, 1.3, 1.0], 'Resistive and aerobic exercise equipment.', 'PROPOSED', '#6d6b67'),
      eq('d5-med', 'Medical cabinets', 'rack', quad(225), [0.9, 2.0, 1.5], 'Stowage for medical supplies.', 'PROPOSED', '#bdbbb6'),
      eq('d5-store', 'Personal storage', 'box', quad(315), [1.2, 1.4, 1.0], 'Lockers for personal items ("personal storage" in the CAD cutaway).'),
    ],
  }),
  // ---- Step 6: boxy utility modules (renders: grey box modules with gold, solar-covered roofs)
  ...[['U1', 'Power & Utility Module', 'Power / utility', 45, 'U1'], ['U2', 'Storage & Spares Module', 'Storage', 315, 'U2']].map(([id, name, short, deg, mark], i): Mod => {
    const [x, z] = pol(13, deg as number)
    return {
      id: id as string, name: name as string, short: short as string, kind: 'box', x, z, rot: rad(deg as number), w: 6.2, d: 4.4, h: 3.4, step: 6, mark: mark as string, environment: ENV,
      purpose: i === 0 ? 'Electrical power conditioning, battery storage and thermal-control interfaces, kept apart from the living drums.' : 'Stowage for spares, consumables and emergency supplies, with sample regolith-shielding panels.',
      activities: i === 0 ? ['Power distribution', 'Battery monitoring', 'Maintenance'] : ['Inventory management', 'Spares storage', 'Emergency supplies'],
      systems: i === 0 ? ['Power management and distribution', 'Battery storage', 'Thermal rejection interface'] : ['Inventory tracking', 'Fire detection'],
      resources: i === 0 ? 'Receives power from the solar farm.' : 'Low power.', loadKw: i === 0 ? 3 : 1, crewCap: 0,
      equipment: i === 0 ? [
        lat('u1-batt', 'Battery storage bank', 'rack', [0.4, -1.25], [3.2, 1.9, 0.9], 'Stores solar energy through darkness. Storage needed depends on the site illumination profile.', '#3a3a38'),
        lat('u1-pcu', 'Power conversion unit', 'box', [0.4, 1.25], [1.8, 1.8, 0.9], 'Converts and regulates power between generation, storage and loads.', '#5a5956'),
      ] : [
        lat('u2-rack', 'Spares & consumables racks', 'rack', [0.4, -1.25], [3.6, 2.1, 0.9], 'General stowage racks.', '#8a8884'),
        lat('u2-shield', 'Regolith shielding panels', 'panel', [0.4, 1.25], [1.8, 1.4, 1.2], 'Sample shielding panels filled with regolith. Mass shielding reduces radiation dose; the amount needed depends on the radiation environment and dose targets.', '#8c857a'),
      ],
    }
  }),
  // ---- Steps 7–8: ring nodes (cylindrical junction hubs)
  ...Array.from({ length: 8 }, (_, k): Mod => {
    const [x, z] = pol(27, k * 45)
    return {
      id: 'N' + k, name: `Ring Junction ${k + 1}`, short: `Junction ${k + 1}`, kind: 'node', x, z, rot: rad(k * 45), r: 2.3, h: 3.4, step: k <= 4 ? 7 : 8, mark: 'J' + (k + 1),
      purpose: 'Junction hub on the outer ring: joins an inner spoke, the two neighbouring ring tunnels and, where present, an outer module. The ring gives a second route between modules, so the loss of one tunnel does not cut the base in two.',
      activities: ['Crew transit', 'Isolation of damaged sections'], systems: ['Pressure doors', 'Utility trunk lines', 'Fire detection'],
      resources: 'Power and data trunks.', environment: ENV, loadKw: 0.5, crewCap: 0, equipment: [], exits: [0, 1, 3, 5, 7].includes(k) ? [0] : [],
    }
  }),
  // ---- Step 8: outer modules
  ...[['O1', 'Workshop & Maintenance Hangar', 'Workshop', 90, 'W1'], ['O2', 'Cargo & Logistics Module', 'Cargo', 180, 'C1'], ['O3', 'Regolith Processing Module', 'ISRU', 270, 'P1']].map(([id, name, short, deg, mark], i): Mod => {
    const [x, z] = pol(37.5, deg as number)
    return {
      id: id as string, name: name as string, short: short as string, kind: 'box', x, z, rot: rad(deg as number), w: 7.4, d: 4.8, h: 3.4, step: 8, mark: mark as string, environment: ENV,
      purpose: i === 0 ? 'Repair and maintenance of rovers, suits and equipment.' : i === 1 ? 'Receiving, sorting and storing cargo delivered by landers.' : 'Small-scale regolith processing: oxygen extraction and construction-material tests. Full-scale lunar ISRU has not yet been demonstrated; this is a proposed technology-test facility.',
      activities: i === 0 ? ['Equipment repair', 'Suit servicing'] : i === 1 ? ['Cargo handling', 'Inventory'] : ['Regolith excavation tests', 'Oxygen extraction tests'],
      systems: i === 2 ? ['Regolith feed', 'Reactor (concept)', 'Product storage'] : ['Overhead lifting gear', 'Tool storage'],
      resources: i === 2 ? 'High power demand during operation.' : 'Moderate power.', loadKw: i === 2 ? 15 : i === 0 ? 6 : 1, crewCap: 0,
      equipment: i === 0 ? [
        lat('o1-bench', 'Workshop bench', 'bench', [0.5, -1.25], [3.6, 0.9, 0.9], 'Maintenance work surface.', '#c8c6c1'),
        lat('o1-tools', 'Tool & spares rack', 'rack', [0.5, 1.25], [3.0, 2.0, 0.7], 'Tools and spare parts.', '#8a8884'),
      ] : i === 1 ? [
        lat('o2-rack', 'Cargo racks', 'rack', [0.5, -1.25], [4.4, 2.1, 0.8], 'Cargo stowage.', '#8a8884'),
        lat('o2-bags', 'Cargo transfer bags', 'bags', [0.5, 1.25], [3.0, 1.6, 0.8], 'Soft cargo bags, as in the reference interior views.'),
      ] : [
        lat('o3-unit', 'Regolith-processing test unit', 'tank', [0.5, 0], [1.8, 2.4, 1.8], 'Oxygen-extraction / regolith-processing demonstrator. Large-scale lunar ISRU has not been demonstrated; this is a proposed technology-test unit.', '#8c857a'),
        lat('o3-feed', 'Regolith feed hopper', 'box', [0.5, 1.3], [1.6, 1.6, 0.9], 'Feeds excavated regolith to the processor.', '#6d6b67'),
      ],
    }
  }),
]
MODS.find(m => m.id === 'O3')!.equipment[0].evidence = 'SPECULATIVE'

export const MOD = Object.fromEntries(MODS.map(m => [m.id, m])) as Record<string, Mod>

// ---------------------------------------------------------------- tunnels
export interface Tunnel { id: string; a: string; b: string; step: number; kind: 'spoke' | 'ring' | 'branch' }
const spokes: [string, string, number][] = [['T', 'L', 2], ['T', 'D1', 3], ['T', 'D2', 4], ['T', 'D3', 4], ['T', 'D4', 5], ['T', 'D5', 5], ['T', 'U1', 6], ['T', 'U2', 6]]
export const TUNNELS: Tunnel[] = [
  ...spokes.map(([a, b, s]): Tunnel => ({ id: `${a}-${b}`, a, b, step: s, kind: 'spoke' })),
  ...([['L', 'N0'], ['U1', 'N1'], ['D5', 'N2'], ['D3', 'N3'], ['D1', 'N4'], ['D2', 'N5'], ['D4', 'N6'], ['U2', 'N7']] as [string, string][])
    .map(([a, b]): Tunnel => ({ id: `${a}-${b}`, a, b, step: MOD[b].step, kind: 'spoke' })),
  ...Array.from({ length: 8 }, (_, k): Tunnel => ({ id: `ring${k}`, a: 'N' + k, b: 'N' + ((k + 1) % 8), step: k <= 3 ? 7 : 8, kind: 'ring' })),
  { id: 'N2-O1', a: 'N2', b: 'O1', step: 8, kind: 'branch' },
  { id: 'N4-O2', a: 'N4', b: 'O2', step: 8, kind: 'branch' },
  { id: 'N6-O3', a: 'N6', b: 'O3', step: 8, kind: 'branch' },
]

// ---------------------------------------------------------------- growth steps
export interface Step { id: number; name: string; phase: string; summary: string; adds: string[] }
export const STEPS: Step[] = [
  { id: 0, name: 'Site preparation', phase: 'Phase 1', summary: 'Robots prepare a landing pad, a first solar field, a dish antenna and a cargo dump. No pressurised volume yet.', adds: ['Landing pad', 'Solar field', 'Dish antenna', 'Cargo'] },
  { id: 1, name: 'Landed habitat module', phase: 'Phase 2', summary: 'The first and only module: a self-contained landed hull with airlock, life support and bunks. Crew can live here alone.', adds: ['Landed module'] },
  { id: 2, name: 'Hub tower & first spoke', phase: 'Phase 3', summary: 'A central hub tower is built 13 m away, with a pressurised tunnel to the landed module. The hub gives eight future connection points.', adds: ['Hub tower', 'Tunnel to landed module'] },
  { id: 3, name: 'Habitation drum', phase: 'Phase 3', summary: 'First CAD-style drum: bunks, galley and water storage. Habitation moves out of the landed module.', adds: ['Habitation drum', 'Spoke tunnel'] },
  { id: 4, name: 'Laboratory & life-support drums', phase: 'Phase 4', summary: 'Two further drums on the inner circle: science and the main ECLSS.', adds: ['Laboratory drum', 'Life-support drum', '2 tunnels'] },
  { id: 5, name: 'Greenhouse & medical drums', phase: 'Phase 4', summary: 'Greenhouse and medical/exercise drums complete the inner circle of drums.', adds: ['Greenhouse drum', 'Medical drum', '2 tunnels'] },
  { id: 6, name: 'Power & storage modules', phase: 'Phase 5', summary: 'Two box modules for power and spares fill the remaining hub spokes. All eight hub ports are now in use.', adds: ['Power module', 'Storage module', '2 tunnels'] },
  { id: 7, name: 'Outer ring (first half)', phase: 'Phase 5', summary: 'Junction hubs and ring tunnels start to circle the inner base, with outward spokes from each drum.', adds: ['5 junctions', '4 ring tunnels', '5 spokes'] },
  { id: 8, name: 'Outer ring complete & outer modules', phase: 'Phase 6', summary: 'The ring closes, giving redundant routes. Workshop, cargo and regolith-processing modules are added outside.', adds: ['3 junctions', '4 ring tunnels', '3 outer modules'] },
  { id: 9, name: 'Surface infrastructure', phase: 'Phase 6', summary: 'Bermed landing pads, a solar farm, a hangar and a gantry complete the settlement. Shown as an illustrative end state.', adds: ['Bermed pads', 'Solar farm', 'Hangar', 'Gantry'] },
]
export const MAX_STEP = STEPS.length - 1

// ---------------------------------------------------------------- geometry helpers
export interface Hit { x: number; z: number; side?: Side; off?: number }
export const isCircle = (m: Mod) => m.kind !== 'box' && m.kind !== 'lander'
export const posAt = (m: Mod, k = 1): [number, number] => [m.x * k, m.z * k]

// point where a world-direction ray from the module centre meets its footprint
export function hullPoint(m: Mod, ang: number, cx = m.x, cz = m.z): Hit {
  if (isCircle(m)) return { x: cx + m.r! * Math.cos(ang), z: cz + m.r! * Math.sin(ang) }
  const hw = m.w! / 2, hd = m.d! / 2
  const a = ang - m.rot
  const dx = Math.cos(a), dz = Math.sin(a)
  const t = Math.min(Math.abs(dx) > 1e-9 ? hw / Math.abs(dx) : Infinity, Math.abs(dz) > 1e-9 ? hd / Math.abs(dz) : Infinity)
  const lx = dx * t, lz = dz * t
  const c = Math.cos(m.rot), s = Math.sin(m.rot)
  const onX = Math.abs(Math.abs(lx) - hw) < 1e-6
  return { x: cx + lx * c - lz * s, z: cz + lx * s + lz * c, side: onX ? (lx > 0 ? 'E' : 'W') : lz > 0 ? 'S' : 'N', off: onX ? lz : lx }
}

export interface TGeo { pa: Hit; pb: Hit; ang: number; len: number; mx: number; mz: number }
export function tunnelGeo(t: Tunnel, k = 1): TGeo {
  const A = MOD[t.a], B = MOD[t.b]
  const [ax, az] = posAt(A, k), [bx, bz] = posAt(B, k)
  const ang = Math.atan2(bz - az, bx - ax)
  const pa = hullPoint(A, ang, ax, az), pb = hullPoint(B, ang + Math.PI, bx, bz)
  return { pa, pb, ang, len: Math.hypot(pb.x - pa.x, pb.z - pa.z), mx: (pa.x + pb.x) / 2, mz: (pa.z + pb.z) / 2 }
}
export const TGEO: Record<string, TGeo> = Object.fromEntries(TUNNELS.map(t => [t.id, tunnelGeo(t)]))

export const modsAt = (step: number) => MODS.filter(m => m.step <= step)
export const tunnelsAt = (step: number) => TUNNELS.filter(t => t.step <= step)

export interface Port { local: number; side?: Side; off?: number; tunnel: string; exit?: boolean }
// ports of a module for the tunnels visible at this step (local angle about the module centre, or wall side/offset for boxes)
export function portsOf(m: Mod, step: number): Port[] {
  const out: Port[] = []
  for (const t of tunnelsAt(step)) {
    if (t.a !== m.id && t.b !== m.id) continue
    const g = TGEO[t.id]
    const world = t.a === m.id ? g.ang : g.ang + Math.PI
    const h = t.a === m.id ? g.pa : g.pb
    out.push({ local: world - m.rot, side: h.side, off: h.off, tunnel: t.id })
  }
  return out
}

// wall boxes (local, centre origin) for rectangular modules; doors on given sides
export interface Box { x: number; y: number; z: number; w: number; h: number; d: number }
export function rectWalls(w: number, d: number, h: number, doors: { side: Side; off: number }[]): Box[] {
  const T = 0.2, out: Box[] = []
  for (const side of ['N', 'S', 'E', 'W'] as Side[]) {
    const horiz = side === 'N' || side === 'S'
    const len = horiz ? w : d
    const fixed = side === 'N' ? -d / 2 + T / 2 : side === 'S' ? d / 2 - T / 2 : side === 'W' ? -w / 2 + T / 2 : w / 2 - T / 2
    const ds = doors.filter(q => q.side === side).sort((a, b) => a.off - b.off)
    const push = (a: number, b: number, y0: number, y1: number) => {
      if (b - a < 0.001) return
      const mid = (a + b) / 2, l = b - a, y = (y0 + y1) / 2
      out.push(horiz ? { x: mid, y, z: fixed, w: l, h: y1 - y0, d: T } : { x: fixed, y, z: mid, w: T, h: y1 - y0, d: l })
    }
    let cur = -len / 2
    for (const q of ds) { push(cur, q.off - DOOR_W / 2, 0, h); push(q.off - DOOR_W / 2, q.off + DOOR_W / 2, FLOOR_Y + DOOR_H, h); cur = q.off + DOOR_W / 2 }
    push(cur, len / 2, 0, h)
  }
  return out
}

// ---------------------------------------------------------------- navigation (walkthrough)
export interface Shape { t: 'c' | 'r'; x: number; z: number; r?: number; hx?: number; hz?: number; rot?: number }
const inShape = (s: Shape, px: number, pz: number) => {
  if (s.t === 'c') return (px - s.x) ** 2 + (pz - s.z) ** 2 <= s.r! ** 2
  const dx = px - s.x, dz = pz - s.z, c = Math.cos(s.rot!), sn = Math.sin(s.rot!)
  return Math.abs(dx * c + dz * sn) <= s.hx! && Math.abs(-dx * sn + dz * c) <= s.hz!
}
export interface Nav { allowed(x: number, z: number): boolean; inside(x: number, z: number): boolean; roomAt(x: number, z: number): string | null }

export function buildNav(step: number): Nav {
  const interior: Shape[] = [], blocked: Shape[] = [], obst: Shape[] = [], foot: { id: string; s: Shape }[] = []
  const mods = modsAt(step)
  for (const m of mods) {
    const ports = portsOf(m, step)
    if (isCircle(m)) {
      interior.push({ t: 'c', x: m.x, z: m.z, r: m.r! - 0.4 })
      blocked.push({ t: 'c', x: m.x, z: m.z, r: m.r! + 0.45 })
      foot.push({ id: m.id, s: { t: 'c', x: m.x, z: m.z, r: m.r! } })
    } else {
      const R = m.d! / 2, ya = m.kind === 'lander' ? 2.3 : 2.0
      const hz = Math.sqrt(Math.max(0.2, (R - 0.12) ** 2 - (ya - FLOOR_Y) ** 2)) - 0.3
      interior.push({ t: 'r', x: m.x, z: m.z, hx: m.w! / 2 - 0.4, hz, rot: m.rot })
      blocked.push({ t: 'r', x: m.x, z: m.z, hx: m.w! / 2 + 0.45, hz: m.d! / 2 + 0.45, rot: m.rot })
      foot.push({ id: m.id, s: { t: 'r', x: m.x, z: m.z, hx: m.w! / 2, hz: m.d! / 2, rot: m.rot } })
    }
    // openings: tunnel mouths and surface-exit stubs
    const same = (p: number, q: number) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q))) < 0.08
    for (const p of ports) {
      const ang = p.local + m.rot, h = hullPoint(m, ang)
      interior.push({ t: 'r', x: h.x, z: h.z, hx: 0.8, hz: 0.6, rot: ang })
    }
    for (const e of m.exits ?? []) {
      if (ports.some(p => same(p.local, e))) continue
      const ang = e + m.rot, h = hullPoint(m, ang), dx = Math.cos(ang), dz = Math.sin(ang)
      interior.push({ t: 'r', x: h.x + dx * 1.9, z: h.z + dz * 1.9, hx: 2.1, hz: 0.6, rot: ang })
      foot.push({ id: m.id, s: { t: 'r', x: h.x + dx * 1.45, z: h.z + dz * 1.45, hx: 1.45, hz: 0.65, rot: ang } })
    }
    for (const e of m.equipment) {
      const c = Math.cos(m.rot), s = Math.sin(m.rot)
      obst.push({ t: 'r', x: m.x + e.pos[0] * c - e.pos[1] * s, z: m.z + e.pos[0] * s + e.pos[1] * c, hx: e.size[0] / 2 + 0.22, hz: e.size[2] / 2 + 0.22, rot: m.rot - (e.rotY ?? 0) })
    }
    if (m.kind === 'tower') obst.push({ t: 'c', x: m.x, z: m.z, r: 1.0 })
  }
  for (const t of tunnelsAt(step)) {
    const g = TGEO[t.id]
    interior.push({ t: 'r', x: g.mx, z: g.mz, hx: g.len / 2 + 0.4, hz: 0.6, rot: g.ang })
    blocked.push({ t: 'r', x: g.mx, z: g.mz, hx: g.len / 2, hz: 1.2 + 0.45, rot: g.ang })
    foot.push({ id: 'tunnel:' + t.id, s: { t: 'r', x: g.mx, z: g.mz, hx: g.len / 2, hz: 1.2, rot: g.ang } })
  }
  const any = (arr: Shape[], x: number, z: number) => arr.some(s => inShape(s, x, z))
  return {
    allowed: (x, z) => !any(obst, x, z) && (any(interior, x, z) || !any(blocked, x, z)) && x * x + z * z < 160 * 160,
    inside: (x, z) => foot.some(f => inShape(f.s, x, z)),
    roomAt: (x, z) => foot.find(f => inShape(f.s, x, z))?.id ?? null,
  }
}

// guided tour: visit modules in growth order through the tunnels
export interface TourPoint { x: number; z: number; stop?: string }
export function buildTour(step: number): TourPoint[] {
  const mods = modsAt(step).filter(m => m.kind !== 'node')
  const ts = tunnelsAt(step)
  const route = (from: string, to: string): TourPoint[] => {
    const prev: Record<string, { id: string; t: Tunnel } | null> = { [from]: null }
    const q = [from]
    while (q.length) {
      const c = q.shift()!
      if (c === to) break
      for (const t of ts) {
        const o = t.a === c ? t.b : t.b === c ? t.a : null
        if (o && !(o in prev)) { prev[o] = { id: c, t }; q.push(o) }
      }
    }
    if (!(to in prev)) return []
    const chain: { t: Tunnel; fwd: boolean }[] = []
    for (let c = to; prev[c]; c = prev[c]!.id) chain.unshift({ t: prev[c]!.t, fwd: prev[c]!.t.b === c })
    const pts: TourPoint[] = []
    for (const { t, fwd } of chain) {
      const g = TGEO[t.id]
      const A = fwd ? g.pa : g.pb, B = fwd ? g.pb : g.pa
      const inA = { x: A.x - (B.x - A.x) / g.len * 0.9, z: A.z - (B.z - A.z) / g.len * 0.9 }
      pts.push(inA, { x: A.x, z: A.z }, { x: B.x, z: B.z })
    }
    return pts
  }
  const pts: TourPoint[] = []
  let cur: Mod | null = null
  for (const m of mods) {
    if (cur) pts.push(...route(cur.id, m.id))
    // stop point: module centre (tower: just inside, off the core)
    pts.push(m.kind === 'tower' ? { x: m.x + 1.4, z: m.z + 0.0, stop: m.id } : { x: m.x, z: m.z, stop: m.id })
    cur = m
  }
  return pts
}

export function extentAt(step: number) {
  const ms = modsAt(step)
  if (!ms.length) return { cx: -10, cz: 10, r: 22 }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
  for (const m of ms) { const e = isCircle(m) ? m.r! : Math.max(m.w!, m.d!) / 2; x0 = Math.min(x0, m.x - e); x1 = Math.max(x1, m.x + e); z0 = Math.min(z0, m.z - e); z1 = Math.max(z1, m.z + e) }
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, r: Math.max(14, Math.hypot(x1 - x0, z1 - z0) / 2) }
}

// ---------------------------------------------------------------- surface infrastructure (outside the pressurised cluster)
export interface ExtItem {
  id: string; label: string; kind: 'pad' | 'solarfield' | 'solarfarm' | 'cargo' | 'rover' | 'hangar' | 'gantry' | 'dish' | 'lander'
  x: number; z: number; rot?: number; step: number; n?: number
  desc: string; evidence: Evidence
}
export const EXTERIOR: ExtItem[] = [
  { id: 'x-pad-a', label: 'Landing pad A (bermed)', kind: 'pad', x: -48, z: 34, step: 0, evidence: 'PROPOSED', desc: 'Flat pad ringed by a regolith berm, as in the "complete scaled version" render. The berm helps contain ejecta thrown up by descent engines. Pad dimensions here are illustrative, not an engineered design.' },
  { id: 'x-lander-a', label: 'Cargo lander on pad A', kind: 'lander', x: -48, z: 34, step: 0, evidence: 'PROPOSED', desc: 'A delivery lander awaiting unloading. Generic placeholder shape (no specific vehicle is modelled).' },
  { id: 'x-solar-1', label: 'Initial solar field', kind: 'solarfield', x: -30, z: -26, step: 0, n: 6, evidence: 'PROPOSED', desc: 'First solar array field on the surface, wired to the landed module. Panel count and area are illustrative; the real sizing depends on the power budget (see Engineering tab) and the site illumination.' },
  { id: 'x-dish-0', label: 'Ground communications dish', kind: 'dish', x: -22, z: -10, step: 0, evidence: 'PROPOSED', desc: 'Dish antenna for the link to Earth or to a relay satellite. Visibility of Earth depends on the site.' },
  { id: 'x-cargo-1', label: 'Cargo staging area', kind: 'cargo', x: -10, z: 28, step: 0, evidence: 'PROPOSED', desc: 'Unpressurised cargo and equipment crates staged near the landing pad.' },
  { id: 'x-rover-1', label: 'Utility rover', kind: 'rover', x: -16, z: 20, step: 0, rot: 0.6, evidence: 'PROPOSED', desc: 'Small utility rover used for cargo moves and excavation support. A generic placeholder shape.' },
  { id: 'x-solar-2', label: 'Expanded solar field', kind: 'solarfield', x: -34, z: -40, step: 5, n: 12, evidence: 'PROPOSED', desc: 'Second solar field added as the load grows with the greenhouse and medical modules.' },
  { id: 'x-rover-2', label: 'Crew rover', kind: 'rover', x: 34, z: -14, step: 6, rot: 2.4, evidence: 'PROPOSED', desc: 'Rover parked beside the power module. Generic placeholder shape.' },
  { id: 'x-pad-b', label: 'Landing pad B (bermed)', kind: 'pad', x: 66, z: -36, step: 9, evidence: 'PROPOSED', desc: 'Second bermed landing pad, so that deliveries can continue while one pad is being serviced.' },
  { id: 'x-lander-b', label: 'Lander on pad B', kind: 'lander', x: 66, z: -36, step: 9, evidence: 'PROPOSED', desc: 'A lander on the second pad. Generic placeholder shape.' },
  { id: 'x-farm', label: 'Solar farm (vertical panels)', kind: 'solarfarm', x: -84, z: -52, step: 9, rot: 0.3, n: 6, evidence: 'SPECULATIVE', desc: 'Rows of vertical panels like the farm in the "complete scaled version" render. Vertical arrays are one concept for high-latitude sites with a low sun; whether they are the right choice here is an open design question.' },
  { id: 'x-hangar', label: 'Rover hangar', kind: 'hangar', x: 74, z: 42, step: 9, rot: 0.2, evidence: 'SPECULATIVE', desc: 'Large unpressurised shelter for rovers and cargo handling equipment. Shown only as an end-state concept.' },
  { id: 'x-gantry', label: 'Service gantry', kind: 'gantry', x: -66, z: 54, step: 9, rot: 0.5, evidence: 'SPECULATIVE', desc: 'Lattice gantry as seen in the distance in the "complete scaled version" render. Its function (crane or launch support) is not specified.' },
]
