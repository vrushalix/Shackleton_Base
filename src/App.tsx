import { lazy, Suspense, useState } from 'react'
const HabitatTab = lazy(() => import('./tabs/HabitatTab'))
const AtlasTab = lazy(() => import('./tabs/AtlasTab'))
const OverviewTab = lazy(() => import('./tabs/OverviewTab'))
const MissionTab = lazy(() => import('./tabs/MissionTab'))
const EngineeringTab = lazy(() => import('./tabs/EngineeringTab'))
const TABS = ['Overview', 'Habitat Experience', 'Lunar Atlas', 'Mission & Deployment', 'Engineering & Economics']
const FULL = new Set([1, 2])

export default function App() {
  const [t, setT] = useState(1)
  return (
    <div className="app">
      <nav className="nav">
        <div className="brand">LUNAR HABITAT</div>
        {TABS.map((n, i) => (
          <button key={n} className={i === t ? 'on' : ''} onClick={() => setT(i)}><span className="n">0{i + 1}</span>{n}</button>
        ))}
      </nav>
      <main className={'main' + (FULL.has(t) ? ' stage-host' : '')} key={t}>
        <Suspense fallback={<div className="page"><p className="label">Loading…</p></div>}>
          {t === 0 ? <OverviewTab /> : t === 1 ? <HabitatTab /> : t === 2 ? <AtlasTab /> : t === 3 ? <MissionTab /> : <EngineeringTab />}
        </Suspense>
      </main>
    </div>
  )
}
