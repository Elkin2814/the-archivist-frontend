import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useI18n } from '../i18n/I18nContext.jsx'
import { CONSENT_NEEDED, onOpenConsentPanel, setAdsConsent, useConsent } from './consent.js'
import './consent.css'

/** Aviso de cookies: aparece hasta que la persona decide, y se puede reabrir desde el pie del menú. */
export default function ConsentNotice() {
  const { t } = useI18n()
  const consent = useConsent()
  const [reopened, setReopened] = useState(false)
  useEffect(() => onOpenConsentPanel(() => setReopened(true)), [])

  if (!CONSENT_NEEDED || (consent && !reopened)) return null
  const choose = (ads) => {
    setAdsConsent(ads)
    setReopened(false)
  }

  return (
    <section className="consent" role="dialog" aria-label={t('consent.title')}>
      <h2>{t('consent.title')}</h2>
      <p>
        {t('consent.text')} <Link to="/legal/cookies">{t('consent.more')}</Link>
      </p>
      {consent && <p className="consent__now">{consent.ads ? t('consent.nowOn') : t('consent.nowOff')}</p>}
      <div className="consent__actions">
        <button type="button" className="btn" onClick={() => choose(false)}>{t('consent.reject')}</button>
        <button type="button" className="btn btn--primary" onClick={() => choose(true)}>{t('consent.accept')}</button>
      </div>
    </section>
  )
}
