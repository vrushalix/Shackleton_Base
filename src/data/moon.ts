// Lunar Atlas data. Coordinates: selenographic latitude (+N), longitude (+E), degrees.
// Landing-site coordinates are rounded published values recalled from public mission records and flagged
// 'approximate' where confidence is lower. VERIFY against the cited source (NASA NSSDCA / LROC / agency pages) before citing.

import type { Evidence } from './habitat'

export type MarkerKind = 'landing' | 'impact' | 'landmark' | 'candidate'

export interface MoonMarker {
  id: string
  name: string
  kind: MarkerKind
  lat: number
  lon: number
  agency?: string
  year?: string
  type?: string
  objective: string
  relevance: string
  precision: 'published' | 'approximate'
  source: string
  status?: string
  evidence: Evidence
}

const NSSDCA = 'NASA NSSDCA lunar mission records (nssdc.gsfc.nasa.gov)'

export const MARKERS: MoonMarker[] = [
  // ---- landing sites ----
  { id: 'a11', name: 'Apollo 11', kind: 'landing', lat: 0.67, lon: 23.47, agency: 'NASA', year: '1969', type: 'Crewed landing and sample return', objective: 'First crewed lunar landing; returned mare-basalt samples from Mare Tranquillitatis.', relevance: 'Equatorial mare site. Provides ground truth for mare regolith, but not representative of polar terrain.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'a12', name: 'Apollo 12', kind: 'landing', lat: -3.01, lon: -23.42, agency: 'NASA', year: '1969', type: 'Crewed landing and sample return', objective: 'Pinpoint landing near Surveyor 3; sampled Oceanus Procellarum.', relevance: 'Demonstrated precision landing near a pre-placed asset.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'a14', name: 'Apollo 14', kind: 'landing', lat: -3.65, lon: -17.47, agency: 'NASA', year: '1971', type: 'Crewed landing and sample return', objective: 'Sampled the Fra Mauro formation (Imbrium basin ejecta).', relevance: 'Highland-type ejecta samples for regolith studies.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'a15', name: 'Apollo 15', kind: 'landing', lat: 26.13, lon: 3.63, agency: 'NASA', year: '1971', type: 'Crewed landing and sample return', objective: 'Hadley Rille and Apennine mountains; first lunar roving vehicle.', relevance: 'Rille study is relevant to lunar-pit and lava-tube research; rover mobility precedent.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'a16', name: 'Apollo 16', kind: 'landing', lat: -8.97, lon: 15.5, agency: 'NASA', year: '1972', type: 'Crewed landing and sample return', objective: 'Sampled the Descartes highlands.', relevance: 'Highland regolith samples.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'a17', name: 'Apollo 17', kind: 'landing', lat: 20.19, lon: 30.77, agency: 'NASA', year: '1972', type: 'Crewed landing and sample return', objective: 'Taurus-Littrow valley; last crewed landing to date.', relevance: 'Largest Apollo sample set; basis for many regolith property values.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'l9', name: 'Luna 9', kind: 'landing', lat: 7.08, lon: -64.37, agency: 'Soviet Union', year: '1966', type: 'Robotic lander', objective: 'First soft landing on the Moon; returned surface images.', relevance: 'Showed that the surface could support a lander.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'l16', name: 'Luna 16', kind: 'landing', lat: -0.68, lon: 56.3, agency: 'Soviet Union', year: '1970', type: 'Robotic sample return', objective: 'First robotic sample return from the Moon.', relevance: 'Precedent for robotic sample return.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'l17', name: 'Luna 17 / Lunokhod 1', kind: 'landing', lat: 38.24, lon: -35.0, agency: 'Soviet Union', year: '1970', type: 'Robotic rover', objective: 'First robotic rover on another world (Mare Imbrium).', relevance: 'Rover operations precedent. Traverse overlay not loaded.', precision: 'approximate', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'l24', name: 'Luna 24', kind: 'landing', lat: 12.75, lon: 62.2, agency: 'Soviet Union', year: '1976', type: 'Robotic sample return', objective: 'Drilled and returned core from Mare Crisium.', relevance: 'Core sample showing regolith layering.', precision: 'approximate', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'ce3', name: "Chang'e-3 / Yutu", kind: 'landing', lat: 44.12, lon: -19.51, agency: 'CNSA', year: '2013', type: 'Lander and rover', objective: 'Soft landing in northern Mare Imbrium; deployed the Yutu rover.', relevance: 'First soft landing since 1976; demonstrates Chinese lander/rover capability.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'ce4', name: "Chang'e-4 / Yutu-2", kind: 'landing', lat: -45.46, lon: 177.59, agency: 'CNSA', year: '2019', type: 'Lander and rover', objective: 'First soft landing on the lunar far side (Von Karman crater, South Pole-Aitken basin).', relevance: 'Far-side access via relay satellite; sampled terrain within the SPA basin.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'ce5', name: "Chang'e-5", kind: 'landing', lat: 43.06, lon: -51.92, agency: 'CNSA', year: '2020', type: 'Robotic sample return', objective: 'Returned young mare basalt samples from northern Oceanus Procellarum.', relevance: 'Constrains lunar volcanic history; sample-return capability.', precision: 'published', source: NSSDCA, evidence: 'MEASURED' },
  { id: 'ce6', name: "Chang'e-6", kind: 'landing', lat: -41.64, lon: -153.99, agency: 'CNSA', year: '2024', type: 'Robotic sample return', objective: 'First samples returned from the lunar far side (Apollo basin, within the SPA basin).', relevance: 'First far-side samples; relevant to regional geology.', precision: 'approximate', source: 'CNSA / published mission reports (verify)', evidence: 'MEASURED' },
  { id: 'ch3', name: 'Chandrayaan-3', kind: 'landing', lat: -69.37, lon: 32.32, agency: 'ISRO', year: '2023', type: 'Lander and rover', objective: 'Soft landing at high southern latitude; Pragyan rover in-situ measurements.', relevance: 'Closest soft landing to the South Pole at the time. Directly relevant to polar operations.', precision: 'published', source: 'ISRO Chandrayaan-3 mission pages (isro.gov.in)', evidence: 'MEASURED' },
  { id: 'slim', name: 'SLIM', kind: 'landing', lat: -13.3, lon: 25.25, agency: 'JAXA', year: '2024', type: 'Lander (precision-landing demonstrator)', objective: 'Demonstrate pinpoint landing technology. Landed, though not upright.', relevance: 'Precision landing is a key enabler for placing assets near resources and each other.', precision: 'approximate', source: 'JAXA SLIM mission pages (verify)', evidence: 'MEASURED' },
  { id: 'im1', name: 'IM-1 Odysseus', kind: 'landing', lat: -80.13, lon: 1.44, agency: 'Intuitive Machines / NASA CLPS', year: '2024', type: 'Commercial lander', objective: 'Delivered NASA payloads near Malapert A; the lander tipped over after landing.', relevance: 'First US commercial lunar landing, near the South Pole region.', precision: 'approximate', source: 'NASA CLPS / Intuitive Machines reports (verify)', evidence: 'MEASURED' },
  { id: 'bg1', name: 'Blue Ghost M1', kind: 'landing', lat: 18.56, lon: 61.81, agency: 'Firefly Aerospace / NASA CLPS', year: '2025', type: 'Commercial lander', objective: 'Delivered NASA payloads to Mare Crisium.', relevance: 'Commercial delivery precedent.', precision: 'approximate', source: 'NASA CLPS / Firefly reports (verify)', evidence: 'MEASURED' },
  // ---- impact sites ----
  { id: 'lcross', name: 'LCROSS impact', kind: 'impact', lat: -84.68, lon: -48.7, agency: 'NASA', year: '2009', type: 'Deliberate impact', objective: 'Impact into Cabeus crater PSR; the ejecta plume was analysed for volatiles. Water was detected.', relevance: 'Direct evidence of water-bearing material in a polar PSR. Quantity, distribution and recoverability remain uncertain.', precision: 'approximate', source: 'Colaprete et al., Science 330 (2010)', evidence: 'OBSERVED' },
  { id: 'vikram', name: 'Vikram (Chandrayaan-2) impact', kind: 'impact', lat: -70.88, lon: 22.78, agency: 'ISRO', year: '2019', type: 'Failed landing (crash site)', objective: 'Landing attempt failed. The impact site was later identified in LRO imagery.', relevance: 'Lessons for polar landing; shown as a crash site, not a successful landing.', precision: 'approximate', source: 'NASA LROC imaging release (verify)', evidence: 'OBSERVED' },
  // ---- landmarks ----
  { id: 'tycho', name: 'Tycho', kind: 'landmark', lat: -43.31, lon: -11.36, type: 'Impact crater', objective: 'Young, prominent crater with bright rays.', relevance: 'Reference landmark.', precision: 'published', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'copernicus', name: 'Copernicus', kind: 'landmark', lat: 9.62, lon: -20.08, type: 'Impact crater', objective: 'Large, relatively young crater with terraced walls.', relevance: 'Reference landmark.', precision: 'published', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'aristarchus', name: 'Aristarchus', kind: 'landmark', lat: 23.7, lon: -47.4, type: 'Impact crater', objective: 'Bright crater near volcanic features and a sinuous rille; of interest for pyroclastic deposits and pits.', relevance: 'Volcanic terrain relevant to lava-tube research.', precision: 'published', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'tranq', name: 'Mare Tranquillitatis', kind: 'landmark', lat: 8.5, lon: 31.4, type: 'Mare', objective: 'Large basaltic plain; site of Apollo 11. Contains a known lunar pit.', relevance: 'Marius Hills and Mare Tranquillitatis pits are the leading lava-tube candidates, but they are not polar.', precision: 'approximate', source: 'IAU Gazetteer; LRO pit surveys (verify)', evidence: 'OBSERVED' },
  { id: 'imbrium', name: 'Mare Imbrium', kind: 'landmark', lat: 32.8, lon: -15.6, type: 'Mare', objective: 'Large impact basin filled with basalt.', relevance: 'Reference landmark.', precision: 'approximate', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'crisium', name: 'Mare Crisium', kind: 'landmark', lat: 17.0, lon: 59.1, type: 'Mare', objective: 'Isolated circular mare near the eastern limb.', relevance: 'Reference landmark.', precision: 'approximate', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'orientale', name: 'Orientale basin', kind: 'landmark', lat: -19.4, lon: -92.8, type: 'Impact basin', objective: 'Young multi-ring basin on the western limb.', relevance: 'Reference landmark.', precision: 'approximate', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'tsiolk', name: 'Tsiolkovskiy', kind: 'landmark', lat: -20.4, lon: 129.1, type: 'Impact crater', objective: 'Far-side crater with a dark mare-filled floor.', relevance: 'Far-side reference landmark. The far side is not permanently dark.', precision: 'published', source: 'IAU Gazetteer of Planetary Nomenclature', evidence: 'OBSERVED' },
  { id: 'spa', name: 'South Pole-Aitken basin (centre, approx.)', kind: 'landmark', lat: -53, lon: -169, type: 'Impact basin', objective: 'Largest and oldest recognised lunar impact basin, spanning the far side to the south pole region.', relevance: 'Sampling it could constrain early solar-system history; Chang\'e-4 and Chang\'e-6 sampled within it.', precision: 'approximate', source: 'Garrick-Bethell & Zuber, Icarus 204 (2009) (verify)', evidence: 'OBSERVED' },
  { id: 'shackleton', name: 'Shackleton crater', kind: 'landmark', lat: -89.9, lon: 0, type: 'Impact crater at the south pole', objective: 'Crater at the south pole with a permanently shadowed interior and a highly illuminated rim.', relevance: 'Archetype of the sunlight-versus-ice trade-off. Longitude is undefined this close to the pole; the marker is placed at the pole.', precision: 'approximate', source: 'IAU Gazetteer; LRO LOLA/LROC studies (verify)', evidence: 'OBSERVED' },
  { id: 'cabeus', name: 'Cabeus', kind: 'landmark', lat: -84.9, lon: -35.5, type: 'Impact crater', objective: 'LCROSS impact target.', relevance: 'Water was detected in the ejecta plume.', precision: 'approximate', source: 'IAU Gazetteer; Colaprete et al. (2010)', evidence: 'OBSERVED' },
  { id: 'faustini', name: 'Faustini', kind: 'landmark', lat: -87.3, lon: 77.0, type: 'Impact crater', objective: 'Polar crater with large permanently shadowed regions.', relevance: 'Candidate region: Faustini Rim A is among NASA\'s Artemis III candidate regions.', precision: 'approximate', source: 'IAU Gazetteer; NASA Artemis III candidate regions (2022)', evidence: 'OBSERVED' },
  // ---- Artemis-relevant candidate regions ----
  { id: 'c-shackleton', name: 'Shackleton region (rim)', kind: 'candidate', lat: -89.7, lon: 20, type: 'Candidate region', objective: 'Rim and ridges adjacent to Shackleton crater. "Peak Near Shackleton" and "Connecting Ridge" are Artemis III candidate regions.', relevance: 'Very high illumination on ridges and PSR on the crater floor, but steep and rough terrain. Marker is offset from the pole for legibility; exact candidate-region positions should be taken from the NASA region maps.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022)', evidence: 'ESTIMATED' },
  { id: 'c-haworth', name: 'Haworth', kind: 'candidate', lat: -87.5, lon: -5.0, type: 'Candidate region', objective: 'Large polar crater with extensive PSR; Haworth is an Artemis III candidate region.', relevance: 'Large PSR area near candidate landing terrain.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022)', evidence: 'ESTIMATED' },
  { id: 'c-malapert', name: 'Malapert Massif', kind: 'candidate', lat: -86.0, lon: 0.1, type: 'Candidate region', objective: 'Isolated massif with a flat summit region, known for long illumination and favourable line of sight to Earth.', relevance: 'Good for power and communications; ice-bearing PSRs are in the surroundings, not on the massif itself.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022)', evidence: 'ESTIMATED' },
  { id: 'c-nobile', name: 'Nobile Rim', kind: 'candidate', lat: -85.2, lon: 53.5, type: 'Candidate region', objective: 'Rim of Nobile crater; Nobile Rim 1 and 2 are Artemis III candidate regions.', relevance: 'Rim terrain adjacent to PSR.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022)', evidence: 'ESTIMATED' },
  { id: 'c-degerlache', name: 'de Gerlache region', kind: 'candidate', lat: -88.5, lon: -87.1, type: 'Candidate region', objective: 'de Gerlache Rim 1 and 2 and the de Gerlache-Kocher Massif are Artemis III candidate regions.', relevance: 'Rim terrain close to the pole.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022)', evidence: 'ESTIMATED' },
  { id: 'c-mouton', name: 'Mons Mouton', kind: 'candidate', lat: -86.0, lon: 28, type: 'Candidate region', objective: 'Massif in the south polar region (Leibnitz Beta Plateau is an Artemis III candidate region name for this area; verify).', relevance: 'Elevated terrain with good illumination. Position here is approximate.', precision: 'approximate', source: 'NASA Artemis III candidate regions (Aug 2022) (verify)', evidence: 'ESTIMATED' },
]

export interface Orbiter { name: string; agency: string; years: string; objective: string; status: string }
export const ORBITERS: Orbiter[] = [
  { name: 'Clementine', agency: 'NASA / DoD', years: '1994', objective: 'Global multispectral and altimetry mapping; early hints of polar volatiles.', status: 'Mission ended.' },
  { name: 'Lunar Prospector', agency: 'NASA', years: '1998-1999', objective: 'Neutron spectrometer indicated hydrogen enrichment at the poles.', status: 'Mission ended (impacted the surface).' },
  { name: 'SMART-1', agency: 'ESA', years: '2003-2006', objective: 'Technology demonstration with ion propulsion; lunar imaging.', status: 'Mission ended (impacted the surface).' },
  { name: 'Kaguya (SELENE)', agency: 'JAXA', years: '2007-2009', objective: 'Global topography, gravity and surface composition.', status: 'Mission ended (impacted the surface).' },
  { name: 'Chang\'e-1 / Chang\'e-2', agency: 'CNSA', years: '2007-2009 / 2010', objective: 'Global imaging and topography; site reconnaissance for later missions.', status: 'Missions ended.' },
  { name: 'Chandrayaan-1', agency: 'ISRO', years: '2008-2009', objective: 'Mineralogy mapping and the Moon Impact Probe; M3 instrument contributed to the detection of surface hydroxyl/water.', status: 'Contact lost in 2009.' },
  { name: 'Lunar Reconnaissance Orbiter (LRO)', agency: 'NASA', years: '2009-present', objective: 'High-resolution imaging (LROC), altimetry (LOLA), thermal and neutron measurements; the source of much of the data in this atlas.', status: 'Launched 2009. Check NASA for current operating status.' },
  { name: 'LADEE', agency: 'NASA', years: '2013-2014', objective: 'Lunar exosphere and dust measurements.', status: 'Mission ended (impacted the surface).' },
  { name: 'GRAIL', agency: 'NASA', years: '2011-2012', objective: 'High-resolution gravity field mapping.', status: 'Mission ended (impacted the surface).' },
  { name: 'Chandrayaan-2 orbiter', agency: 'ISRO', years: '2019-', objective: 'Orbital remote sensing; the lander did not land successfully.', status: 'Check ISRO for current status.' },
]

// ---- South Pole site-selection framework ------------------------------------------
export interface Criterion { id: string; name: string; weight: number; note: string }
export const CRITERIA: Criterion[] = [
  { id: 'ice', name: 'Evidence for water / volatiles', weight: 5, note: 'Orbital hydrogen and PSR evidence. Not proof of an accessible reserve.' },
  { id: 'landing', name: 'Slope & roughness (landing safety)', weight: 5, note: 'Low slopes and few boulders reduce landing risk.' },
  { id: 'illum', name: 'Illumination (solar power)', weight: 5, note: 'Fraction of time in sunlight and length of continuous illumination.' },
  { id: 'thermal', name: 'Thermal environment', weight: 3, note: 'Moderate temperatures reduce thermal control burden.' },
  { id: 'comms', name: 'Earth communications', weight: 3, note: 'Line of sight to Earth, or need for relay.' },
  { id: 'geology', name: 'Geological interest', weight: 2, note: 'Scientific value of the terrain.' },
  { id: 'psr', name: 'Proximity to PSRs', weight: 4, note: 'Distance to potential volatile deposits.' },
  { id: 'mobility', name: 'Rover mobility', weight: 3, note: 'Traversability between site and resources.' },
  { id: 'infra', name: 'Long-term infrastructure potential', weight: 2, note: 'Room for expansion, stable terrain.' },
]

export interface SiteScore { id: string; name: string; markerId: string; scores: Record<string, number | null>; summary: string }
// Scores are 1 (poor) to 5 (favourable), analyst judgement from qualitative published characterisations (ESTIMATED).
// null = insufficient data in this study. NOT a mission selection.
export const SITES: SiteScore[] = [
  { id: 'shackleton', name: 'Shackleton region', markerId: 'c-shackleton', scores: { ice: 4, landing: 2, illum: 5, thermal: 3, comms: null, geology: 4, psr: 5, mobility: 2, infra: 3 }, summary: 'PSR floor with highly illuminated rim; terrain is steep and rough.' },
  { id: 'haworth', name: 'Haworth', markerId: 'c-haworth', scores: { ice: 4, landing: 3, illum: 3, thermal: 2, comms: null, geology: 4, psr: 5, mobility: 3, infra: 3 }, summary: 'Large PSR; illumination on nearby rims is less favourable.' },
  { id: 'malapert', name: 'Malapert Massif', markerId: 'c-malapert', scores: { ice: 2, landing: 3, illum: 5, thermal: 4, comms: 5, geology: 3, psr: 2, mobility: 3, infra: 4 }, summary: 'Strong for power and Earth communications; ice is in the surroundings, not on the massif.' },
  { id: 'nobile', name: 'Nobile Rim', markerId: 'c-nobile', scores: { ice: 3, landing: null, illum: 4, thermal: null, comms: null, geology: 4, psr: 4, mobility: null, infra: null }, summary: 'Limited data compiled here; many criteria are not scored.' },
  { id: 'degerlache', name: 'de Gerlache region', markerId: 'c-degerlache', scores: { ice: 3, landing: null, illum: 4, thermal: null, comms: null, geology: 3, psr: 4, mobility: null, infra: null }, summary: 'Limited data compiled here; many criteria are not scored.' },
  { id: 'mouton', name: 'Mons Mouton', markerId: 'c-mouton', scores: { ice: null, landing: 3, illum: 4, thermal: null, comms: null, geology: 3, psr: null, mobility: null, infra: null }, summary: 'Little data compiled here; ranking not meaningful.' },
]

export function scoreSite(site: SiteScore, weights: Record<string, number>) {
  let num = 0, den = 0, wAvail = 0, wTotal = 0
  for (const c of CRITERIA) {
    const w = weights[c.id] ?? c.weight
    wTotal += w
    const v = site.scores[c.id]
    if (v == null) continue
    num += w * v; den += w; wAvail += w
  }
  return { score: den ? num / den : null, coverage: wTotal ? wAvail / wTotal : 0 }
}
