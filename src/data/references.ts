// Bibliography. Only sources I am confident exist. DOI left blank where not certain; nothing here is invented.
export interface Ref { id: string; cite: string; doi?: string; note?: string }
export const REFS: Ref[] = [
  { id: 'zhang2020', cite: 'Zhang, S. et al. (2020). First measurements of the radiation dose on the lunar surface. Science Advances 6(39), eaaz1334.', doi: '10.1126/sciadv.aaz1334', note: 'Chang\'e-4 lander measurement; ≈1.37 mSv/day dose equivalent on the far side.' },
  { id: 'colaprete2010', cite: 'Colaprete, A. et al. (2010). Detection of water in the LCROSS ejecta plume. Science 330, 463–468.', doi: '10.1126/science.1186986', note: 'Water in Cabeus ejecta, ~5.6 ± 2.9 wt%.' },
  { id: 'paige2010', cite: 'Paige, D. A. et al. (2010). Diviner Lunar Radiometer observations of cold traps in the Moon\'s south polar region. Science 330, 479–482.', doi: '10.1126/science.1187726', note: 'Permanently shadowed region temperatures.' },
  { id: 'heiken1991', cite: 'Heiken, G., Vaniman, D., French, B. (eds.) (1991). Lunar Sourcebook: A User\'s Guide to the Moon. Cambridge University Press.', note: 'Regolith properties, composition, environment.' },
  { id: 'haruyama2009', cite: 'Haruyama, J. et al. (2009). Possible lunar lava tube skylight observed by SELENE cameras. Geophysical Research Letters 36, L21206.', doi: '10.1029/2009GL040635', note: 'Marius Hills hole.' },
  { id: 'bvad', cite: 'Anderson, M. S. et al. (2018). Life Support Baseline Values and Assumptions Document. NASA/TP-2015-218570/REV1.', note: 'Per-crew-member consumption baselines (order-of-magnitude values used here; check the document for exact figures).' },
  { id: 'artemis2020', cite: 'NASA (2020). Artemis Plan: NASA\'s Lunar Exploration Program Overview.', note: 'Includes the Artemis Base Camp concept.' },
  { id: 'std3001', cite: 'NASA-STD-3001, Volume 1: Crew Health (2022 revision).', note: 'Career radiation limit of 600 mSv; verify the exact revision before quoting.' },
  { id: 'sutton', cite: 'Sutton, G. P., Biblarz, O. Rocket Propulsion Elements. Wiley.', note: 'Rocket equation and propulsion relations.' },
  { id: 'smad', cite: 'Wertz, J. R., Larson, W. J. (eds.). Space Mission Analysis and Design. Microcosm/Springer.', note: 'Power, thermal and mass estimation methods.' },
  { id: 'jennings', cite: 'Jennings, D. R. (set designer). "Int. Jamestown Phase 1" set drawings and interior views (television production "For All Mankind"). Supplied by the project owner.', note: 'Geometry reference only. A production set, NOT an engineering design.' },
]
export const refLabel = (id: string) => REFS.findIndex(r => r.id === id) + 1
