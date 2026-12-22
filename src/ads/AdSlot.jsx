import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useI18n } from '../i18n/I18nContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { useConsent } from '../consent/consent.js'
import { adClient, adSlotId, adsPreview, loadAdsScript } from './adsConfig.js'
import './ads.css'

/**
 * Espacio publicitario (Google AdSense). Reglas:
 * - Cuentas con plan activo: no se muestra nada (ni se carga el script de anuncios).
 * - Sin VITE_ADSENSE_CLIENT o sin bloque configurado para este lugar: en producción no ocupa espacio; en desarrollo
 *   (o con VITE_ADS_PREVIEW=true) dibuja un recuadro de muestra para ver dónde irá.
 * - Siempre lleva la etiqueta "Publicidad" y un enlace para quitarla.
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
  if (live && !allowed && !adsPreview()) return null
  if (!live && !adsPreview()) return null

  return (
    <aside className={`ad ad--${placement}`} aria-label={t('ads.label')}>
      <div className="ad__head">
        <span>{t('ads.label')}</span>
        <Link to="/account/premium">{t('ads.remove')}</Link>
      </div>
      {live && allowed ? (
        <ins ref={ref} className="adsbygoogle ad__unit" style={{ display: 'block' }} data-ad-client={client}
          data-ad-slot={slot} data-ad-format={format} data-full-width-responsive="true" />
      ) : (
        <div className="ad__preview">{t('ads.preview', { placement })}</div>
      )}
    </aside>
  )
}
