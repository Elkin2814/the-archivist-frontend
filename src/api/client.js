/**
 * Cliente del backend de The Archivist.
 * En desarrollo, Vite reenvía /api al backend (ver vite.config.js).
 * En producción se puede cambiar con VITE_API_URL.
 */
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api'

export class ApiError extends Error {
  /** kind: 'notFound' | 'badRequest' | 'unauthorized' | 'forbidden' | 'conflict' | 'tooMany' | 'unavailable' | 'busy' | 'network' | 'unknown' */
  constructor(kind, status, detail, body) {
    super(detail || kind)
    this.kind = kind
    this.status = status
    this.body = body
  }
}

const KINDS = { 400: 'badRequest', 401: 'unauthorized', 403: 'forbidden', 404: 'notFound', 409: 'conflict', 429: 'tooMany', 503: 'unavailable' }

/** Token anti-CSRF: el backend lo deja en una cookie legible y lo exige en un encabezado en cada escritura. */
function csrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)archivist_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

/**
 * Llamada al backend. Las cookies de sesión viajan siempre (credentials: 'include') y son httpOnly: este código nunca
 * ve el token. En POST/PATCH/DELETE se agrega el token anti-CSRF.
 */
export async function request(path, { signal, method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') {
    // Si aún no hay token anti-CSRF (primera visita), se pide la sesión: el backend lo deja en la cookie.
    if (!csrfToken()) await fetch(BASE_URL + '/auth/session', { credentials: 'include' }).catch(() => {})
    const csrf = csrfToken()
    if (csrf) headers['X-CSRF-Token'] = csrf
  }
  let response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'include',
      signal,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError('network', 0)
  }

  if (response.status === 204) return null
  if (response.ok) return response.json()

  // El backend responde errores como ProblemDetail ({ title, detail, status, code? }).
  let parsed
  try {
    parsed = await response.json()
  } catch {
    parsed = undefined
  }
  const kind = parsed?.reason === 'busy' ? 'busy' : KINDS[response.status] ?? 'unknown'
  throw new ApiError(kind, response.status, parsed?.detail, parsed)
}

// Las estadísticas del meta casi no cambian de un minuto a otro (son decenas de miles de partidas) y el backend las
// cachea igual: aquí se guardan 5 minutos para que volver a un líder, o cambiar de idioma, no pida nada de nuevo.
// Los nombres de líderes se traducen en el front (useLeaderResolver), así que el idioma no forma parte de la clave.
const STATS_TTL_MS = 5 * 60 * 1000
const STATS_CACHE_MAX = 300
const statsCache = new Map()

// Un cálculo que el backend aún no tiene guardado puede encontrar la cola llena: se espera y se vuelve a pedir antes
// de avisar al visitante.
const BUSY_RETRIES = 2
const BUSY_WAIT_MS = 5000

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

async function requestWhenFree(path, opts) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request(path, opts)
    } catch (err) {
      if (err.kind !== 'busy' || attempt >= BUSY_RETRIES) throw err
      await pause(BUSY_WAIT_MS, opts?.signal)
    }
  }
}

async function cachedRequest(path, opts) {
  const hit = statsCache.get(path)
  if (hit && Date.now() - hit.at < STATS_TTL_MS) return hit.data
  const data = await requestWhenFree(path, opts)
  if (statsCache.size >= STATS_CACHE_MAX) statsCache.clear()
  statsCache.set(path, { data, at: Date.now() })
  return data
}

const tag = (gamertag) => encodeURIComponent(gamertag.trim())

