import { Bomb, EyeOff, Flame, HeartPulse, PlaneLanding, ShieldHalf, Sparkles } from 'lucide-react'
import { powerType } from './gameNames.js'

const GLYPHS = {
  damage: Flame, mine: Bomb, drop: PlaneLanding, defense: ShieldHalf, heal: HeartPulse, stealth: EyeOff, buff: Sparkles,
}

/** Ícono según lo que hace el poder (daño, mina, refuerzos, defensa, curación, engaño o mejora). */
export default function PowerGlyph({ powerKey, size = 18 }) {
  const Glyph = GLYPHS[powerType(powerKey)]
  return <Glyph size={size} strokeWidth={1.5} aria-hidden="true" />
}
