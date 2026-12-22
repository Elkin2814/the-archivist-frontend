import { useSyncExternalStore } from 'react'

/**
 * Lista personal de gamertags de "Juego limpio".
 * Vive solo en el navegador (localStorage): el servidor no guarda ninguna lista de jugadores.
 * Si el navegador bloquea el almacenamiento, la lista sigue funcionando en memoria hasta cerrar la página.
 */
const KEY = 'archivist.watchlist.v1'
export const WATCHLIST_MAX = 50
export const GROUP_MAX = 8

// Misma regla que valida el backend (PlayerController): letras, números y espacios, hasta 16.
const VALID = /^[\p{L}\p{N} ]{1,16}$/u

const clean = (raw) => String(raw ?? '').trim().replace(/\s+/g, ' ')
const same = (a, b) => a.toLowerCase() === b.toLowerCase()

/**
 * Saca gamertags de un texto pegado. Un gamertag puede llevar espacios, así que solo se separa por
 * salto de línea, coma o punto y coma. Devuelve también cuántos nombres no valían y cuántos sobraron.
 */
export function parseGamertags(text, max = Infinity) {
  const seen = new Set()
  const valid = []
  let invalid = 0
  for (const piece of String(text ?? '').split(/[\n\r,;]+/)) {
    const gamertag = clean(piece)
    if (!gamertag || seen.has(gamertag.toLowerCase())) continue
    seen.add(gamertag.toLowerCase())
    if (VALID.test(gamertag)) valid.push(gamertag)
    else invalid += 1
  }
  return { tags: valid.slice(0, max), invalid, truncated: Math.max(0, valid.length - max) }
}

const isEntry = (e) => e && typeof e.gamertag === 'string' && VALID.test(e.gamertag)

let persistent = true
let state = null
const listeners = new Set()

function load() {
  let raw
  try {
    raw = window.localStorage.getItem(KEY)
  } catch {
    persistent = false
    return []
  }
  try {
    const parsed = JSON.parse(raw ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, WATCHLIST_MAX) : []
  } catch {
    return []
  }
}

const snapshot = () => (state ??= load())

function commit(next) {
  state = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
    persistent = true
  } catch {
    persistent = false
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Si la lista cambia en otra pestaña, esta se entera.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return
    state = load()
    listeners.forEach((listener) => listener())
  })
}

const stamp = (report) => ({
  verdict: report.verdict ?? null,
  score: report.score ?? null,
  checkedAt: new Date().toISOString(),
})

export const watchlist = {
  /** 'added' | 'exists' | 'full' | 'invalid'. Con un informe, guarda también su veredicto. */
  add(raw, report) {
    const gamertag = clean(raw)
    if (!VALID.test(gamertag)) return 'invalid'
    const list = snapshot()
    if (list.some((e) => same(e.gamertag, gamertag))) return 'exists'
    if (list.length >= WATCHLIST_MAX) return 'full'
    const entry = {
      gamertag: report?.gamertag ?? gamertag,
      addedAt: new Date().toISOString(),
      verdict: null,
      score: null,
      checkedAt: null,
      ...(report ? stamp(report) : {}),
    }
    commit([entry, ...list])
    return 'added'
  },

  remove(gamertag) {
    const list = snapshot()
    if (list.some((e) => same(e.gamertag, gamertag))) commit(list.filter((e) => !same(e.gamertag, gamertag)))
  },

  /** Actualiza el veredicto de un jugador que ya está en la lista (si no está, no hace nada). */
  update(gamertag, report) {
    const list = snapshot()
    if (!list.some((e) => same(e.gamertag, gamertag))) return
    commit(list.map((e) => (same(e.gamertag, gamertag) ? { ...e, gamertag: report.gamertag ?? e.gamertag, ...stamp(report) } : e)))
  },
}

export function useWatchlist() {
  const list = useSyncExternalStore(subscribe, snapshot)
  return {
    list,
    persistent,
    has: (gamertag) => list.some((e) => same(e.gamertag, gamertag)),
  }
}
