import type { EquipmentDef } from '../data/habitat'

// Procedural equipment shapes. Replaced by GLB models later if desired.
export function EquipmentShape({ e, hl }: { e: EquipmentDef; hl: boolean }) {
  const [w, h, d] = e.size
  const c = e.color ?? '#cfcdc8'
  const mat = (color = c) => (
    <meshStandardMaterial color={color} roughness={0.6} metalness={0.25} emissive={hl ? '#ffffff' : color} emissiveIntensity={hl ? 0.5 : 0.3} />
  )
  switch (e.kind) {
    case 'tank':
      return (
        <mesh position={[0, h / 2, 0]} castShadow>
          <cylinderGeometry args={[w / 2, w / 2, h, 28]} />{mat()}
        </mesh>
      )
    case 'console':
      return (
        <group>
          <mesh position={[0, h * 0.35, 0]} castShadow><boxGeometry args={[w, h * 0.7, d]} />{mat()}</mesh>
          <mesh position={[0, h * 0.7 + 0.25, -d / 2 + 0.1]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[w * 0.9, 0.5, 0.05]} />
            <meshStandardMaterial color="#111" emissive="#d8d8d8" emissiveIntensity={hl ? 1 : 0.55} />
          </mesh>
        </group>
      )
    case 'bench':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w - 0.1, h, d - 0.15]} />{mat('#3d3d3b')}</mesh>
          <mesh position={[0, h + 0.04, 0]} castShadow><boxGeometry args={[w, 0.08, d]} />{mat()}</mesh>
        </group>
      )
    case 'rack':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat()}</mesh>
          {[0.25, 0.5, 0.75].map(f => (
            <mesh key={f} position={[0, h * f, 0]}>
              <boxGeometry args={[w + 0.02, 0.03, d + 0.02]} />{mat('#d8d8d4')}
            </mesh>
          ))}
        </group>
      )
    case 'bunk':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat('#8a8884')}</mesh>
          <mesh position={[-w / 2 + 0.35, h + 0.06, 0]}><boxGeometry args={[0.55, 0.12, d - 0.2]} />{mat('#ecebe7')}</mesh>
        </group>
      )
    case 'planter':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat('#4a4743')}</mesh>
          {Array.from({ length: 7 }).map((_, i) => (
            <mesh key={i} position={[-w / 2 + 0.4 + i * ((w - 0.8) / 6), h + 0.25, 0]}>
              <coneGeometry args={[0.18, 0.5, 8]} />{mat('#e6e5e0')}
            </mesh>
          ))}
        </group>
      )
    case 'door':
      return (
        <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat()}</mesh>
      )
    case 'table':
      return (
        <group>
          <mesh position={[0, h, 0]} castShadow><boxGeometry args={[w, 0.06, d]} />{mat()}</mesh>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => (
            <mesh key={i} position={[sx * (w / 2 - 0.1), h / 2, sz * (d / 2 - 0.1)]}>
              <boxGeometry args={[0.06, h, 0.06]} />{mat('#3d3d3b')}
            </mesh>
          ))}
        </group>
      )
    case 'panel':
      return (
        <group>
          {[0, 1, 2].map(i => (
            <mesh key={i} position={[0, 0.2 + i * 0.4, 0]} castShadow>
              <boxGeometry args={[w - i * 0.1, 0.36, d]} />{mat(i % 2 ? '#a39b8f' : c)}
            </mesh>
          ))}
        </group>
      )
    case 'solar':
      return (
        <group>
          <mesh position={[0, h * 0.25, 0]}><cylinderGeometry args={[0.12, 0.12, h * 0.5, 8]} />{mat('#555')}</mesh>
          <mesh position={[0, h * 0.5, 0]} rotation={[-0.55, 0, 0]} castShadow>
            <boxGeometry args={[w, 0.08, d]} />
            <meshStandardMaterial color="#1b1b1c" roughness={0.3} metalness={0.7} emissive="#ffffff" emissiveIntensity={hl ? 0.4 : 0} />
          </mesh>
        </group>
      )
    case 'mast':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[0.1, 0.18, h, 10]} />{mat('#cfcdc8')}</mesh>
          <mesh position={[0, h, 0]} rotation={[Math.PI / 5, 0, 0]} castShadow>
            <sphereGeometry args={[1.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.4]} />{mat('#ecebe7')}
          </mesh>
        </group>
      )
    case 'isru':
      return (
        <group>
          <mesh position={[-w / 4, h / 2, 0]} castShadow><cylinderGeometry args={[1.6, 1.8, h, 20]} />{mat('#9a9894')}</mesh>
          <mesh position={[w / 4, h * 0.3, 0]} castShadow><boxGeometry args={[w / 3, h * 0.6, d / 1.5]} />{mat('#6d6b67')}</mesh>
          <mesh position={[0, h * 0.8, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.25, 0.25, w / 2, 10]} />{mat('#d6d4cf')}</mesh>
        </group>
      )
    case 'galley':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat('#b7b5b0')}</mesh>
          {[-0.75, -0.25, 0.25, 0.75].flatMap(fx => [0.3, 0.85, 1.4].map(fy => (
            <mesh key={fx + '_' + fy} position={[fx * (w / 2 - 0.12), fy, -d / 2 - 0.01]}><boxGeometry args={[w / 4 - 0.05, 0.48, 0.02]} />{mat('#8d8b86')}</mesh>
          )))}
          <mesh position={[0, 1.7, -d / 2 - 0.02]}><boxGeometry args={[0.7, 0.4, 0.02]} /><meshStandardMaterial color="#10161e" emissive="#9db0c8" emissiveIntensity={0.35} /></mesh>
          <mesh position={[-w / 2 + 0.25, h + 0.14, 0]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.28, 14]} />{mat('#e6e5e0')}</mesh>
        </group>
      )
    case 'bags':
      return (
        <group>
          <mesh position={[0, h / 2, 0]}><boxGeometry args={[w, h, 0.05]} />{mat('#6d6b67')}</mesh>
          {[0, 1, 2].flatMap(r => [0, 1, 2].map(cc => (
            <mesh key={r + '_' + cc} position={[(cc - 1) * (w / 3.2), 0.3 + r * (h / 3.2), -d / 2 + 0.2]} scale={[1, 0.7, 0.8]} castShadow>
              <sphereGeometry args={[w / 6.5, 14, 10]} />{mat(r % 2 ? '#d8d2c2' : '#cdc7b6')}
            </mesh>
          )))}
        </group>
      )
    case 'booth':
      return (
        <group>
          <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat('#a9aaa6')}</mesh>
          <mesh position={[0, h * 0.62, -d / 2 - 0.01]}><boxGeometry args={[w * 0.7, h * 0.35, 0.02]} /><meshStandardMaterial color="#0e1318" emissive="#a9b8c8" emissiveIntensity={0.3} /></mesh>
          {[-0.28, 0.28].map(x => <mesh key={x} position={[x * w, h * 0.42, -d / 2 - 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.06, 14]} />{mat('#222')}</mesh>)}
        </group>
      )
    default:
      return (
        <mesh position={[0, h / 2, 0]} castShadow><boxGeometry args={[w, h, d]} />{mat()}</mesh>
      )
  }
}
