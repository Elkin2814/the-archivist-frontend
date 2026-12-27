import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  BadgeCheck, CreditCard, Eye, EyeOff, KeyRound, LogOut, Mail, MonitorSmartphone, Search, ShieldCheck, Sparkles,
  Trash2, UserRound,
} from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { PAYMENTS_ENABLED } from '../../config/features.js'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { Card, Empty, Skeleton } from '../../components/ui.jsx'
import { longDate, timeAgo } from '../../components/metaFormat.js'
import { GAMERTAG_RE } from '../players/recent.js'
import './account.css'

const MIN_PASSWORD = 10

/** Mensaje para un error de la API de cuentas: por su código estable, o el texto del backend. */
function useErrorText() {
  const { t } = useI18n()
  return (error) => {
    if (!error) return null
    const code = error.body?.code
    if (code && t(`account.err.${code}`) !== `account.err.${code}`) return t(`account.err.${code}`)
    if (error.kind === 'network') return t('error.network.body')
    return error.body?.detail ?? t('error.unknown.body')
  }
}

/** Envía un formulario: estado de carga, error y éxito. */
function useSubmit() {
  const [state, setState] = useState({ busy: false, error: null, done: false })
  const run = async (fn) => {
    setState({ busy: true, error: null, done: false })
    try {
      const result = await fn()
      setState({ busy: false, error: null, done: true })
      return result
    } catch (error) {
      setState({ busy: false, error, done: false })
      return undefined
    }
  }
  return [state, run, setState]
}

function FormError({ error }) {
  const text = useErrorText()(error)
  if (!text) return null
  return <p className="acc-msg acc-msg--error" role="alert">{text}</p>
}

function PasswordField({ id, label, value, onChange, autoComplete, hint, minLength = MIN_PASSWORD }) {
  const { t } = useI18n()
  const [show, setShow] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="acc-password">
        <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete} required minLength={minLength} maxLength={128} aria-describedby={hint ? `${id}-hint` : undefined} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={t(show ? 'account.hidePassword' : 'account.showPassword')}>
          {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
      {hint && <span id={`${id}-hint`} className="acc-hint">{hint}</span>}
    </div>
  )
}

/** Medidor simple de fortaleza: largo y variedad (orientativo; la regla real la aplica el backend). */
function Strength({ password }) {
  const { t } = useI18n()
  if (!password) return null
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length
  const score = password.length < MIN_PASSWORD ? 0 : password.length >= 16 || (password.length >= 12 && variety >= 3) ? 2 : 1
  return (
    <div className={`acc-strength acc-strength--${score}`} aria-live="polite">
      <span className="acc-strength__bar"><span /></span>
      <span>{t(`account.strength.${score}`)}</span>
    </div>
  )
}

function AuthShell({ icon: Icon, title, subtitle, children, footer }) {
  return (
    <div className="acc-shell">
      <section className="card acc-auth">
        <header className="acc-auth__head">
          <span className="acc-auth__icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </header>
        {children}
      </section>
      {footer && <div className="acc-auth__foot">{footer}</div>}
    </div>
  )
}

/** Quita el token de la URL en cuanto se lee (no queda en el historial ni viaja en el Referer). */
function useUrlToken(name = 'token') {
  const [params] = useSearchParams()
  const [token] = useState(() => params.get(name))
  useEffect(() => {
    if (token) window.history.replaceState(null, '', window.location.pathname)
  }, [token])
  return token
}

const safeNext = (next) => (next && next.startsWith('/') && !next.startsWith('//') ? next : '/account')

// ------------------------------------------------------------------ Entrar

