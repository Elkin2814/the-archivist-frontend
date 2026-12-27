import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useI18n } from '../i18n/I18nContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { PAYMENTS_ENABLED } from '../config/features.js'
import { useConsent } from '../consent/consent.js'
import { adClient, adSlotId, loadAdsScript } from './placementConfig.js'
import './placement.css'

/**
 * Espacio publicitario (Google AdSense). Reglas:
 * - Cuentas con plan activo: no se muestra nada (ni se carga el script de anuncios).
 * - Sin anuncio real (sin VITE_ADSENSE_CLIENT, sin bloque para este lugar o sin consentimiento): solo se reserva el
 *   espacio con un contenedor vacío, sin textos ni marco, para que luego el anuncio entre sin mover la página.
 * - Con anuncio real lleva la etiqueta "Publicidad" y, solo con los pagos activados (VITE_PAYMENTS_ENABLED), un enlace para quitarla.
 */
export default function AdSlot({ placement, format = 'auto' }) {
  const { t } = useI18n()
  const { premium, ready } = useAuth()
  const ref = useRef(null)
  const client = adClient()
  const slot = adSlotId(placement)
  const consent = useConsent()
  const live = Boolean(client && slot)
  // Sin consentimiento de publicidad no se carga el script de Google ni se pide ningún anuncio.
  const allowed = consent?.ads === true

  useEffect(() => {
    if (!ready || premium || !live || !allowed || !ref.current) return
    loadAdsScript(client)
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Bloqueador de anuncios o script aún no listo: el espacio queda vacío.
    }
  }, [ready, premium, live, allowed, client])

  if (!ready || premium) return null

  // Sin anuncio real: solo el espacio reservado, sin textos.
  if (!live || !allowed) {
    return <div className={`ad ad--empty ad--${placement}`} data-ad-placement={placement} aria-hidden="true" />
  }

  return (
    <aside className={`ad ad--${placement}`} aria-label={t('ads.label')}>
      <div className="ad__head">
        <span>{t('ads.label')}</span>
        {PAYMENTS_ENABLED && <Link to="/account/premium">{t('ads.remove')}</Link>}
      </div>
      <ins ref={ref} className="adsbygoogle ad__unit" style={{ display: 'block' }} data-ad-client={client}
        data-ad-slot={slot} data-ad-format={format} data-full-width-responsive="true" />
    </aside>
  )
}
