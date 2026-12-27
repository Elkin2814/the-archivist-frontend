/** Números y listas de las guías de la IA. Sin componentes: solo formato. */

/** "+8.4" / "−3.6": siempre con signo, porque son puntos que suman o restan. */
export const signed = (n) => (n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)}`)

export const whole = (n) => (n == null ? '—' : `${n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.round(n)}%`)

/** Una probabilidad dicha como frecuencia: "gana 4 de cada 10" se entiende mejor que "42.1 %". */
export function frequency(value, t) {
  if (value >= 97) return t('ai.nf.sure')
  if (value < 9.5) return t('ai.nf.one', { n: Math.max(11, Math.round(100 / Math.max(value, 0.5))) })
  if (value >= 45 && value <= 55) return t('ai.nf.half')
  return t('ai.nf.ten', { n: Math.min(9, Math.round(value / 10)) })
}

/** Color de un efecto: solo se pinta si supera su margen de error. */
export const toneOfEffect = (effect, margin = 0) => (Math.abs(effect) <= margin ? 'even' : effect > 0 ? 'win' : 'loss')

/** 'SGT. Forge' → 'Forge': sin el rango, para espacios angostos. */
export const shortName = (alias) => alias.replace(/^(?:CPT|CAPT|PROF|SGT|CDTE|CMDR|CDR|COMM)\.\s*/i, '')

export const roundK = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(n))

// ------------------------------------------------------------------ estado del constructor en la dirección (para compartir)

const LEADERS = 16
const inRange = (n, min, max, fallback) => (Number.isInteger(n) && n >= min && n <= max ? n : fallback)

function slots(text, size) {
  const ids = (text ?? '').split('.').map(Number)
  return Array.from({ length: size }, (_, i) => inRange(ids[i], 1, LEADERS, 0))
}

/** Lee la composición de la dirección. Los espacios vacíos son 0. `mine[0]` es la persona que consulta. */
export function readDraft(params) {
  const mode = params.get('mode') === '6' ? 6 : 3
  const size = inRange(Number(params.get('size') ?? 3), 1, 3, 3)
  const skill = inRange(Number(params.get('skill') ?? 0), -2, 2, 0)
  return { mode, size, skill, map: params.get('map') || null, mine: slots(params.get('us'), size), theirs: slots(params.get('them'), size) }
}

/** La composición como parámetros de la dirección, sin lo que está en su valor normal. */
export function writeDraft({ mode, size, skill, map, mine, theirs }) {
  const out = {}
  if (mode !== 3) out.mode = String(mode)
  if (size !== 3) out.size = String(size)
  if (skill) out.skill = String(skill)
  if (map) out.map = map
  if (mine.some(Boolean)) out.us = mine.join('.')
  if (theirs.some(Boolean)) out.them = theirs.join('.')
  return out
}
