import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { Zap } from 'lucide-react'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { MetaFilters } from '../../components/meta.jsx'
import { metaFilters } from '../../components/metaFormat.js'
import { Card, Empty } from '../../components/ui.jsx'
import { PowersHeader, PowersTable } from '../stats/StatsPages.jsx'

/** Poderes del líder: frecuencia de uso, lanzamientos por partida y win rate cuando se lanzan. */
export default function LeaderBuilds() {
  const { t } = useI18n()
  const { leader } = useOutletContext()
  const [teamSize, setTeamSize] = useState(null)
  const [band, setBand] = useState('all')
  if (leader.apiId == null) return <Empty center title={t('common.noData')}>{t('leaders.idPending')}</Empty>
  return (
    <>
      <MetaFilters teamSize={teamSize} onTeamSize={setTeamSize} band={band} onBand={setBand} />
      <Card eyebrow={leader.alias} title={t('stats.powers.title')} icon={Zap}>
        <PowersHeader />
        <PowersTable leaderId={leader.apiId} filters={metaFilters(teamSize, band)} />
        <p className="note">{t('stats.powers.note')}</p>
      </Card>
    </>
  )
}
