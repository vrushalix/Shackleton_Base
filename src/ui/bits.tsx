import type { ReactNode } from 'react'
import { STEPS } from '../data/habitat'
import { REFS, refLabel } from '../data/references'
import type { Evidence } from '../data/habitat'

export const Ev = ({ e }: { e: Evidence }) => <span className="tag">{e}</span>
export const Cite = ({ ids }: { ids: string[] }) => <sup className="cite">[{ids.map(refLabel).join(', ')}]</sup>

export function StepPicker({ step, setStep }: { step: number; setStep: (s: number) => void }) {
  return (
    <div className="steppick">
      <div className="label">Habitat configuration (shared with the 3D model)</div>
      <div className="steppick-row">
        {STEPS.map(s => <button key={s.id} className={s.id === step ? 'on' : ''} onClick={() => setStep(s.id)} title={s.name}>{s.id}</button>)}
      </div>
      <div className="muted">Step {step}: {STEPS[step].name}</div>
    </div>
  )
}

export function Num({ label, unit, value, onChange, min, max, step = 1, hint }: { label: string; unit?: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; hint?: string }) {
  return (
    <label className="num">
      <span>{label}{hint && <em>{hint}</em>}</span>
      <input type="number" value={value} min={min} max={max} step={step} onChange={e => onChange(Number(e.target.value))} />
      <i>{unit}</i>
    </label>
  )
}

export function Out({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return <div className="out"><span>{label}</span><b>{value} <small>{unit}</small></b>{note && <em>{note}</em>}</div>
}

export function Box({ title, ev, children }: { title: string; ev?: Evidence; children: ReactNode }) {
  return <section className="box"><div className="box-head"><h3>{title}</h3>{ev && <Ev e={ev} />}</div>{children}</section>
}

export function RefList({ ids }: { ids?: string[] }) {
  const list = ids ? REFS.filter(r => ids.includes(r.id)) : REFS
  return (
    <ol className="refs">
      {list.map(r => <li key={r.id}>{r.cite}{r.doi ? <> DOI: {r.doi}</> : <> <span className="muted">(DOI not recorded)</span></>}{r.note && <div className="muted">{r.note}</div>}</li>)}
    </ol>
  )
}
