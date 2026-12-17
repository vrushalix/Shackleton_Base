import { useMemo, useState } from 'react'
import { Globe2, Crosshair, Target, Satellite, Table2 } from 'lucide-react'
import { GlobeCanvas, type View } from '../moon/Globe'
import { MARKERS, ORBITERS, CRITERIA, SITES, scoreSite } from '../data/moon'

const LAYERS: { id: string; label: string; loaded: boolean; note?: string }[] = [
  { id: 'landing', label: 'Landing sites', loaded: true },
  { id: 'impact', label: 'Impact / crash sites', loaded: true },
  { id: 'landmark', label: 'Craters, maria, basins', loaded: true },
  { id: 'candidate', label: 'South Pole candidate regions', loaded: true, note: 'Approximate positions' },
  { id: 'psr', label: 'Shadowed regions (PSR)', loaded: false, note: 'Dataset not loaded' },
  { id: 'ice', label: 'Water-ice evidence', loaded: false, note: 'Dataset not loaded' },
  { id: 'rover', label: 'Rover traverses', loaded: false, note: 'Dataset not loaded' },
  { id: 'hazard', label: 'Terrain hazards', loaded: false, note: 'Dataset not loaded' },
]

type Panel = 'none' | 'sites' | 'orbiters'

export default function AtlasTab() {
  const [layers, setLayers] = useState<Record<string, boolean>>({ landing: true, impact: true, landmark: true, candidate: true })
  const [selected, setSelected] = useState<string | null>(null)
  const [view, setView] = useState<View>({ lat: 10, lon: 0, dist: 18, key: 0 })
  const [pole, setPole] = useState(false)
  const [relief, setRelief] = useState(true)
  const [panel, setPanel] = useState<Panel>('none')
  const [weights, setWeights] = useState<Record<string, number>>(Object.fromEntries(CRITERIA.map(c => [c.id, c.weight])))

  const marker = selected ? MARKERS.find(m => m.id === selected) : null
  const MIN_COVERAGE = 0.85
  const ranked = useMemo(
    () => SITES.map(s => ({ s, ...scoreSite(s, weights) })).sort((a, b) => {
      const ea = a.coverage >= MIN_COVERAGE, eb = b.coverage >= MIN_COVERAGE
      if (ea !== eb) return ea ? -1 : 1
      return (b.score ?? -1) - (a.score ?? -1)
    }),
    [weights],
  )
  const lead = ranked[0].coverage >= MIN_COVERAGE ? ranked[0] : null

  const go = (lat: number, lon: number, dist: number, poleMode: boolean) => { setView(v => ({ lat, lon, dist, key: v.key + 1 })); setPole(poleMode) }

  return (
    <div className="stage">
      <div className="canvas-wrap">
        <GlobeCanvas layers={layers} selected={selected} onSelect={setSelected} view={view} poleMode={pole} relief={relief} />
      </div>

      {/* left: view + layers */}
      <div className="hud hud-left atlas-left">
        <div className="label">View</div>
        <button className={'hud-btn' + (!pole ? ' on' : '')} onClick={() => go(10, 0, 18, false)}><Globe2 size={14} /><span>Global view</span></button>
        <button className={'hud-btn' + (pole ? ' on' : '')} onClick={() => { go(-90, 0, 9.5, true); setLayers(l => ({ ...l, candidate: true })) }}><Crosshair size={14} /><span>South Pole view</span></button>
        <button className="hud-btn" disabled={!lead} title="Highest weighted score among sites with at least 85% data coverage. Not a mission selection." onClick={() => {
          if (!lead) return
          const m = MARKERS.find(x => x.id === lead.s.markerId)!
          go(m.lat, m.lon, 8.2, true); setSelected(m.id)
        }}><Target size={14} /><span>Leading candidate</span></button>
        <button className={'hud-btn' + (panel === 'sites' ? ' on' : '')} onClick={() => setPanel(panel === 'sites' ? 'none' : 'sites')}><Table2 size={14} /><span>Site comparison</span></button>
        <button className={'hud-btn' + (panel === 'orbiters' ? ' on' : '')} onClick={() => setPanel(panel === 'orbiters' ? 'none' : 'orbiters')}><Satellite size={14} /><span>Orbital missions</span></button>
        <div className="hud-gap" />
        <div className="label">Layers</div>
        {LAYERS.map(l => (
          <label key={l.id} className={'layer' + (l.loaded ? '' : ' off')} title={l.note}>
            <input type="checkbox" disabled={!l.loaded} checked={!!layers[l.id]} onChange={e => setLayers(s => ({ ...s, [l.id]: e.target.checked }))} />
            <span>{l.label}</span>
            {l.note && <em>{l.note}</em>}
          </label>
        ))}
        <label className="layer">
          <input type="checkbox" checked={relief} onChange={e => setRelief(e.target.checked)} />
          <span>Elevation relief</span><em>Exaggerated (about 1.5×)</em>
        </label>
        <div className="legend">
          <span><i className="lg dot" />Landing</span><span><i className="lg sq" />Impact</span>
          <span><i className="lg ring" />Feature</span><span><i className="lg dia" />Candidate</span>
        </div>
      </div>

      {/* bottom-left: controls + data credit */}
      <div className="hud hud-help atlas-help" style={{ display: panel === 'none' ? undefined : 'none' }}>
        <div className="label">Controls</div>
        <div><b>Drag</b> rotate &nbsp; <b>Scroll</b> zoom &nbsp; <b>Click</b> marker</div>
        <div className="credit">Imagery: NASA SVS CGI Moon Kit. Colour: LROC (NASA/GSFC/ASU). Elevation: LOLA (NASA/GSFC/MIT). 1k elevation map, low resolution.</div>
      </div>

      {/* pole explainer */}
      {pole && !marker && panel === 'none' && (
        <div className="panel info pole-note">
          <span className="tag">South Pole exploration</span>
          <h3>Ice and sunlight are in different places</h3>
          <p>The Moon's axis is tilted only about 1.5° from the ecliptic normal, so the floors of some polar craters never receive direct sunlight. These permanently shadowed regions (PSRs) are very cold and can trap volatiles such as water ice.</p>
          <p>The same geometry means nearby ridges and rims can be illuminated for long periods, giving power, but they are warmer and not where the ice is. A base needs both, so sites are compared on trade-offs between them.</p>
          <p className="muted">Orbital observations, including hydrogen maps and the 2009 LCROSS impact, indicate hydrogen-bearing material in some PSRs. How much, in what form and at what depth, and whether it is economically recoverable, is not established. The markers show candidate regions at approximate positions, not selected mission sites.</p>
        </div>
      )}

      {/* marker info */}
      {marker && panel === 'none' && (
        <div className="panel info">
          <div className="info-head"><span className="tag">{marker.kind === 'candidate' ? 'ESTIMATED' : marker.evidence}</span><button className="x" onClick={() => setSelected(null)}>×</button></div>
          <h3>{marker.name}</h3>
          <div className="kv">
            {marker.agency && <><span>Agency</span><b>{marker.agency}</b></>}
            {marker.year && <><span>Year</span><b>{marker.year}</b></>}
            {marker.type && <><span>Type</span><b>{marker.type}</b></>}
            <span>Position</span><b>{Math.abs(marker.lat).toFixed(2)}° {marker.lat < 0 ? 'S' : 'N'}, {Math.abs(marker.lon).toFixed(2)}° {marker.lon < 0 ? 'W' : 'E'}</b>
            <span>Coordinate precision</span><b>{marker.precision === 'published' ? 'Published value (rounded)' : 'Approximate: verify before citing'}</b>
          </div>
          <div className="sec"><div className="label">Objective</div><p>{marker.objective}</p></div>
          <div className="sec"><div className="label">Relevance to a lunar base</div><p>{marker.relevance}</p></div>
          <p className="muted">Source: {marker.source}</p>
        </div>
      )}

      {/* site comparison */}
      {panel === 'sites' && (
        <div className="panel wide">
          <div className="info-head"><span className="tag">ESTIMATED: qualitative scoring, not a mission selection</span><button className="x" onClick={() => setPanel('none')}>×</button></div>
          <h3>South Pole candidate-site comparison</h3>
          <p className="muted">Scores run from 1 (poor) to 5 (favourable) and are analyst judgements from qualitative published characterisations. "n/d" means the data were not compiled in this study, so that criterion is excluded and the site's coverage drops. Adjust the weights to see how the ranking responds.</p>
          <div className="table-scroll">
            <table className="sites">
              <thead>
                <tr><th>Criterion</th><th>Weight</th>{SITES.map(s => <th key={s.id}>{s.name}</th>)}</tr>
              </thead>
              <tbody>
                {CRITERIA.map(c => (
                  <tr key={c.id} title={c.note}>
                    <td>{c.name}</td>
                    <td><input type="range" min={0} max={10} value={weights[c.id]} onChange={e => setWeights(w => ({ ...w, [c.id]: +e.target.value }))} /><b>{weights[c.id]}</b></td>
                    {SITES.map(s => <td key={s.id} className={s.scores[c.id] == null ? 'nd' : ''}>{s.scores[c.id] ?? 'n/d'}</td>)}
                  </tr>
                ))}
                <tr className="total"><td>Weighted score (of available criteria)</td><td />
                  {SITES.map(s => { const r = ranked.find(x => x.s.id === s.id)!; return <td key={s.id} className={r.coverage < MIN_COVERAGE ? 'nd' : ''}>{r.score == null ? 'n/d' : r.score.toFixed(2)}{r.coverage < MIN_COVERAGE && <div className="nr">not ranked</div>}</td> })}</tr>
                <tr><td>Criteria coverage</td><td />
                  {SITES.map(s => { const r = ranked.find(x => x.s.id === s.id)!; return <td key={s.id}>{Math.round(r.coverage * 100)}%</td> })}</tr>
              </tbody>
            </table>
          </div>
          <div className="verdict">
            <div className="label">Reading the result</div>
            {lead && lead.score != null ? (
              <p>Under the current weights, <b>{lead.s.name}</b> scores highest ({lead.score.toFixed(2)}). Differences of a few tenths are within the uncertainty of these qualitative scores, so this is a leading candidate for further study, not a recommendation. Sites with less than 85% criteria coverage are shown but not ranked, because a high score on few criteria is not comparable.</p>
            ) : <p>No site has sufficient data coverage to rank confidently.</p>}
            <p className="muted">Shackleton is not assumed best merely for being famous or for its ice potential: its steep terrain and uncertain accessibility count against it. Sources: NASA Artemis III candidate regions (2022) and LRO datasets; scores to be refined against the literature.</p>
          </div>
        </div>
      )}

      {/* orbiters */}
      {panel === 'orbiters' && (
        <div className="panel wide">
          <div className="info-head"><span className="tag">Orbital missions: not shown as surface markers</span><button className="x" onClick={() => setPanel('none')}>×</button></div>
          <h3>Orbital missions</h3>
          <p className="muted">Orbiters have no surface position and are listed, not plotted. No live spacecraft positions are shown. Status text is as recalled and should be checked with each agency.</p>
          <div className="table-scroll">
            <table className="sites orb">
              <thead><tr><th>Mission</th><th>Agency</th><th>Years</th><th>Objective</th><th>Status</th></tr></thead>
              <tbody>{ORBITERS.map(o => <tr key={o.name}><td><b>{o.name}</b></td><td>{o.agency}</td><td>{o.years}</td><td>{o.objective}</td><td>{o.status}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
