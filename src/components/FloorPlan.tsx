import { MODS, TUNNELS, TGEO, isCircle, extentAt, type Mod } from '../data/habitat'

const deg = (r: number) => (r * 180) / Math.PI

// 2D plan generated from the same module/tunnel data as the 3D model (circular drums, capsule modules, pressurised tunnels).
export function FloorPlan({ step, selected, onSelect }: { step: number; selected: string | null; onSelect: (id: string) => void }) {
  const mods = MODS.filter(m => m.step <= step)
  const tuns = TUNNELS.filter(t => t.step <= step)
  if (!mods.length) return <div className="plan-empty">Step 0 has no pressurised modules yet. Add the first module to see its plan.</div>
  const e = extentAt(step)
  const R = e.r + 8
  const minX = e.cx - R * 1.35, minZ = e.cz - R, W = R * 2.7, H = R * 2
  const grid: number[] = []
  for (let g = Math.ceil(minX / 10) * 10; g < minX + W; g += 10) grid.push(g)
  const gridZ: number[] = []
  for (let g = Math.ceil(minZ / 10) * 10; g < minZ + H; g += 10) gridZ.push(g)
  return (
    <svg className="plan" viewBox={`${minX} ${minZ} ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      {grid.map(x => <line key={'gx' + x} x1={x} x2={x} y1={minZ} y2={minZ + H} stroke="#1f1f1f" strokeWidth={0.12} />)}
      {gridZ.map(z => <line key={'gz' + z} x1={minX} x2={minX + W} y1={z} y2={z} stroke="#1f1f1f" strokeWidth={0.12} />)}
      {tuns.map(t => {
        const g = TGEO[t.id]
        const sel = selected === 'tunnel:' + t.id
        return (
          <g key={t.id} transform={`translate(${g.mx} ${g.mz}) rotate(${deg(g.ang)})`} onClick={() => onSelect('tunnel:' + t.id)} style={{ cursor: 'pointer' }}>
            <rect x={-g.len / 2} y={-1.2} width={g.len} height={2.4} fill={sel ? '#e8e6e1' : '#262625'} stroke={sel ? '#000' : '#fff'} strokeWidth={0.18} />
            <line x1={-g.len / 2} x2={g.len / 2} y1={0} y2={0} stroke={sel ? '#777' : '#555'} strokeWidth={0.1} strokeDasharray="0.6 0.6" />
          </g>
        )
      })}
      {mods.map(m => <PlanMod key={m.id} m={m} sel={selected === m.id} onSelect={onSelect} />)}
      <g transform={`translate(${minX + 3} ${minZ + H - 4})`}>
        <line x1={0} x2={10} y1={0} y2={0} stroke="#fff" strokeWidth={0.3} />
        <line x1={0} x2={0} y1={-0.8} y2={0.8} stroke="#fff" strokeWidth={0.25} />
        <line x1={10} x2={10} y1={-0.8} y2={0.8} stroke="#fff" strokeWidth={0.25} />
        <text x={0} y={-1.4} fill="#fff" fontSize={2}>10 m</text>
      </g>
      <text x={minX + W - 3} y={minZ + 4} fill="#aaa" fontSize={2} textAnchor="end">N ↑</text>
    </svg>
  )
}

function PlanMod({ m, sel, onSelect }: { m: Mod; sel: boolean; onSelect: (id: string) => void }) {
  const circ = isCircle(m)
  const fill = sel ? '#e8e6e1' : '#2c2c2b', stroke = sel ? '#000' : '#fff', txt = sel ? '#000' : '#fff', sub = sel ? '#333' : '#9a9a9a'
  const fs = Math.min(1.1, ((circ ? m.r! * 1.7 : m.w! * 0.75)) / (m.short.length * 0.62))
  return (
    <g onClick={() => onSelect(m.id)} style={{ cursor: 'pointer' }}>
      <g transform={`translate(${m.x} ${m.z}) rotate(${deg(m.rot)})`}>
        {circ
          ? <circle r={m.r} fill={fill} stroke={stroke} strokeWidth={0.3} />
          : <rect x={-m.w! / 2} y={-m.d! / 2} width={m.w} height={m.d} rx={m.d! / 2.4} fill={fill} stroke={stroke} strokeWidth={0.3} />}
        {m.kind === 'tower' && <circle r={1.0} fill="none" stroke={sub} strokeWidth={0.12} />}
        {m.equipment.map(e => (
          <g key={e.id} transform={`translate(${e.pos[0]} ${e.pos[1]}) rotate(${-deg(e.rotY ?? 0)})`}>
            <rect x={-e.size[0] / 2} y={-e.size[2] / 2} width={e.size[0]} height={e.size[2]} fill="none" stroke={sel ? '#555' : '#777'} strokeWidth={0.1} />
          </g>
        ))}
        {(m.exits ?? []).length > 0 && m.exits!.map(a => (
          <rect key={a} transform={`rotate(${deg(a)})`} x={circ ? m.r! : m.w! / 2} y={-0.9} width={2.8} height={1.8} fill="none" stroke="#fff" strokeWidth={0.12} strokeDasharray="0.4 0.3" />
        ))}
      </g>
      {m.kind !== 'node' && (
        <>
          <text x={m.x} y={m.z - 0.3} fill={txt} fontSize={fs} textAnchor="middle" fontWeight={700}>{m.short.toUpperCase()}</text>
          <text x={m.x} y={m.z + 1.1} fill={sub} fontSize={0.8} textAnchor="middle">{circ ? `Ø ${(m.r! * 2).toFixed(1)} m` : `${m.w} × ${m.d} m`}</text>
        </>
      )}
      {m.kind === 'node' && <text x={m.x} y={m.z + 0.3} fill={txt} fontSize={0.9} textAnchor="middle">{m.mark}</text>}
    </g>
  )
}
