import { useState } from 'react'
import { CircleAlert, Clock, FlaskConical, GraduationCap, Info, Scale } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { Kpi } from '../../components/meta.jsx'
import { longDate, numberFormat, timeAgo } from '../../components/metaFormat.js'
import { ApiErrorAlert, Bar, Card, SkeletonRows } from '../../components/ui.jsx'
import { useElementWidth } from '../matchDetail/useElementWidth.js'
import '../matchDetail/matchDetail.css'
import { NoModel } from './parts.jsx'
import { whole } from './guideFormat.js'

/** Ficha de la IA: con qué aprendió, cómo le fue en el examen y qué no sabe. */
export default function AiModelPage() {
  const { t, lang } = useI18n()
  const report = useApi((opts) => api.aiModel(opts), [])
  if (report.error) return <ApiErrorAlert error={report.error} />
  if (!report.data) return <Card><SkeletonRows rows={5} /></Card>
  const model = report.data
  if (!model.ready) return <Card><NoModel /></Card>
  const nf = numberFormat(lang)
  const exam = model.evaluation

  return (
    <>
      <div className="grid grid--kpi">
        <Kpi label={t('model.matches')} value={nf.format(model.matches)} foot={t('model.title')} accent />
        <Kpi label={t('model.minutes')} value={nf.format(model.playerMinutes)} foot={t('model.limits.4')} />
        <Kpi label={t('model.period')} value={`${model.from.slice(0, 4)}–${model.to.slice(0, 4)}`} foot={`${longDate(`${model.from}T12:00:00Z`, lang)} – ${longDate(`${model.to}T12:00:00Z`, lang)}`} />
        <Kpi label={t('model.trained')} value={timeAgo(model.trainedAt, lang)} foot={t('model.trainedFoot')} />
      </div>

      {exam && (
        <div className="grid grid--2" style={{ alignItems: 'start' }}>
          <Card eyebrow={t('model.exam.eyebrow')} title={t('model.exam.title')} icon={FlaskConical}>
            <p className="muted ai-lead">{t('model.exam.body', { n: nf.format(exam.testMatches), date: longDate(`${exam.testFrom}T12:00:00Z`, lang), p: 70 })}</p>
            <Calibration bins={exam.state.bins} nf={nf} />
            <p className="ai-insight"><GraduationCap size={20} strokeWidth={1.5} aria-hidden="true" />
              <span>{t('model.exam.errorBody', { n: (exam.state.calibrationError * 100).toFixed(1) })}</span>
            </p>
          </Card>
          <div className="grid" style={{ alignContent: 'start' }}>
            <Card eyebrow={t('model.exam.eyebrow')} title={t('model.byMinute')} icon={Clock}>
              <p className="muted ai-lead">{t('model.byMinute.body')}</p>
              <Accuracy rows={Object.entries(exam.byMinute).sort((a, b) => a[0] - b[0]).map(([m, r]) => ({ key: m, label: t('model.byMinute.row', { m }), auc: r.auc }))} />
            </Card>
            <Card eyebrow={t('model.exam.eyebrow')} title={t('model.compare.title')} icon={Scale}>
              <Accuracy rows={[
                { key: 'l', label: t('model.compare.leaders'), auc: exam.leadersOnly?.auc },
                { key: 's', label: t('model.compare.skill'), auc: exam.skillOnly?.auc },
                { key: 'd', label: t('model.compare.draft'), auc: exam.draft?.auc },
              ].filter((r) => r.auc != null)} />
              <p className="note">{t('model.compare.body')}</p>
            </Card>
          </div>
        </div>
      )}

      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        <Card eyebrow={t('model.eyebrow')} title={t('model.how.title')} icon={Info}>
          <ol className="ai-steps">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`model.how.${n}`)}</li>)}</ol>
          <p className="note">{t(model.units ? 'model.units.yes' : 'model.units.no')}</p>
        </Card>
        <Card eyebrow={t('model.eyebrow')} title={t('model.limits.title')} icon={CircleAlert}>
          <ul className="ai-plain">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`model.limits.${n}`)}</li>)}</ul>
        </Card>
      </div>
    </>
  )
}