export function LoginPage() {
  const { t } = useI18n()
  const { login, account } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [state, run] = useSubmit()

  if (account) return <Navigate to={next} replace />

  const submit = async (e) => {
    e.preventDefault()
    const ok = await run(() => login(email, password))
    if (ok) navigate(next, { replace: true })
  }
  const notVerified = state.error?.body?.code === 'EMAIL_NOT_VERIFIED'

  return (
    <AuthShell icon={UserRound} title={t('account.login.title')} subtitle={t('account.login.subtitle')}
      footer={<span>{t('account.login.noAccount')} <Link to="/account/register">{t('account.login.create')}</Link></span>}>
      <form className="acc-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="login-email">{t('account.email')}</label>
          <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={254} />
        </div>
        <PasswordField id="login-password" label={t('account.password')} value={password} onChange={setPassword} autoComplete="current-password" minLength={1} />
        {notVerified ? <p className="acc-msg acc-msg--info" role="status">{t('account.err.EMAIL_NOT_VERIFIED')}</p> : <FormError error={state.error} />}
        <button type="submit" className="btn btn--primary" disabled={state.busy}>{state.busy ? t('account.wait') : t('account.login.submit')}</button>
        <Link to="/account/forgot" className="acc-link">{t('account.login.forgot')}</Link>
      </form>
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Crear cuenta

export function RegisterPage() {
  const { t, lang } = useI18n()
  const { account } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accepted, setAccepted] = useState(false)
  const [state, run] = useSubmit()

  if (account) return <Navigate to="/account" replace />

  if (state.done) {
    return (
      <AuthShell icon={Mail} title={t('account.register.checkTitle')} subtitle={t('account.register.checkBody', { email })}
        footer={<Link to="/account/login">{t('account.register.toLogin')}</Link>}>
        <p className="acc-hint">{t('account.register.checkHint')}</p>
      </AuthShell>
    )
  }

  return (
    <AuthShell icon={Sparkles} title={t('account.register.title')} subtitle={t('account.register.subtitle')}
      footer={<span>{t('account.register.haveAccount')} <Link to="/account/login">{t('account.login.submit')}</Link></span>}>
      <ul className="acc-perks">
        <li><BadgeCheck size={15} aria-hidden="true" />{t('account.perk.profile')}</li>
        <li><Search size={15} aria-hidden="true" />{t('account.perk.searches')}</li>
        <li><ShieldCheck size={15} aria-hidden="true" />{t('account.perk.ads')}</li>
      </ul>
      <form className="acc-form" onSubmit={(e) => { e.preventDefault(); run(() => api.register({ email, password, locale: lang })) }}>
        <div className="field">
          <label htmlFor="reg-email">{t('account.email')}</label>
          <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={254} />
          <span className="acc-hint">{t('account.register.emailHint')}</span>
        </div>
        <PasswordField id="reg-password" label={t('account.password')} value={password} onChange={setPassword} autoComplete="new-password"
          hint={t('account.passwordHint', { n: MIN_PASSWORD })} />
        <Strength password={password} />
        <label className="acc-check">
          <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} required />
          <span>{t('account.register.terms')}</span>
        </label>
        <FormError error={state.error} />
        <button type="submit" className="btn btn--primary" disabled={state.busy || !accepted}>{state.busy ? t('account.wait') : t('account.register.submit')}</button>
      </form>
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Verificar correo

export function VerifyPage() {
  const { t } = useI18n()
  const { setAccount } = useAuth()
  const navigate = useNavigate()
  const token = useUrlToken()
  const [state, setState] = useState({ status: token ? 'working' : 'error', error: null })
  // El enlace sirve una sola vez: la petición se guarda para que un segundo montaje (StrictMode) no lo gaste de nuevo.
  const request = useRef(null)

  useEffect(() => {
    if (!token) return undefined
    let alive = true
    if (!request.current) request.current = api.verifyEmail(token)
    request.current
      .then((account) => {
        if (!alive) return
        setAccount(account)
        setState({ status: 'done', error: null })
        setTimeout(() => navigate('/account', { replace: true }), 1500)
      })
      .catch((error) => alive && setState({ status: 'error', error }))
    return () => {
      alive = false
    }
  }, [token, setAccount, navigate])

  return (
    <AuthShell icon={state.status === 'done' ? BadgeCheck : Mail} title={t(`account.verify.${state.status}`)}
      footer={state.status === 'error' ? <Link to="/account/login">{t('account.verify.retry')}</Link> : null}>
      {state.status === 'working' && <Skeleton width="70%" />}
      {state.status === 'done' && <p className="acc-msg acc-msg--ok">{t('account.verify.doneBody')}</p>}
      {state.status === 'error' && (state.error ? <FormError error={state.error} /> : <p className="acc-msg acc-msg--error">{t('account.err.INVALID_TOKEN')}</p>)}
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Olvidé mi contraseña

export function ForgotPage() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [state, run] = useSubmit()
  return (
    <AuthShell icon={KeyRound} title={t('account.forgot.title')} subtitle={t('account.forgot.subtitle')}
      footer={<Link to="/account/login">{t('account.forgot.back')}</Link>}>
      {state.done ? (
        <p className="acc-msg acc-msg--ok" role="status">{t('account.forgot.sent', { email })}</p>
      ) : (
        <form className="acc-form" onSubmit={(e) => { e.preventDefault(); run(() => api.forgotPassword(email)) }}>
          <div className="field">
            <label htmlFor="forgot-email">{t('account.email')}</label>
            <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required maxLength={254} />
          </div>
          <FormError error={state.error} />
          <button type="submit" className="btn btn--primary" disabled={state.busy}>{state.busy ? t('account.wait') : t('account.forgot.submit')}</button>
        </form>
      )}
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Nueva contraseña

export function ResetPage() {
  const { t } = useI18n()
  const token = useUrlToken()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, run] = useSubmit()
  const mismatch = confirm && password !== confirm
  return (
    <AuthShell icon={KeyRound} title={t('account.reset.title')}
      footer={<Link to="/account/login">{t('account.forgot.back')}</Link>}>
      {!token ? <p className="acc-msg acc-msg--error">{t('account.err.INVALID_TOKEN')}</p> : state.done ? (
        <>
          <p className="acc-msg acc-msg--ok" role="status">{t('account.reset.done')}</p>
          <Link to="/account/login" className="btn btn--primary">{t('account.login.submit')}</Link>
        </>
      ) : (
        <form className="acc-form" onSubmit={(e) => { e.preventDefault(); if (!mismatch) run(() => api.resetPassword(token, password)) }}>
          <PasswordField id="reset-password" label={t('account.newPassword')} value={password} onChange={setPassword}
            autoComplete="new-password" hint={t('account.passwordHint', { n: MIN_PASSWORD })} />
          <Strength password={password} />
          <PasswordField id="reset-confirm" label={t('account.confirmPassword')} value={confirm} onChange={setConfirm} autoComplete="new-password" />
          {mismatch && <p className="acc-msg acc-msg--error">{t('account.mismatch')}</p>}
          <FormError error={state.error} />
          <button type="submit" className="btn btn--primary" disabled={state.busy || mismatch}>{state.busy ? t('account.wait') : t('account.reset.submit')}</button>
        </form>
      )}
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Planes sin anuncios

function money(cents, currency, lang) {
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO', { style: 'currency', currency, minimumFractionDigits: 2 }).format(cents / 100)
}

export function PremiumPage() {
  const { t, lang } = useI18n()
  const { account, premium, refresh } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const plans = useApi((opts) => api.billingPlans(opts), [])
  const [autoRenew, setAutoRenew] = useState(true)
  const [state, run] = useSubmit()
  const paid = params.get('paid') === '1'

  useEffect(() => {
    if (paid) refresh()
  }, [paid, refresh])

  const buy = async (plan) => {
    if (!account) return navigate(`/account/login?next=${encodeURIComponent(location.pathname)}`)
    const checkout = await run(() => api.checkout(plan, autoRenew))
    if (checkout?.redirectUrl) {
      const url = new URL(checkout.redirectUrl, window.location.origin)
      if (url.origin === window.location.origin) navigate(url.pathname + url.search)
      else window.location.assign(url.toString())
    }
  }

  const data = plans.data
  const base = data?.plans.find((p) => p.code === 'MONTHLY')
  return (
    <div className="acc-premium">
      <section className="hero acc-premium__hero">
        <span className="eyebrow">{t('account.premium.eyebrow')}</span>
        <h2>{t('account.premium.title')}</h2>
        <p>{t('account.premium.body')}</p>
        {premium && (
          <p className="acc-msg acc-msg--ok" role="status">
            {t('account.premium.active', { date: longDate(account.premium.until, lang) })}
          </p>
        )}
        {paid && !premium && <p className="acc-msg acc-msg--info">{t('account.premium.processing')}</p>}
      </section>

      {plans.error ? <FormError error={plans.error} /> : !data ? <Card><Skeleton /><Skeleton width="70%" /></Card> : (
        <>
          {!data.paymentsEnabled && <p className="acc-msg acc-msg--info">{t('account.err.PAYMENTS_DISABLED')}</p>}
          {data.provider === 'sandbox' && <p className="acc-msg acc-msg--warn">{t('account.premium.sandbox')}</p>}
          <div className="acc-plans">
            {data.plans.map((p) => {
              const saving = base && p.code !== 'MONTHLY' ? Math.round((1 - p.monthlyCents / base.monthlyCents) * 100) : 0
              const best = p.code === 'ANNUAL'
              return (
                <section key={p.code} className={`card acc-plan ${best ? 'acc-plan--best' : ''}`}>
                  {best && <span className="acc-plan__tag">{t('account.premium.best')}</span>}
                  <span className="eyebrow">{t(`account.plan.${p.code}`, { days: p.days })}</span>
                  <span className="acc-plan__price">{money(p.priceCents, p.currency, lang)}</span>
                  <span className="muted">{t('account.premium.perMonth', { price: money(p.monthlyCents, p.currency, lang) })}</span>
                  {saving > 0 && <span className="chip chip--best">{t('account.premium.save', { n: saving })}</span>}
                  <button type="button" className={`btn ${best ? 'btn--primary' : ''}`} disabled={!data.paymentsEnabled || state.busy}
                    onClick={() => buy(p.code)}>
                    {account ? t('account.premium.choose') : t('account.premium.loginToBuy')}
                  </button>
                </section>
              )
            })}
          </div>
          <label className="acc-check">
            <input type="checkbox" checked={autoRenew} onChange={(e) => setAutoRenew(e.target.checked)} />
            <span>{t('account.premium.autoRenew')}</span>
          </label>
          <FormError error={state.error} />
          <ul className="acc-fine">
            <li>{t('account.premium.fine1')}</li>
            <li>{t('account.premium.fine2')}</li>
            <li>{t('account.premium.fine3')}</li>
          </ul>
        </>
      )}
    </div>
  )
}

/** Pasarela de prueba: confirma el pago sin cobrar nada (solo existe si el backend usa provider=sandbox). */
export function SandboxCheckoutPage() {
  const { t } = useI18n()
  const { refresh } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const reference = params.get('ref')
  const [state, run] = useSubmit()
  const confirm = async () => {
    const ok = await run(() => api.sandboxComplete(reference))
    if (ok) {
      await refresh()
      navigate('/account/premium?paid=1', { replace: true })
    }
  }
  return (
    <AuthShell icon={CreditCard} title={t('account.sandbox.title')} subtitle={t('account.sandbox.body')}
      footer={<Link to="/account/premium">{t('account.sandbox.cancel')}</Link>}>
      <p className="acc-msg acc-msg--warn">{t('account.premium.sandbox')}</p>
      <FormError error={state.error} />
      <button type="button" className="btn btn--primary" onClick={confirm} disabled={!reference || state.busy}>{t('account.sandbox.confirm')}</button>
    </AuthShell>
  )
}

// ------------------------------------------------------------------ Mi cuenta

function ProfileCard({ account, setAccount }) {
  const { t } = useI18n()
  const [name, setName] = useState(account.displayName ?? '')
  const [gamertag, setGamertag] = useState(account.gamertag ?? '')
  const [state, run] = useSubmit()
  const invalid = gamertag.trim() !== '' && !GAMERTAG_RE.test(gamertag.trim())
  return (
    <Card eyebrow={t('account.profile.eyebrow')} title={t('account.profile.title')} icon={UserRound}>
      <form className="acc-form" onSubmit={async (e) => {
        e.preventDefault()
        if (invalid) return
        const next = await run(() => api.updateAccount({ displayName: name, gamertag }))
        if (next) setAccount(next)
      }}>
        <div className="field">
          <label htmlFor="acc-name">{t('account.profile.name')}</label>
          <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" />
        </div>
        <div className="field">
          <label htmlFor="acc-gt">{t('account.profile.gamertag')}</label>
          <input id="acc-gt" value={gamertag} onChange={(e) => setGamertag(e.target.value)} maxLength={16} aria-invalid={invalid} />
          <span className="acc-hint">{invalid ? t('players.search.invalid') : t('account.profile.gamertagHint')}</span>
        </div>
        <FormError error={state.error} />
        {state.done && <p className="acc-msg acc-msg--ok" role="status">{t('account.saved')}</p>}
        <div className="acc-row">
          <button type="submit" className="btn btn--primary" disabled={state.busy || invalid}>{t('account.save')}</button>
          {account.gamertag && <Link to={`/players/${encodeURIComponent(account.gamertag)}/overview`} className="more">{t('account.profile.view')}</Link>}
        </div>
      </form>
    </Card>
  )
}

function PasswordCard() {
  const { t } = useI18n()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [state, run, setState] = useSubmit()
  return (
    <Card eyebrow={t('account.security.eyebrow')} title={t('account.security.password')} icon={KeyRound}>
      <form className="acc-form" onSubmit={async (e) => {
        e.preventDefault()
        const ok = await run(() => api.changePassword(current, next))
        if (ok !== undefined) {
          setCurrent('')
          setNext('')
          setState({ busy: false, error: null, done: true })
        }
      }}>
        <PasswordField id="pw-current" label={t('account.currentPassword')} value={current} onChange={setCurrent} autoComplete="current-password" minLength={1} />
        <PasswordField id="pw-new" label={t('account.newPassword')} value={next} onChange={setNext} autoComplete="new-password" hint={t('account.passwordHint', { n: MIN_PASSWORD })} />
        <Strength password={next} />
        <FormError error={state.error} />
        {state.done && <p className="acc-msg acc-msg--ok" role="status">{t('account.security.changed')}</p>}
        <button type="submit" className="btn" disabled={state.busy}>{t('account.security.change')}</button>
      </form>
    </Card>
  )
}

function SessionsCard() {
  const { t, lang } = useI18n()
  const [version, setVersion] = useState(0)
  const list = useApi((opts) => api.sessions(opts), [version])
  const [state, run] = useSubmit()
  const others = (list.data ?? []).filter((s) => !s.current).length
  return (
    <Card eyebrow={t('account.security.eyebrow')} title={t('account.sessions.title')} icon={MonitorSmartphone}>
      {!list.data ? <Skeleton width="80%" /> : (
        <ul className="acc-sessions">
          {list.data.map((s) => (
            <li key={s.id}>
              <span className="row__name">{s.device ?? t('account.sessions.unknown')}</span>
              <span className="faint">{s.current ? t('account.sessions.current') : t('account.sessions.lastUsed', { ago: timeAgo(s.lastUsedAt, lang) })}</span>
            </li>
          ))}
        </ul>
      )}
      <FormError error={state.error} />
      <button type="button" className="btn" disabled={others === 0 || state.busy}
        onClick={async () => { await run(() => api.revokeOtherSessions()); setVersion((v) => v + 1) }}>
        <LogOut size={15} aria-hidden="true" />{t('account.sessions.revoke')}
      </button>
    </Card>
  )
}

function SearchesCard() {
  const { t, lang } = useI18n()
  const [version, setVersion] = useState(0)
  const list = useApi((opts) => api.accountSearches(opts), [version])
  return (
    <Card eyebrow={t('account.searches.eyebrow')} title={t('account.searches.title')} icon={Search}>
      {!list.data ? <Skeleton width="70%" /> : list.data.length === 0 ? <Empty>{t('players.search.noSaved')}</Empty> : (
        <ul className="acc-sessions">
          {list.data.map((s) => (
            <li key={s.gamertag}>
              <Link to={`/players/${encodeURIComponent(s.gamertag)}/overview`} className="mx-player">{s.gamertag}</Link>
              <span className="faint">{timeAgo(s.searchedAt, lang)}</span>
            </li>
          ))}
        </ul>
      )}
      {list.data?.length > 0 && (
        <button type="button" className="btn" onClick={async () => { await api.clearSearches(); setVersion((v) => v + 1) }}>{t('account.searches.clear')}</button>
      )}
    </Card>
  )
}

function DangerCard() {
  const { t } = useI18n()
  const { setAccount } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [state, run] = useSubmit()
  return (
    <Card className="acc-danger" eyebrow={t('account.danger.eyebrow')} title={t('account.danger.title')} icon={Trash2}>
      <p className="muted" style={{ margin: 0 }}>{t('account.danger.body')}</p>
      {!open ? (
        <button type="button" className="btn acc-btn-danger" onClick={() => setOpen(true)}>{t('account.danger.start')}</button>
      ) : (
        <form className="acc-form" onSubmit={async (e) => {
          e.preventDefault()
          const ok = await run(() => api.deleteAccount(password))
          if (ok !== undefined) {
            // Primero se sale de /account (si no, la página redirige a "iniciar sesión" al quedar sin cuenta).
            navigate('/', { replace: true })
            setAccount(null)
          }
        }}>
          <PasswordField id="del-password" label={t('account.danger.confirm')} value={password} onChange={setPassword} autoComplete="current-password" minLength={1} />
          <FormError error={state.error} />
          <div className="acc-row">
            <button type="submit" className="btn acc-btn-danger" disabled={state.busy}>{t('account.danger.submit')}</button>
            <button type="button" className="btn" onClick={() => setOpen(false)}>{t('account.cancel')}</button>
          </div>
        </form>
      )}
    </Card>
  )
}

export function AccountPage() {
  const { t, lang } = useI18n()
  const { account, ready, premium, setAccount, logout } = useAuth()
  const navigate = useNavigate()
  const [resent, setResent] = useState(false)

  if (!ready) return <Card><Skeleton /><Skeleton width="60%" /></Card>
  if (!account) return <Navigate to="/account/login?next=/account" replace />

  return (
    <div className="acc-page">
      <section className="card card--flat acc-header">
        <span className="avatar acc-header__avatar" aria-hidden="true">{(account.displayName ?? account.email).slice(0, 2).toUpperCase()}</span>
        <div className="acc-header__who">
          <span className="eyebrow">{t('account.eyebrow')}</span>
          <h2>{account.displayName ?? account.email}</h2>
          <span className="faint">{account.email} · {t('account.since', { date: longDate(account.createdAt, lang) })}</span>
        </div>
        {PAYMENTS_ENABLED && (
          <span className={`chip ${premium ? 'chip--best' : ''}`}>
            {premium ? t('account.badge.premium', { date: longDate(account.premium.until, lang) }) : t('account.badge.free')}
          </span>
        )}
        <button type="button" className="btn" onClick={() => { navigate('/', { replace: true }); logout() }}>
          <LogOut size={15} aria-hidden="true" />{t('account.logout')}
        </button>
      </section>

      {!account.emailVerified && (
        <p className="acc-msg acc-msg--info">
          {t('account.unverified')}{' '}
          <button type="button" className="acc-inline" disabled={resent} onClick={async () => { await api.resendVerification().catch(() => {}); setResent(true) }}>
            {resent ? t('account.resent') : t('account.resend')}
          </button>
        </p>
      )}

      <div className="grid grid--2">
        <ProfileCard account={account} setAccount={setAccount} />
        {PAYMENTS_ENABLED ? (
          <Card eyebrow={t('account.premium.eyebrow')} title={t('account.premium.cardTitle')} icon={Sparkles}>
            {premium ? (
              <>
                <p className="muted" style={{ margin: 0 }}>{t('account.premium.active', { date: longDate(account.premium.until, lang) })}</p>
                <p className="faint" style={{ margin: 0 }}>{account.premium.autoRenew ? t('account.premium.renews') : t('account.premium.noRenew')}</p>
                {account.premium.autoRenew && (
                  <button type="button" className="btn" onClick={async () => {
                    await api.cancelRenewal()
                    setAccount({ ...account, premium: { ...account.premium, autoRenew: false } })
                  }}>{t('account.premium.cancel')}</button>
                )}
              </>
            ) : (
              <>
                <p className="muted" style={{ margin: 0 }}>{t('account.premium.pitch')}</p>
                <Link to="/account/premium" className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>{t('account.premium.see')}</Link>
              </>
            )}
          </Card>
        ) : (
          <PasswordCard />
        )}
      </div>
      <div className={`grid ${PAYMENTS_ENABLED ? 'grid--3' : 'grid--2'}`}>
        {PAYMENTS_ENABLED && <PasswordCard />}
        <SessionsCard />
        <SearchesCard />
      </div>
      <DangerCard />
    </div>
  )
}
