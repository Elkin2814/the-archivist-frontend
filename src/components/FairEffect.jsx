import { Link } from 'react-router'
import { Scale } from 'lucide-react'
import { api } from '../api/client.js'
import { useApi } from '../api/useApi.js'
import { useI18n } from '../i18n/I18nContext.jsx'
import { EffectBar } from '../pages/guides/parts.jsx'
import { Card } from './ui.jsx'
import '../pages/guides/guides.css'

/** Cuánto aporta un líder a igualdad de nivel en 1v1, 2v2 y 3v3. Sin modelo entrenado no se dibuja. */
export default function FairEffect({ leader }) {
  const { t } = useI18n()
  const report = useApi((opts) => Promise.all([1, 2, 3].map((size) => api.aiLeaders(3, size, opts))), [])
  const rows = (report.data ?? [])
    .map((list, i) => ({ size: i + 1, note: (list ?? []).find((l) => l.leaderId === leader.apiId) }))
    .filter((r) => r.note)
  if (rows.length === 0) return null
  return (
    <Card eyebrow={t('fair.eyebrow')} title={t('fair.title')} icon={Scale}>
      <p className="muted ai-lead">{t('fair.body')}</p>
      <div className="grid grid--3">
        {rows.map(({ size, note }) => (
          <div key={size} className="ai-fair">
            <span className="row__name">{size}v{size}</span>
            <EffectBar effect={note.effect} margin={note.margin} games={note.games} span={10} />
          </div>
        ))}
      </div>
      <div className="ai-actions">
        <Link className="btn btn--sm" to={`/guides/plan?us=${leader.apiId}.0.0`}>{t('fair.plan', { leader: leader.alias })}</Link>
        <Link className="more" to="/guides/meta">{t('fair.link')}</Link>
      </div>
    </Card>
  )
}