function Accuracy({ rows }) {
  return (
    <div className="rows">
      {rows.map((r) => (
        <div key={r.key} className="row" style={{ gridTemplateColumns: 'minmax(110px, 1fr) minmax(80px, 1.2fr) 48px' }}>
          <span className="row__name" style={{ fontSize: 15 }}>{r.label}</span>
          {/* 50 % es tirar una moneda: la barra empieza ahí. */}
          <Bar value={(r.auc - 0.5) * 200} />
          <span className="row__value">{whole(r.auc * 100)}</span>
        </div>
      ))}
    </div>
  )
}

const TICKS = [0, 25, 50, 75, 100]

/** Lo que dijo la IA (horizontal) contra lo que pasó (vertical). Si los puntos caen en la diagonal, sus porcentajes son de fiar. */
function Calibration({ bins, nf }) {
  const { t } = useI18n()
  const [wrap, width] = useElementWidth(420)
  const [active, setActive] = useState(null)
  const height = Math.min(320, Math.max(240, width * 0.72))
  const box = { left: 46, right: 14, top: 12, bottom: 44 }
  const x = (v) => box.left + v * (width - box.left - box.right)
  const y = (v) => height - box.bottom - v * (height - box.top - box.bottom)
  const point = (b) => t('model.exam.point', { predicted: whole(b.predicted * 100), actual: whole(b.actual * 100), n: nf.format(b.samples) })
  const shown = active == null ? null : bins[active]
  return (
    <div ref={wrap} className="ai-calibration">
      <svg width={width} height={height} role="group" aria-label={t('model.exam.title')}>
        {TICKS.map((tick) => (
          <g key={tick}>
            <line className="md-chart__grid" x1={x(0)} x2={x(1)} y1={y(tick / 100)} y2={y(tick / 100)} />
            <text className="md-chart__tick" x={x(0) - 8} y={y(tick / 100)} textAnchor="end" dominantBaseline="middle">{tick}%</text>
            <text className="md-chart__tick" x={x(tick / 100)} y={height - box.bottom + 18} textAnchor="middle">{tick}%</text>
          </g>
        ))}
        <text className="md-chart__tick" x={(x(0) + x(1)) / 2} y={height - 6} textAnchor="middle">{t('model.exam.axisX')}</text>
        <text className="md-chart__tick" transform={`translate(10 ${(y(0) + y(1)) / 2}) rotate(-90)`} textAnchor="middle">{t('model.exam.axisY')}</text>
        <line className="ai-calibration__ideal" x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} />
        {bins.map((b, i) => (
          <g key={b.predicted} tabIndex={0} role="img" aria-label={point(b)} className="ai-calibration__point"
            onPointerEnter={() => setActive(i)} onPointerLeave={() => setActive(null)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
            <circle cx={x(b.predicted)} cy={y(b.actual)} r={16} fill="transparent" />
            <circle className="ai-calibration__dot" cx={x(b.predicted)} cy={y(b.actual)} r={active === i ? 7 : 5} />
          </g>
        ))}
      </svg>
      {shown && (
        <div className="md-tip" style={{ left: x(shown.predicted), top: y(shown.actual), transform: `translate(${shown.predicted > 0.5 ? 'calc(-100% - 12px)' : '12px'}, ${shown.actual > 0.5 ? '0' : '-100%'})` }}>
          <span className="md-tip__row"><strong>{whole(shown.actual * 100)}</strong><span>{t('model.exam.axisY')}</span></span>
          <span className="md-tip__row"><strong>{whole(shown.predicted * 100)}</strong><span>{t('model.exam.axisX')}</span></span>
          <span className="faint">{nf.format(shown.samples)}</span>
        </div>
      )}
    </div>
  )
}
