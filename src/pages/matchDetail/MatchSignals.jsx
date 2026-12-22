import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { Card } from '../../components/ui.jsx'
import GameIcon from './GameIcon.jsx'
import { signalDetail } from '../integrityDetail.js'
import { formatClock, nameOf, signalEvent, signalList, signalText } from './matchModel.js'

/**
 * Señales de «Juego limpio» del jugador que mira la partida, con el instante exacto de cada una. Solo se calculan
 * para él: de los demás participantes se ven sus eventos, pero nunca se les marca ni se les acusa de nada.
 * onPick abre en la línea de eventos el momento de la señal.
 */
export default function MatchSignals({ detail, view, onPick }) {
  const { t } = useI18n()
  const signals = detail.signals
  if (!signals || !view.you) return null
  const list = signalList(detail)

  let status
  if (!signals.evaluated) status = { Icon: ShieldQuestion, tone: 'pending', text: t('matchDetail.signals.pending') }
  else if (list.length === 0) status = { Icon: ShieldCheck, tone: 'clean', text: t('matchDetail.signals.clean') }
  else status = { Icon: ShieldAlert, tone: 'flag', text: t('matchDetail.signals.found', { n: list.length }) }

  return (
    <Card eyebrow={t('matchDetail.signals.eyebrow')} title={t('matchDetail.signals.title')} icon={ShieldAlert}>
      <p className={`md-signal__status md-signal__status--${status.tone}`}>
        <status.Icon size={18} strokeWidth={1.6} aria-hidden="true" />
        {status.text}
      </p>
      {list.length > 0 && (
        <ul className="md-signals">
          {list.map((s) => {
            const event = signalEvent(detail, s)
            return (
              <li key={s.key} className="md-signal">
                <span className={`md-signal__sev md-signal__sev--${s.severity >= 3 ? 'high' : 'mid'}`} aria-hidden="true" />
                <span className="md-signal__time">{formatClock(s.t)}</span>
                <div className="md-signal__body">
                  <strong>{t(`integrity.det.${s.detector}`)}</strong>
                  {event && (
                    <span className="md-signal__power">
                      <GameIcon detail={detail} id={event.id} kind="power" size={26} />
                      {nameOf(detail, event.id)}
                    </span>
                  )}
                  <span className="muted">{signalDetail(t, signalText(detail, s))}</span>
                  <span className="faint">{t(s.severity >= 3 ? 'matchDetail.signals.high' : 'matchDetail.signals.mid')}</span>
                </div>
                <button
                  type="button"
                  className="btn md-signal__go"
                  onClick={() => onPick({ around: s.t, signal: s.key, ...(event ? { kinds: [event.kind], players: [event.player] } : {}) })}
                >
                  {t('matchDetail.signals.see')}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <p className="faint md-note">{t('matchDetail.signals.note')}</p>
    </Card>
  )
}
