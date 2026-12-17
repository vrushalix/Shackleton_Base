import { useEffect, useState } from 'react'
import { MAX_STEP } from './habitat'
// The selected growth step is shared by all tabs (stored locally) so tables always match the 3D model.
const KEY = 'lh.step'
export function useStep(initial = 1): [number, (s: number | ((p: number) => number)) => void] {
  const [step, setStep] = useState<number>(() => {
    const v = Number(localStorage.getItem(KEY))
    return Number.isFinite(v) && localStorage.getItem(KEY) !== null ? Math.max(0, Math.min(MAX_STEP, v)) : initial
  })
  useEffect(() => { localStorage.setItem(KEY, String(step)) }, [step])
  return [step, setStep]
}