/** Arma el query string y omite lo nulo o vacío. */
function query(params) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value)
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  leaders: (lang, opts) => request(`/leaders?lang=${lang}`, opts),
  maps: (opts) => request('/metadata/maps', opts),
  playlists: (opts) => request('/metadata/playlists', opts),
  seasons: (opts) => request('/metadata/seasons', opts),
  csrDesignations: (opts) => request('/metadata/csr-designations', opts),
  // playlistId (opcional): limita el resultado a un modo de juego (cola) concreto.
  playerSummary: (gamertag, lang, playlistId, opts) =>
    request(`/players/${tag(gamertag)}/summary?lang=${lang}${playlistId ? `&playlistId=${playlistId}` : ''}`, opts),
  playerHistory: (gamertag, page, size, playlistId, opts) =>
    request(
      `/players/${tag(gamertag)}/history?page=${page}&size=${size}${playlistId ? `&playlistId=${playlistId}` : ''}`,
      opts,
    ),
  // Detalle de una partida terminada (gráficas, estadísticas y eventos). No se cachea aquí: el backend ya guarda el análisis
  // un rato. `gamertag` solo sirve para saber cuál de los participantes eres tú; el backend no devuelve los de los demás.
  matchDetail: (matchId, gamertag, opts) =>
    request(`/matches/${encodeURIComponent(matchId)}/detail${query({ gamertag })}`, opts),
  // Estadísticas del meta (capa permanente, sin gamertags). `filters` es opcional y acepta:
  // { playlistId, minDesignation, maxDesignation, teamSize, gameMode, from, minMatches }.
  statsLeaders: (filters, opts) => cachedRequest(`/stats/leaders${query(filters)}`, opts),
  leaderBreakdown: (leaderId, filters, opts) =>
    cachedRequest(`/stats/leaders/${leaderId}/breakdown${query(filters)}`, opts),
  leaderMatchups: (leaderId, filters, opts) =>
    cachedRequest(`/stats/leaders/${leaderId}/matchups${query(filters)}`, opts),
  leaderSynergies: (leaderId, filters, opts) =>
    cachedRequest(`/stats/leaders/${leaderId}/synergies${query(filters)}`, opts),
  // Meta general (inicio, mapas, modos, poderes, sinergias): mismos filtros que statsLeaders.
  statsOverview: (opts) => cachedRequest('/stats/overview', opts),
  statsMaps: (filters, opts) => cachedRequest(`/stats/maps${query(filters)}`, opts),
  statsModes: (filters, opts) => cachedRequest(`/stats/modes${query(filters)}`, opts),
  statsPowers: (filters, opts) => cachedRequest(`/stats/powers${query(filters)}`, opts),
  statsSynergy: (filters, opts) => cachedRequest(`/stats/synergy${query(filters)}`, opts),
  // Clasificación: leaderboard oficial (top 250 por cola), clasificación propia, rangos y récords.
  rankingPlaylists: (opts) => cachedRequest('/rankings/playlists', opts),
  rankingOfficial: (playlistId, limit, offset, opts) =>
    cachedRequest(`/rankings/players${query({ playlistId, limit, offset })}`, opts),
  rankingTracked: (playlistId, limit, offset, opts) =>
    cachedRequest(`/rankings/tracked${query({ playlistId, limit, offset })}`, opts),
  rankingDistribution: (playlistId, days, opts) =>
    cachedRequest(`/rankings/distribution${query({ playlistId, days })}`, opts),
  rankingRecords: (playlistId, days, opts) => cachedRequest(`/rankings/records${query({ playlistId, days })}`, opts),
  playerClassification: (gamertag, opts) => request(`/players/${tag(gamertag)}/classification`, opts),
  // Cuentas: sesión en cookie httpOnly (el front nunca maneja el token).
  session: (opts) => request('/auth/session', opts),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  verifyEmail: (token) => request('/auth/verify-email', { method: 'POST', body: { token } }),
  resendVerification: () => request('/auth/resend-verification', { method: 'POST' }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: { token, password } }),
  updateAccount: (body) => request('/account', { method: 'PATCH', body }),
  changePassword: (currentPassword, newPassword) =>
    request('/account/password', { method: 'POST', body: { currentPassword, newPassword } }),
  deleteAccount: (password) => request('/account', { method: 'DELETE', body: { password } }),
  sessions: (opts) => request('/account/sessions', opts),
  revokeOtherSessions: () => request('/account/sessions', { method: 'DELETE' }),
  accountSearches: (opts) => request('/account/searches', opts),
  saveSearch: (gamertag) => request('/account/searches', { method: 'POST', body: { gamertag } }),
  clearSearches: () => request('/account/searches', { method: 'DELETE' }),
  // Pagos para quitar anuncios: el cobro lo hace la pasarela; aquí solo se pide el enlace de pago y el estado.
  billingPlans: (opts) => request('/billing/plans', opts),
  subscription: (opts) => request('/billing/subscription', opts),
  checkout: (plan, autoRenew) => request('/billing/checkout', { method: 'POST', body: { plan, autoRenew } }),
  cancelRenewal: () => request('/billing/cancel', { method: 'POST' }),
  sandboxComplete: (reference) => request('/billing/sandbox/complete', { method: 'POST', body: { reference } }),
  // IA: guías aprendidas de las partidas. Responde null (204) si todavía no hay modelo o datos para lo pedido.
  aiModel: (opts) => cachedRequest('/ai/model', opts),
  aiLeaders: (mode, size, opts) => cachedRequest(`/ai/leaders${query({ mode, size })}`, opts),
  aiMeta: (mode, size, opts) => cachedRequest(`/ai/meta${query({ mode, size })}`, opts),
  aiPlan: ({ mode, size, me, allies, enemies, map, skill }, opts) =>
    cachedRequest(`/ai/plan${query({ mode, size, me, allies: allies?.join(','), enemies: enemies?.join(','), map, skill })}`, opts),
  aiSituation: (situation, opts) => cachedRequest(`/ai/situation${query(situation)}`, opts),
  aiAsk: (body, opts) => request('/ai/ask', { ...opts, method: 'POST', body }),
  aiStory: (matchId, opts) => cachedRequest(`/ai/matches/${encodeURIComponent(matchId)}/story`, opts),
  // Juego limpio: el informe de un gamertag no se cachea aquí (el backend ya lo hace y puede pedir eventos nuevos).
  integrityOverview: (opts) => cachedRequest('/integrity/overview', opts),
  integrityPlayer: (gamertag, leaderId, opts) =>
    request(`/integrity/players/${tag(gamertag)}${query({ leaderId })}`, opts),
}
