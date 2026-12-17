import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react'
import { Footprints, Box, LayoutGrid, Layers, Map as MapIcon, Network, RotateCcw, Play, Square, Plus, Minus, GitBranch, X } from 'lucide-react'
import { HabitatScene, type ViewMode } from '../habitat/Scene'
import { FloorPlan } from '../components/FloorPlan'
import { useStep } from '../data/sharedStep'
import { MODS, MOD, TUNNELS, TGEO, STEPS, MAX_STEP, EXTERIOR, type Evidence, type Mod } from '../data/habitat'

const MODES: { id: ViewMode; label: string; icon: ReactElement }[] = [
  { id: 'walk', label: 'First-person walkthrough', icon: <Footprints size={14} /> },
  { id: 'external', label: 'External view', icon: <Box size={14} /> },
  { id: 'topdown', label: 'Top-down cutaway', icon: <LayoutGrid size={14} /> },
  { id: 'exploded', label: 'Exploded view', icon: <Layers size={14} /> },
  { id: 'plan', label: 'Floor plan', icon: <MapIcon size={14} /> },
  { id: 'connections', label: 'Module connections', icon: <Network size={14} /> },
]

const FLOW = [
  { img: 'reference/stage-1-semi-scale.jpg', step: 1, title: '1 · One landed module', text: 'A single lander-derived cylindrical hull with solar panels and a dish: the whole base at first.' },
  { img: 'reference/stage-2-first-module-scalable.jpg', step: 4, title: '2 · Hub tower + drums', text: 'A hub tower joins drum modules through short pressurised tunnels. New drums plug into free hub ports.' },
  { img: 'reference/stage-3-complete.jpg', step: 9, title: '3 · Spokes, ring and surface farm', text: 'An outer ring tunnel, outer modules, bermed pads and a solar farm. Each added module has two or more routes.' },
]

interface Info { id: string; label: string; desc: string; evidence: Evidence; where?: string }
const allEq = new Map<string, Info>()
MODS.forEach(m => m.equipment.forEach(e => allEq.set(e.id, { id: e.id, label: e.label, desc: e.desc, evidence: e.evidence, where: m.name })))
EXTERIOR.forEach(e => allEq.set(e.id, { id: e.id, label: e.label, desc: e.desc, evidence: e.evidence }))

