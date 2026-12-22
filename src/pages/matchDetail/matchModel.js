/**
 * Lógica pura del detalle de partida: equipos, colores, series de las gráficas y filtros de eventos.
 * Nada de esto toca React ni la red, así que es fácil de probar y de leer.
 */

/** Verde para tu equipo y coral para el rival (el mismo coral de «derrota»). Las variantes distinguen jugadores. */
const YOURS = ['#b5f23d', '#e2f7ae', '#6f9a22']
const FOES = ['#ff7a6b', '#ffcbc4', '#b3453a']
export const NEUTRAL_COLOR = '#919c95'

export function formatClock(seconds) {
  if (seconds == null || Number.isNaN(seconds)) return '—'
  const total = Math.max(0, Math.round(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** 1 234 → «1,234»; desde 10 000 se compacta («12.4K»). */
export function formatCompact(value) {
  if (value == null || Number.isNaN(value)) return '—'
  const abs = Math.abs(value)
  if (abs >= 1_000_000) return `${trim(value / 1_000_000)}M`
  if (abs >= 10_000) return `${trim(value / 1_000)}K`
  return Number.isInteger(value) ? value.toLocaleString('en-US') : value.toFixed(1)
}

function trim(n) {
  return n.toFixed(1).replace(/\.0$/, '')
}

// ---------------------------------------------------------------------------------------------- equipos y jugadores

/**
 * Une la respuesta del backend con los líderes: nombre de cada jugador (líder), color, equipo propio y rival.
 * Si el gamertag no aparece en la partida, el primer equipo hace de «tuyo» solo para elegir colores.
 */
export function buildView(detail, leaderAlias, labels) {
  const known = detail.teams ?? []
  const you = detail.players.find((p) => p.you)
  const yourTeamId = you?.teamId ?? known.find((t) => t.yours)?.teamId ?? known[0]?.teamId ?? detail.players[0]?.teamId
  const hasYou = Boolean(you)

  const seen = new Map()
  const players = detail.players.map((p) => {
    const alias = leaderAlias(p.leaderId) ?? labels.unknownLeader(p.leaderId)
    seen.set(alias, (seen.get(alias) ?? 0) + 1)
    return { ...p, alias, base: alias, yours: p.teamId === yourTeamId }
  })
  // Dos jugadores con el mismo líder en la partida: se numeran para distinguirlos.
  const counter = new Map()
  for (const p of players) {
    if (seen.get(p.base) > 1) {
      const n = (counter.get(p.base) ?? 0) + 1
      counter.set(p.base, n)
      p.alias = `${p.base} ${n}`
    }
  }
  // Con el gamertag que entrega la partida, ese es el nombre; el líder queda como dato secundario (avatar y texto).
  for (const p of players) {
    p.leaderName = p.alias
    p.name = p.gamertag || null
    p.alias = p.name ?? p.alias
  }

  const byTeam = new Map()
  for (const p of players) {
    if (!byTeam.has(p.teamId)) byTeam.set(p.teamId, [])
    byTeam.get(p.teamId).push(p)
  }
  for (const [teamId, list] of byTeam) {
    const palette = teamId === yourTeamId ? YOURS : FOES
    // Quien mira la partida lleva el color principal; el resto, las variantes.
    const ordered = [...list].sort((a, b) => Number(b.you) - Number(a.you) || a.index - b.index)
    ordered.forEach((p, i) => {
      p.color = palette[Math.min(i, palette.length - 1)]
      p.strong = p.you
    })
  }

  const teams = [...byTeam.entries()]
    .map(([teamId, list]) => {
      const info = known.find((t) => t.teamId === teamId)
      const yours = teamId === yourTeamId
      return {
        teamId,
        yours,
        outcome: info?.outcome ?? null,
        players: list,
        color: yours ? YOURS[0] : FOES[0],
        label: hasYou ? (yours ? labels.yourTeam : labels.rivalTeam) : labels.teamN(teamId),
      }
    })
    .sort((a, b) => Number(b.yours) - Number(a.yours) || a.teamId - b.teamId)

  const playerByIndex = new Map(players.map((p) => [p.index, p]))
  return { players, teams, hasYou, yourTeamId, playerByIndex, you: players.find((p) => p.you) ?? null }
}

// ---------------------------------------------------------------------------------------------- series de las gráficas

/**
 * Métricas que se pueden graficar. agg dice cómo se junta un equipo: «sum» suma a sus jugadores y «avg» promedia.
 * rateOf: se calcula a partir de otra serie (recolección por minuto).
 */
export const METRICS = {
  totalSupply: { agg: 'sum' },
  totalEnergy: { agg: 'sum' },
  supplyRate: { agg: 'sum', rateOf: 'totalSupply' },
  energyRate: { agg: 'sum', rateOf: 'totalEnergy' },
  supply: { agg: 'sum' },
  energy: { agg: 'sum' },
  supplySpent: { agg: 'sum' },
  energySpent: { agg: 'sum' },
  population: { agg: 'sum' },
  unitsTrained: { agg: 'sum' },
  unitsLost: { agg: 'sum' },
  kills: { agg: 'sum' },
  valueKilled: { agg: 'sum' },
  valueLost: { agg: 'sum' },
  buildings: { agg: 'sum' },
  techLevel: { agg: 'avg' },
  commandXp: { agg: 'avg' },
  powersCast: { agg: 'sum' },
}

export const METRIC_GROUPS = [
  { key: 'economy', metrics: ['totalSupply', 'totalEnergy', 'supplyRate', 'energyRate', 'supply', 'energy', 'supplySpent', 'energySpent'] },
  { key: 'army', metrics: ['population', 'unitsTrained', 'unitsLost', 'kills', 'valueKilled', 'valueLost'] },
  { key: 'progress', metrics: ['buildings', 'techLevel', 'commandXp', 'powersCast'] },
]

const RATE_WINDOW_SECONDS = 30

/** Cuánto subió un acumulado en la última media minuto, llevado a «por minuto». */
function rateSeries(times, totals) {
  const out = new Array(times.length).fill(0)
  let from = 0
  for (let i = 0; i < times.length; i += 1) {
    while (from < i && times[i] - times[from + 1] >= RATE_WINDOW_SECONDS) from += 1
    const span = times[i] - times[from]
    out[i] = span > 0 ? Math.max(0, Math.round(((totals[i] - totals[from]) / span) * 60)) : 0
  }
  return out
}

/** Serie de un jugador para una métrica (o nulo si el backend no la trae). */
export function playerSeries(detail, playerIndex, metric) {
  const mine = detail.timeline?.players?.[playerIndex]
  if (!mine) return null
  const def = METRICS[metric]
  if (def?.rateOf) {
    const base = mine[def.rateOf]
    return base ? rateSeries(detail.timeline.times, base) : null
  }
  return mine[metric] ?? null
}

/** Serie de un equipo: suma (o promedio) de sus jugadores, punto a punto. */
export function teamSeries(detail, team, metric) {
  const lists = team.players.map((p) => playerSeries(detail, p.index, metric)).filter(Boolean)
  if (lists.length === 0) return null
  const length = detail.timeline.times.length
  const avg = METRICS[metric]?.agg === 'avg'
  const out = new Array(length)
  for (let i = 0; i < length; i += 1) {
    let sum = 0
    for (const list of lists) sum += list[i] ?? 0
    out[i] = avg ? Math.round((sum / lists.length) * 10) / 10 : sum
  }
  return out
}

/** Suma de totales de un equipo para una estadística del jugador (tabla «cara a cara»). */
export function sumStat(team, pick) {
  return team.players.reduce((total, p) => total + (pick(p) ?? 0), 0)
}

// ---------------------------------------------------------------------------------------------- eventos

/** Grupos de eventos: sirven para los filtros, las formas de la línea de tiempo y los íconos. */
export const EVENT_GROUPS = {
  SIGNAL: 'signal',
  POWER_CAST: 'power',
  POWER_UNLOCKED: 'power',
  TECH_RESEARCHED: 'tech',
  TECH_LEVEL: 'tech',
  UNIT_TRAINED: 'unit',
  UNIT_PROMOTED: 'unit',
  UNIT_DEATH: 'combat',
  BUILDING_DEATH: 'combat',
  UNIT_CONTROL: 'combat',
  BUILDING_STARTED: 'build',
  BUILDING_DONE: 'build',
  BUILDING_UPGRADED: 'build',
  BUILDING_RECYCLED: 'build',
  POINT_CAPTURED: 'map',
  PLAYER_LEFT: 'match',
  PLAYER_ELIMINATED: 'match',
  MATCH_END: 'match',
}

export const EVENT_KINDS = Object.keys(EVENT_GROUPS)

/** Forma del marcador en la línea de tiempo (la forma acompaña al color: nunca se distingue solo por tono). */
export const EVENT_SHAPES = {
  SIGNAL: 'alert',
  POWER_CAST: 'circle',
  POWER_UNLOCKED: 'ring',
  TECH_RESEARCHED: 'diamond',
  TECH_LEVEL: 'diamond',
  UNIT_TRAINED: 'dot',
  UNIT_PROMOTED: 'dot',
  UNIT_DEATH: 'triangle',
  BUILDING_DEATH: 'triangle',
  UNIT_CONTROL: 'triangle',
  BUILDING_STARTED: 'square',
  BUILDING_DONE: 'square',
  BUILDING_UPGRADED: 'square',
  BUILDING_RECYCLED: 'square',
  POINT_CAPTURED: 'flag',
  PLAYER_LEFT: 'bar',
  PLAYER_ELIMINATED: 'bar',
  MATCH_END: 'bar',
}

/** Atajos de filtro: qué tipos de evento muestra cada uno. */
export const EVENT_PRESETS = {
  key: ['SIGNAL', 'POWER_CAST', 'TECH_LEVEL', 'TECH_RESEARCHED', 'BUILDING_DEATH', 'UNIT_CONTROL', 'PLAYER_LEFT', 'PLAYER_ELIMINATED', 'MATCH_END'],
  powers: ['SIGNAL', 'POWER_CAST', 'POWER_UNLOCKED'],
  combat: ['UNIT_DEATH', 'BUILDING_DEATH', 'UNIT_CONTROL', 'UNIT_PROMOTED', 'PLAYER_ELIMINATED'],
  build: ['BUILDING_STARTED', 'BUILDING_DONE', 'BUILDING_UPGRADED', 'BUILDING_RECYCLED'],
  tech: ['TECH_RESEARCHED', 'TECH_LEVEL'],
  units: ['UNIT_TRAINED', 'UNIT_PROMOTED'],
  all: EVENT_KINDS,
}

export function sameSet(a, b) {
  if (a.size !== b.size) return false
  for (const item of a) if (!b.has(item)) return false
  return true
}

/** Nombre legible de un identificador (el de la Metadata si existe, si no el propio id). */
export function nameOf(detail, id) {
  if (!id) return ''
  return detail.names?.[id] ?? id
}

/** De qué clase es lo que nombra un evento: sirve para elegir el ícono de reemplazo de su imagen. */
export function iconKindOf(eventKind) {
  if (eventKind === 'POWER_CAST' || eventKind === 'POWER_UNLOCKED') return 'power'
  if (eventKind === 'TECH_RESEARCHED') return 'tech'
  return 'object'
}

/** Imagen oficial (CDN) de un poder, mejora, unidad o edificio; nulo si la Metadata aún no la tiene. */
export function imageOf(detail, id) {
  if (!id) return null
  return detail.images?.[id] ?? null
}

/**
 * Eventos que cumplen los filtros: tipos elegidos, jugadores elegidos (null = todos) y texto.
 * El texto busca en el nombre legible y en el identificador interno.
 */
export function filterEvents(detail, { kinds, players, query, range = null }) {
  const text = query.trim().toLowerCase()
  return detail.events.filter((e) => {
    if (!kinds.has(e.kind)) return false
    if (range && (e.t < range[0] || e.t >= range[1])) return false
    if (players && e.player != null && !players.has(e.player)) return false
    if (players && e.player == null && e.kind !== 'MATCH_END') return false
    if (!text) return true
    return nameOf(detail, e.id).toLowerCase().includes(text) || (e.id ?? '').toLowerCase().includes(text)
  })
}

/** Cuántos eventos hay de cada tipo (para los contadores de los filtros). */
export function countByKind(detail) {
  const counts = {}
  for (const e of detail.events) counts[e.kind] = (counts[e.kind] ?? 0) + 1
  return counts
}

/** Poderes usados por jugador: [{ id, count, times: [s...] }] de más a menos usados. */
export function powersByPlayer(detail) {
  const byPlayer = new Map()
  for (const e of detail.events) {
    if (e.kind !== 'POWER_CAST' || e.player == null || !e.id) continue
    if (!byPlayer.has(e.player)) byPlayer.set(e.player, new Map())
    const mine = byPlayer.get(e.player)
    if (!mine.has(e.id)) mine.set(e.id, { id: e.id, count: 0, times: [] })
    const entry = mine.get(e.id)
    entry.count += 1
    entry.times.push(e.t)
  }
  const out = new Map()
  for (const [player, mine] of byPlayer) {
    out.set(player, [...mine.values()].sort((a, b) => b.count - a.count || a.times[0] - b.times[0]))
  }
  return out
}

// ---------------------------------------------------------------------------------------------- ejes

/** Máximo «redondo» para el eje vertical y sus marcas (a lo sumo 5 tramos). */
export function niceScale(max, maxIntervals = 5) {
  if (!(max > 0)) return { max: 1, ticks: [0, 1] }
  const magnitude = 10 ** Math.floor(Math.log10(max / maxIntervals))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => Math.ceil(max / s) <= maxIntervals) ?? 10 * magnitude
  const top = Math.ceil(max / step) * step
  const ticks = []
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000)
  return { max: Math.round(top * 1000) / 1000, ticks }
}

/** Marcas del eje del tiempo: cada tantos segundos como hagan falta para no pasar de maxTicks. */
export function timeTicks(durationSeconds, maxTicks = 8) {
  const steps = [5, 10, 15, 30, 60, 120, 180, 300, 600, 900, 1200, 1800]
  const limit = Math.max(2, maxTicks)
  const step = steps.find((s) => durationSeconds / s <= limit) ?? 3600
  const ticks = []
  for (let t = 0; t <= durationSeconds; t += step) ticks.push(t)
  return ticks
}

/** Marcas «redondas» dentro de una ventana [desde, hasta] de la línea de tiempo (para el zoom). */
export function windowTicks(from, to, maxTicks = 8) {
  const steps = [1, 2, 5, 10, 15, 30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600]
  const span = Math.max(1, to - from)
  const step = steps.find((s) => span / s <= Math.max(2, maxTicks)) ?? 3600
  const ticks = []
  for (let t = Math.ceil(from / step) * step; t <= to + 1e-6; t += step) ticks.push(t)
  return ticks
}

/** Mantiene la ventana dentro de la partida y con un ancho mínimo (segundos). */
export function clampWindow([from, to], total, minSpan = 20) {
  const span = Math.min(total, Math.max(minSpan, to - from))
  let start = Math.max(0, Math.min(from, total - span))
  if (!Number.isFinite(start)) start = 0
  return [start, start + span]
}

/**
 * Acerca o aleja la ventana dejando quieto el instante `anchor` (el que está bajo el cursor), como en un editor de
 * video. `factor` < 1 acerca y > 1 aleja.
 */
export function zoomWindow([from, to], factor, anchor, total, minSpan = 20) {
  const span = to - from
  const nextSpan = Math.min(total, Math.max(minSpan, span * factor))
  const ratio = span > 0 ? (anchor - from) / span : 0.5
  const start = anchor - ratio * nextSpan
  return clampWindow([start, start + nextSpan], total, minSpan)
}

/**
 * Separa en vertical los marcadores que caen casi en el mismo punto de un carril: el primero va al centro y los
 * siguientes se alternan arriba y abajo. Devuelve el desplazamiento (px) de cada evento, en el mismo orden.
 */
export function staggerOffsets(points, gap = 7, step = 7) {
  const offsets = new Array(points.length).fill(0)
  const byLane = new Map()
  points.forEach((p, i) => {
    if (!byLane.has(p.lane)) byLane.set(p.lane, [])
    byLane.get(p.lane).push(i)
  })
  for (const indices of byLane.values()) {
    indices.sort((a, b) => points[a].x - points[b].x)
    let clusterX = -Infinity
    let n = 0
    for (const i of indices) {
      if (points[i].x - clusterX < gap) {
        n += 1
      } else {
        clusterX = points[i].x
        n = 0
      }
      offsets[i] = n === 0 ? 0 : (n % 2 === 1 ? -1 : 1) * Math.ceil(n / 2) * step * (n > 2 ? 0.75 : 1)
    }
  }
  return offsets.map((o) => Math.max(-11, Math.min(11, o)))
}

// ---------------------------------------------------------------------------------------------- matrices

/**
 * Cuántos eventos de cada tipo hizo cada jugador: Map(jugador → { tipo: n }). Los eventos sin jugador
 * (el fin de la partida) no cuentan; las muertes cuentan al dueño de lo que murió.
 */
export function kindMatrix(detail) {
  const rows = new Map()
  for (const e of detail.events) {
    if (e.player == null) continue
    if (!rows.has(e.player)) rows.set(e.player, {})
    const row = rows.get(e.player)
    row[e.kind] = (row[e.kind] ?? 0) + 1
  }
  return rows
}

/** Poderes de líder lanzados: columnas (de más a menos lanzados) y Map(jugador → { poder: [segundos...] }). */
export function powerMatrix(detail) {
  const rows = new Map()
  const totals = new Map()
  for (const e of detail.events) {
    if (e.kind !== 'POWER_CAST' || e.player == null || !e.id) continue
    if (!rows.has(e.player)) rows.set(e.player, {})
    const row = rows.get(e.player)
    if (!row[e.id]) row[e.id] = []
    row[e.id].push(e.t)
    totals.set(e.id, (totals.get(e.id) ?? 0) + 1)
  }
  const columns = [...totals.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([id]) => id)
  return { columns, rows }
}

/**
 * Actividad por minuto: Map(jugador → [n por minuto]) contando solo los tipos pedidos.
 * Devuelve también cuántos minutos tiene la partida (el último, aunque sea parcial, cuenta).
 */
export function minuteMatrix(detail, kinds) {
  const last = Math.max(detail.durationSeconds, ...detail.events.map((e) => e.t), 0)
  const minutes = Math.max(1, Math.ceil(last / 60))
  const rows = new Map()
  for (const e of detail.events) {
    if (e.player == null || !kinds.has(e.kind)) continue
    if (!rows.has(e.player)) rows.set(e.player, new Array(minutes).fill(0))
    const slot = Math.min(minutes - 1, Math.floor(e.t / 60))
    rows.get(e.player)[slot] += 1
  }
  return { minutes, rows }
}

// ---------------------------------------------------------------------------------------------- señales de Juego limpio

/** Señales del jugador que mira la partida, en orden de tiempo y con el instante en segundos (`t`). */
export function signalList(detail) {
  const items = detail.signals?.items ?? []
  return items.map((s) => ({ ...s, t: s.tMs / 1000, key: `${s.detector}-${s.tMs}` })).sort((a, b) => a.t - b.t)
}

/**
 * El evento de la partida al que apunta una señal, si lo hay: un lanzamiento (poder relanzado) o un poder
 * desbloqueado (poder caro demasiado pronto) del jugador, en ese instante. Las demás señales hablan de recursos.
 */
export function signalEvent(detail, signal) {
  const player = detail.signals?.playerIndex
  const wanted = signal.detector === 'RAPID_RECAST' ? 'POWER_CAST' : signal.detector === 'EARLY_EXPENSIVE_POWER' ? 'POWER_UNLOCKED' : null
  if (player == null || !wanted) return null
  let best = null
  for (const e of detail.events) {
    if (e.kind !== wanted || e.player !== player) continue
    const gap = Math.abs(e.t - signal.t)
    if (gap <= 1.5 && (best == null || gap < best.gap)) best = { e, gap }
  }
  return best?.e ?? null
}

/** Texto de una señal con el nombre legible del poder en lugar de su identificador interno (si la señal apunta a uno). */
export function signalText(detail, signal) {
  const event = signalEvent(detail, signal)
  if (!event?.id || !signal.detail) return signal.detail ?? ''
  const name = nameOf(detail, event.id)
  return name === event.id ? signal.detail : signal.detail.split(event.id).join(name)
}

/**
 * Los mismos eventos más una marca «SIGNAL» por cada señal de Juego limpio, puesta en el jugador que mira la partida.
 * Así las señales salen en la línea de tiempo, en los filtros y en los carriles igual que cualquier otro evento.
 */
export function withSignalEvents(detail) {
  const you = detail.signals?.playerIndex
  const list = signalList(detail)
  if (you == null || list.length === 0) return detail
  const marks = list.map((s) => ({
    t: s.t, kind: 'SIGNAL', player: you, id: null, detector: s.detector, severity: s.severity, text: signalText(detail, s), signal: s.key,
  }))
  return { ...detail, events: [...detail.events, ...marks].sort((a, b) => a.t - b.t) }
}

/** Color de una señal según su gravedad (el texto siempre la acompaña). */
export function signalColor(severity) {
  return severity >= 3 ? '#ff5c5c' : '#f5b942'
}
