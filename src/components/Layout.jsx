import { Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { ChevronLeft, LogIn } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { useReferenceData } from '../api/ReferenceDataContext.jsx'
import { ACCOUNTS_ENABLED, PAYMENTS_ENABLED } from '../config/features.js'
import { AdSlot, ConsentNotice } from './optionalParts.jsx'
import '../pages/account/account.css'
import { useI18n } from '../i18n/I18nContext.jsx'
import { SECTIONS, hasTabs, sectionFor } from './nav.js'
import { FrameTabsContext } from './frameContext.js'
import { BRAND_LOGO, BRAND_NAME } from './brand.js'
import { CONSENT_NEEDED, openConsentPanel } from '../consent/consent.js'

const STORAGE_KEY = 'archivist.sidebar.collapsed'

function readCollapsed() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function LanguageToggle({ compact }) {
  const { lang, setLang, t } = useI18n()
  if (compact) {
    const next = lang === 'es' ? 'en' : 'es'
    return (
      <button type="button" className="lang-mini" onClick={() => setLang(next)} aria-label={t('common.language')} title={next.toUpperCase()}>
        {lang.toUpperCase()}
      </button>
    )
  }
  return (
    <div className="lang-toggle" role="group" aria-label={t('common.language')}>
      {['es', 'en'].map((code) => (
        <button key={code} type="button" aria-pressed={lang === code} onClick={() => setLang(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

/** Mientras se descarga una página diferida. */
function PageLoading() {
  return (
    <section className="card" aria-busy="true">
      <div className="skeleton" style={{ width: '60%' }} />
      <div className="skeleton" style={{ width: '85%' }} />
      <div className="skeleton" style={{ width: '45%' }} />
    </section>
  )
}

/** Acceso a la cuenta en el menú: iniciales y estado del plan, o "Iniciar sesión". */
function AccountEntry() {
  const { t } = useI18n()
  const { account, premium, ready } = useAuth()
  if (!ready) return null
  if (!account) {
    return (
      <NavLink to="/account/login" className="acc-nav" title={t('account.login.submit')}>
        <span className="acc-nav__avatar"><LogIn size={15} strokeWidth={1.8} aria-hidden="true" /></span>
        <span className="acc-nav__text"><strong>{t('account.login.submit')}</strong><span>{t('account.nav.hint')}</span></span>
      </NavLink>
    )
  }
  const name = account.displayName ?? account.gamertag ?? account.email
  return (
    <NavLink to="/account" end className="acc-nav" title={name}>
      <span className={`acc-nav__avatar ${premium ? 'acc-nav__avatar--premium' : ''}`} aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>
      <span className="acc-nav__text"><strong>{name}</strong><span>{PAYMENTS_ENABLED ? (premium ? t('account.nav.premium') : t('account.nav.free')) : t('account.eyebrow')}</span></span>
    </NavLink>
  )
}

/**
 * Menú lateral simple que se puede retraer.
 * Expandido: ícono + texto. Retraído: solo íconos, con su nombre a la derecha al pasar el cursor.
 * Sin animaciones de ancho: al cambiar de tamaño el contenido se coloca de una vez (animarlo obliga a recalcular
 * toda la página en cada cuadro y se sentía lento).
 */
function Sidebar({ collapsed, onToggle }) {
  const { t } = useI18n()

  const groups = [
    { key: 'main', items: SECTIONS.filter((s) => s.group === 'main') },
    { key: 'analysis', items: SECTIONS.filter((s) => s.group === 'analysis') },
  ]

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar--collapsed' : ''}`}>
      <div className="brand-row">
        <NavLink to="/" className="brand" aria-label={BRAND_NAME}>
          <img className="brand__logo" src={BRAND_LOGO} alt="" width="66" height="66" />
          <span className="brand__text">
            <span className="brand__name">{BRAND_NAME}</span>
            <span className="brand__sub">Halo Wars 2</span>
          </span>
        </NavLink>
        <button
          type="button"
          className="sidebar__toggle"
          onClick={onToggle}
          aria-label={t(collapsed ? 'nav.expand' : 'nav.collapse')}
          aria-expanded={!collapsed}
        >
          <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      <nav className="nav-groups" aria-label={t('nav.label')}>
        {groups.map((group) => (
          <div key={group.key} className="nav-group">
            <span className="nav-group__title">{t(`nav.group.${group.key}`)}</span>
            {group.items.map(({ key, path, icon: Icon, end, badge }) => (
              <NavLink
                key={key}
                to={path}
                end={end}
                className="nav-link"
                aria-label={collapsed ? t(`nav.${key}`) : undefined}
              >
                <span className="nav-link__icon">
                  <Icon size={19} strokeWidth={1.5} aria-hidden="true" />
                  {badge && <span className="nav-link__dot" aria-hidden="true" />}
                </span>
                <span className="nav-link__label">{t(`nav.${key}`)}</span>
                {badge && <span className="nav-link__badge">{badge}</span>}
                <span className="nav-tip" aria-hidden="true">{t(`nav.${key}`)}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        {ACCOUNTS_ENABLED && <AccountEntry />}
        <LanguageToggle compact={collapsed} />
        <p className="legal">{t('legal.notice')}</p>
        <nav className="legal-links" aria-label={t('legal.nav')}>
          <NavLink to="/legal/privacy">{t('legal.privacy')}</NavLink>
          <NavLink to="/legal/terms">{t('legal.terms')}</NavLink>
          <NavLink to="/legal/cookies">{t('legal.cookies')}</NavLink>
          {CONSENT_NEEDED && <button type="button" onClick={openConsentPanel}>{t('legal.preferences')}</button>}
        </nav>
      </div>
    </aside>
  )
}

export default function Layout() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const current = sectionFor(pathname)
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [tabsSlot, setTabsSlot] = useState(null)
  const framed = hasTabs(pathname)
  // Un anuncio al pie de cada página, salvo en la cuenta (pagos y ajustes) y en el inicio (lleva el suyo).
  // Tampoco en páginas legales ni en la 404 (AdSense no admite anuncios en páginas sin contenido).
  const unknown = pathname !== '/' && current.key === 'home'
  const showAd = pathname !== '/' && !unknown && !pathname.startsWith('/account') && !pathname.startsWith('/legal')

  // Título y descripción de la pestaña según la sección (la web es una SPA con un solo index.html).
  const heading = unknown ? t('notFound.title') : t(`nav.${current.key}`)
  // Cada líder y pestaña lleva título propio ("Captain Cutter: power build by rank"), para los buscadores.
  const { leaderByKey } = useReferenceData()
  const [, root, leaderKey, tab = 'overview'] = pathname.split('/')
  const leader = root === 'leaders' && leaderKey ? leaderByKey(leaderKey.toUpperCase()) : null
  const leaderTab = leader && ['overview', 'matchups', 'builds', 'strategy'].includes(tab) ? t(`seo.leader.${tab}`) : null

  let title = `${heading} · ${BRAND_NAME} HW2`
  let description = unknown ? t('section.home.subtitle') : t(`section.${current.key}.subtitle`)
  if (pathname === '/') {
    title = `${BRAND_NAME} · Halo Wars 2 (HW2) Stats`
    description = t('seo.description')
  } else if (leaderTab) {
    title = `${leader.name}: ${leaderTab} · Halo Wars 2 (HW2)`
    description = t('seo.leader.description', { name: leader.name, tab: leaderTab })
  }
  useEffect(() => {
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])

  const toggle = () => {
    setCollapsed((value) => {
      try {
        localStorage.setItem(STORAGE_KEY, value ? '0' : '1')
      } catch {
        /* sin almacenamiento: solo dura la sesión */
      }
      return !value
    })
  }

  const titles = (
    <div className="titles">
      <h1>{heading}</h1>
      <p>{description}</p>
    </div>
  )

  return (
    <div className={`shell ${collapsed ? 'shell--collapsed' : ''}`}>
      <ConsentNotice />
      <Sidebar collapsed={collapsed} onToggle={toggle} />

      <div className="main">
        {framed ? (
          // Secciones con pestañas: un marco que lo envuelve todo. Arriba van las pestañas y,
          // a la derecha, el espacio para botones globales (ajustes, perfil...); debajo, el título.
          <main className="content">
            <section className="frame">
              <header className="frame__head">
                <div className="frame__tabs" ref={setTabsSlot} />
                <div className="frame__actions" id="frame-actions" />
              </header>
              {titles}
              <FrameTabsContext.Provider value={tabsSlot}>
                <div className="frame__body">
                  <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
                  {showAd && <AdSlot placement="page-bottom" />}
                </div>
              </FrameTabsContext.Provider>
            </section>
          </main>
        ) : (
          <>
            <header className="topbar">{titles}</header>
            <main className="content">
              <Suspense fallback={<PageLoading />}><Outlet /></Suspense>
              {showAd && <AdSlot placement="page-bottom" />}
            </main>
          </>
        )}
      </div>
    </div>
  )
}