export default function HabitatTab() {
  const [mode, setMode] = useState<ViewMode>('external')
  const [step, setStep] = useStep(1)
  const [resetKey, setResetKey] = useState(0)
  const [tourOn, setTourOn] = useState(false)
  const [room, setRoom] = useState<string | null>(null)
  const [eq, setEq] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [flow, setFlow] = useState(false)
  const [play, setPlay] = useState(false)

  const selEq = eq ? allEq.get(eq) : undefined
  const selMod = room && !room.startsWith('tunnel:') ? MOD[room] : undefined
  const selTun = room?.startsWith('tunnel:') ? TUNNELS.find(t => 'tunnel:' + t.id === room) : undefined
  const hoverLabel = hover ? allEq.get(hover)?.label : null
  const stepInfo = STEPS[step]

  const changeMode = (m: ViewMode) => {
    if (document.pointerLockElement) document.exitPointerLock()
    setTourOn(false); setMode(m); setLocked(false); setRoom(null); setEq(null)
  }
  const goStep = useCallback((s: number) => { setStep(Math.max(0, Math.min(MAX_STEP, s))); setRoom(null); setEq(null) }, [])
  const bump = (d: number) => { setStep(s => Math.max(0, Math.min(MAX_STEP, s + d))); setRoom(null); setEq(null) }
  const onRoom = useCallback((id: string | null) => { setRoom(id) }, [])
  const onEq = useCallback((id: string) => { setEq(id) }, [])
  const endTour = useCallback(() => setTourOn(false), [])
  const startTour = () => {
    if (step < 1) setStep(1)
    if (mode !== 'walk') setMode('walk')
    if (document.pointerLockElement) document.exitPointerLock()
    setResetKey(k => k + 1); setTourOn(true)
  }

  // automatic growth playback
  useEffect(() => {
    if (!play) return
    if (step >= MAX_STEP) { setPlay(false); return }
    const t = setTimeout(() => goStep(step + 1), 3600)
    return () => clearTimeout(t)
  }, [play, step, goStep])

  const links = useMemo(() => {
    if (!selMod) return []
    return TUNNELS.filter(t => t.step <= step && (t.a === selMod.id || t.b === selMod.id)).map(t => MOD[t.a === selMod.id ? t.b : t.a].name)
  }, [selMod, step])

  return (
    <div className="stage">
      {mode !== 'plan' && (
        <div className="canvas-wrap">
          <HabitatScene
            mode={mode} step={step} resetKey={resetKey} tourOn={tourOn}
            selectedRoom={room} selectedEq={eq}
            onRoom={onRoom} onEq={onEq} onHover={setHover} onLock={setLocked} onTourEnd={endTour}
          />
        </div>
      )}
      {mode === 'plan' && (
        <div className="plan-wrap">
          <FloorPlan step={step} selected={room} onSelect={id => setRoom(id)} />
        </div>
      )}

      {/* left: modes */}
      <div className="hud hud-left">
        <div className="label">View mode</div>
        {MODES.map(m => (
          <button key={m.id} className={'hud-btn' + (mode === m.id ? ' on' : '')} onClick={() => changeMode(m.id)}>
            {m.icon}<span>{m.label}</span>
          </button>
        ))}
        <div className="hud-gap" />
        <button className="hud-btn" onClick={() => { setResetKey(k => k + 1); setTourOn(false) }}><RotateCcw size={14} /><span>Reset position</span></button>
        <button className={'hud-btn' + (tourOn ? ' on' : '')} onClick={() => (tourOn ? setTourOn(false) : startTour())}>
          {tourOn ? <Square size={14} /> : <Play size={14} />}<span>{tourOn ? 'Stop guided tour' : 'Guided tour'}</span>
        </button>
      </div>

      {/* right: growth controls */}
      <div className="hud hud-right">
        <div className="label">Modular growth · step {step} of {MAX_STEP}</div>
        <div className="step-name">{stepInfo.name}</div>
        <div className="muted">{stepInfo.phase}</div>
        <p className="phase-sum">{stepInfo.summary}</p>
        <div className="adds">{stepInfo.adds.map(a => <span key={a} className="tag">+ {a}</span>)}</div>
        <div className="grow-btns">
          <button className="hud-btn big" disabled={step >= MAX_STEP} onClick={() => bump(1)}><Plus size={14} /><span>Add next module</span></button>
          <button className="hud-btn" disabled={step <= 0} onClick={() => { setPlay(false); bump(-1) }}><Minus size={14} /><span>Remove last stage</span></button>
          <button className={'hud-btn' + (play ? ' on' : '')} onClick={() => { if (!play && step >= MAX_STEP) goStep(1); setPlay(p => !p) }}>
            {play ? <Square size={14} /> : <Play size={14} />}<span>{play ? 'Stop growth playback' : 'Play growth from one module'}</span>
          </button>
          <button className={'hud-btn' + (flow ? ' on' : '')} onClick={() => setFlow(f => !f)}><GitBranch size={14} /><span>Scalability flow</span></button>
        </div>
        <span className="tag">Proposed scenario · inspired by the reference set, not an approved design</span>
      </div>

      {/* bottom: growth timeline */}
      <div className="dock">
        <div className="timeline">
          {STEPS.map(s => (
            <button key={s.id} className={'tl' + (s.id === step ? ' on' : '') + (s.id < step ? ' done' : '')} onClick={() => { setPlay(false); goStep(s.id) }} title={s.name}>
              <span className="tl-dot">{s.id}</span>
              <span className="tl-name">{s.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* scalability flow */}
      {flow && (
        <div className="flow">
          <div className="flow-head">
            <div><div className="label">How the base scales</div><b>From a single landed module to a connected settlement</b></div>
            <button className="x" onClick={() => setFlow(false)}><X size={18} /></button>
          </div>
          <div className="flow-row">
            {FLOW.map((f, i) => (
              <div key={f.img} className="flow-cell">
                <div className={'flow-card' + (step === f.step ? ' on' : '')}>
                  <img src={f.img} alt={f.title} />
                  <div className="flow-body">
                    <b>{f.title}</b>
                    <p>{f.text}</p>
                    <button className="link" onClick={() => { setMode('external'); goStep(f.step); setFlow(false) }}>Show this stage in 3D (step {f.step})</button>
                  </div>
                </div>
                {i < FLOW.length - 1 && <div className="flow-arrow">→</div>}
              </div>
            ))}
          </div>
          <p className="muted">Images: realistic renders supplied as the visual reference for growth. The 3D model follows the same pattern: every new module attaches at a free port, with its tunnel generated automatically.</p>
        </div>
      )}

      {/* controls help */}
      {mode === 'walk' && (
        <div className="hud hud-help">
          <div className="label">Controls</div>
          <div><b>W A S D</b> move &nbsp; <b>Shift</b> sprint</div>
          <div><b>Mouse</b> look &nbsp; <b>Click</b> inspect object</div>
          <div><b>Esc</b> release mouse</div>
        </div>
      )}
      {mode !== 'walk' && mode !== 'plan' && (
        <div className="hud hud-help">
          <div className="label">Controls</div>
          <div><b>Drag</b> rotate &nbsp; <b>Scroll</b> zoom &nbsp; <b>Right-drag</b> pan</div>
          <div><b>Click</b> a module, tunnel or object for details</div>
        </div>
      )}

      {/* walkthrough overlays */}
      {mode === 'walk' && !locked && !tourOn && (
        <div className="center-msg">
          <div className="label">First-person walkthrough</div>
          <div className="big">Click the scene to look around</div>
          <div className="sub">{step < 1 ? 'Step 0 has no pressurised module. You can walk on the surface; add the first module to enter a habitat.' : 'Walk through hatches and tunnels. Click equipment to inspect it. Surface hatches lead outside.'}</div>
        </div>
      )}
      {mode === 'walk' && (locked || tourOn) && <div className="crosshair" />}
      {mode === 'walk' && hoverLabel && <div className="hover-label">{hoverLabel}</div>}
      {tourOn && <div className="tour-badge">GUIDED TOUR · press Stop to take control</div>}

      {/* info panel */}
      {(selEq || selMod || selTun) && (mode !== 'walk' || locked || tourOn || eq) && (
        <div className="panel info">
          {selEq ? (
            <>
              <div className="info-head"><span className="tag">{selEq.evidence}</span><button className="x" onClick={() => setEq(null)}>×</button></div>
              <h3>{selEq.label}</h3>
              <p>{selEq.desc}</p>
              {selEq.where && <p className="muted">Located in: {selEq.where}</p>}
            </>
          ) : selMod ? (
            <ModInfo m={selMod} links={links} onEq={setEq} onClose={() => setRoom(null)} />
          ) : selTun && (
            <>
              <div className="info-head"><span className="tag">PROPOSED</span><button className="x" onClick={() => setRoom(null)}>×</button></div>
              <h3>Pressurised tunnel</h3>
              <p className="muted">{MOD[selTun.a].name} ↔ {MOD[selTun.b].name}</p>
              <div className="kv"><span>Length</span><b>{TGEO[selTun.id].len.toFixed(1)} m</b><span>Inner width</span><b>1.8 m (assumed)</b><span>Role</span><b>{selTun.kind === 'ring' ? 'Outer ring, second route' : selTun.kind === 'branch' ? 'Branch to an outer module' : 'Spoke'}</b></div>
              <p>Truss-framed tunnel with neoprene-style bellows at both ends (as noted on the CAD elevations) and a quilted cover. Regolith bags are piled along the flanks as shielding. Generated automatically between the two hatch ports when the second module is added.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function ModInfo({ m, links, onEq, onClose }: { m: Mod; links: string[]; onEq: (id: string) => void; onClose: () => void }) {
  const dims = m.kind === 'tower' ? `Ø ${(m.r! * 2).toFixed(1)} m × ${m.h} m tall` : m.r ? `Ø ${(m.r * 2).toFixed(1)} m, interior height 3.0 m` : `${m.w} m long × Ø ${m.d} m`
  return (
    <>
      <div className="info-head"><span className="tag">PROPOSED</span><button className="x" onClick={onClose}>×</button></div>
      <h3>{m.name}</h3>
      <p className="muted">{dims} · conceptual, not validated</p>
      <p>{m.purpose}</p>
      <div className="kv"><span>Crew capacity</span><b>{m.crewCap || '—'} (assumed)</b><span>Power load</span><b>{m.loadKw} kW (assumed)</b></div>
      <Section title="Main activities" items={m.activities} />
      {m.equipment.length > 0 && (
        <div className="sec">
          <div className="label">Equipment (click to inspect)</div>
          <ul>{m.equipment.map(e => <li key={e.id}><button className="link" onClick={() => onEq(e.id)}>{e.label}</button></li>)}</ul>
        </div>
      )}
      <Section title="Systems" items={m.systems} />
      <div className="sec"><div className="label">Resources</div><p>{m.resources}</p></div>
      <div className="sec"><div className="label">Environmental conditions</div><p>{m.environment}</p></div>
      {links.length > 0 && <Section title="Connected through tunnels to" items={links} />}
    </>
  )
}

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="sec">
      <div className="label">{title}</div>
      <ul>{items.map(i => <li key={i}>{i}</li>)}</ul>
    </div>
  )
}
