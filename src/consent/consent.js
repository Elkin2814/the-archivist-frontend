import { useSyncExternalStore } from 'react'

/**
 * Consentimiento de cookies de publicidad. La sesión de cuenta y el idioma son "estrictamente necesarios" y no pasan por aquí.
 * Se guarda en este navegador (localStorage): { ads: boolean, at: ISO }. Sin decisión = null = no se carga AdSense.
 */
const KEY = 'archivist.consent.v1'
const EVENT = 'archivist:consent'
const OPEN_EVENT = 'archivist:consent-open'

let cached
const read = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(KEY))
    if (value && typeof value.ads === 'boolean') return value
  } catch {
    // Sin almacenamiento o valor dañado: se trata como "sin decisión".
  }
  return null
}

function snapshot() {
  if (cached === undefined) cached = read()
  return cached
}

export function setAdsConsent(ads) {
  cached = { ads, at: new Date().toISOString() }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cached))
  } catch {
    // Sin almacenamiento: la decisión vale solo para esta visita.
  }
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(callback) {
  window.addEventListener(EVENT, callback)
  return () => window.removeEventListener(EVENT, callback)
}

/** { ads, at } o null si la persona aún no ha decidido. */
export function useConsent() {
  return useSyncExternalStore(subscribe, snapshot, () => null)
}

/** Reabre el aviso (enlace "Preferencias de cookies"). */
/** El aviso y el enlace "Preferencias de cookies" solo existen cuando hay anuncios configurados (VITE_ADSENSE_CLIENT). */
export const CONSENT_NEEDED = Boolean(import.meta.env.VITE_ADSENSE_CLIENT)

export const openConsentPanel = () => window.dispatchEvent(new Event(OPEN_EVENT))
export const onOpenConsentPanel = (callback) => {
  window.addEventListener(OPEN_EVENT, callback)
  return () => window.removeEventListener(OPEN_EVENT, callback)
}
