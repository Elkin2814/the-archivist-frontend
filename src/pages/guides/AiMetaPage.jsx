import { useSearchParams } from 'react-router'
import { Flag, Handshake, Map as MapIcon, Scale, Swords } from 'lucide-react'
import { api } from '../../api/client.js'
import { useApi } from '../../api/useApi.js'
import { useReferenceData } from '../../api/ReferenceDataContext.jsx'
import { useI18n } from '../../i18n/I18nContext.jsx'
import { ChipGroup } from '../../components/meta.jsx'
import { LeaderCell } from '../../components/stats.jsx'
import { pct, shortMapId } from '../../components/statsFormat.js'
import { ApiErrorAlert, Card, SkeletonRows } from '../../components/ui.jsx'
import { EffectBar, LeaderLine, NoModel } from './parts.jsx'
import { useLeader } from './useLeader.js'
import { signed, toneOfEffect } from './guideFormat.js'

/** Meta a igualdad de nivel: cuánto aporta cada líder, pareja, enfrentamiento, mapa y apertura. */
export default function AiMetaPage() {
  const { t, tn, lang } = useI18n()
  const { mapName } = useReferenceData()
  const leaderOf = useLeader()
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === '6' ? 6 : 3
  const size = [1, 2, 3].includes(Number(params.get('size'))) ? Number(params.get('size')) : 3
  const set = (next) => setParams({ mode, size, ...next }, { replace: true, preventScrollReset: true })
  const report = useApi((opts) => api.aiMeta(mode, size, opts), [mode, size])
  const meta = report.data ?? (report.loading ? report.previous : null)
  const nf = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-CO')

  const filters = (
    <div className="mx-filters">
      <ChipGroup label={t('plan.mode')} value={mode} onChange={(m) => set({ mode: m })}
        options={[3, 6].map((m) => ({ value: m, label: t(`plan.mode.${m}`) }))} />
      <span className="mx-filters__sep" aria-hidden="true" />
      <ChipGroup label={t('common.teamSize')} value={size} onChange={(n) => set({ size: n })}
        options={[1, 2, 3].map((n) => ({ value: n, label: `${n}v${n}` }))} />
    </div>
  )
  if (report.error) return <>{filters}<ApiErrorAlert error={report.error} /></>
  if (!meta) return <>{filters}<Card>{report.loading ? <SkeletonRows rows={6} avatar /> : <NoModel />}</Card></>

  return (
    <>
      {filters}
      <Card eyebrow={t('aimeta.eyebrow')} title={t('aimeta.title')} icon={Scale} style={{ opacity: report.loading ? 0.6 : 1, transition: 'opacity .15s' }}>
        <p className="muted ai-lead">{t('aimeta.body')}</p>
        <div className="table-wrap">
          <table className="table ai-tier">
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>{t('stats.col.leader')}</th>
                <th style={{ width: '34%' }}>{t('aimeta.col.effect')}</th>
                <th className="mx-hide-sm">{t('aimeta.col.margin')}</th>
                <th>{t('aimeta.col.raw')}</th>
                <th className="mx-hide-sm">{t('common.games')}</th>
                <th className="mx-hide-sm">{t('matchups.col.verdict')}</th>
              </tr>
            </thead>
            <tbody>
              {meta.leaders.map((l, i) => {
                const tone = toneOfEffect(l.effect, l.margin)
                return (
                  <tr key={l.leaderId}>
                    <td className="faint">{i + 1}</td>
                    <td><LeaderCell leader={leaderOf(l.leaderId)} /></td>
                    <td><EffectBar effect={l.effect} margin={l.margin} games={l.games} span={10} /></td>
                    <td className="faint mx-hide-sm">± {l.margin.toFixed(1)}</td>
                    <td className="muted">{pct(l.rawWinRate)}</td>
                    <td className="faint mx-hide-sm">{nf.format(l.games)}</td>
                    <td className="mx-hide-sm"><span className={`verdict verdict--${tone}`}>{t(`aimeta.tier.${tone === 'win' ? 'strong' : tone === 'loss' ? 'weak' : 'even'}`)}</span></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="note">{t('plan.chance.note', { games: tn('ai.games', nf.format(meta.games)) })}</p>
      </Card>

      {meta.styles.length > 0 && (
        <div className="grid grid--2" style={{ alignItems: 'start' }}>
          <Card eyebrow={`${size}v${size}`} title={t('aimeta.styles')} icon={Flag}>
            <p className="muted ai-lead">{t('aimeta.styles.body')}</p>
            <div className="ai-styles">
              {meta.styles.map((s) => (
                <div key={s.key} className="ai-style">
                  <div className="ai-style__head">
                    <span className="row__name">{t(`style.${s.key}`)}</span>
                    <EffectBar effect={s.effect} span={10} clear={Math.abs(s.effect) >= 2} />
                  </div>
                  <p>{t(`style.${s.key}.body`)}</p>
                  <span className="faint">{t('aimeta.styles.share', { n: pct(s.share) })}</span>
                </div>
              ))}
            </div>
          </Card>
          {meta.duels.length > 0 ? <Duels duels={meta.duels} /> : <Rivals items={meta.rivals} />}
        </div>
      )}

      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        {meta.duels.length > 0 || meta.styles.length === 0 ? <Rivals items={meta.rivals} /> : null}
        {size > 1 && (
          <Card eyebrow={`${size}v${size}`} title={t('aimeta.duos')} icon={Handshake}>
            {meta.duos.length === 0 ? <p className="muted ai-lead">{t('aimeta.duos.none')}</p> : (
              <div className="rows">
                {meta.duos.map((p) => (
                  <LeaderLine key={`${p.a}-${p.b}`} id={p.a} note={`+ ${leaderOf(p.b).alias}`}>
                    <EffectBar effect={p.effect} margin={0} games={p.games} span={10} />
                  </LeaderLine>
                ))}
              </div>
            )}
          </Card>
        )}
        <Card eyebrow={`${size}v${size}`} title={t('aimeta.maps')} icon={MapIcon}>
          {meta.maps.length === 0 ? <p className="muted ai-lead">{t('aimeta.maps.none')}</p> : (
            <div className="rows">
              {meta.maps.slice(0, 10).map((m) => (
                <LeaderLine key={`${m.leaderId}-${m.mapId}`} id={m.leaderId} note={mapName(m.mapId) ?? shortMapId(m.mapId)}>
                  <EffectBar effect={m.effect} margin={0} games={m.games} span={10} />
                </LeaderLine>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}

function Rivals({ items }) {
  const { t } = useI18n()
  const leaderOf = useLeader()
  return (
    <Card eyebrow={t('aimeta.eyebrow')} title={t('aimeta.rivals')} icon={Swords}>
      {items.length === 0 ? <p className="muted ai-lead">{t('aimeta.rivals.none')}</p> : (
        <div className="rows">
          {items.slice(0, 10).map((p) => (
            <LeaderLine key={`${p.a}-${p.b}`} id={p.a} note={`${t('aimeta.rivals.row')} ${leaderOf(p.b).alias}`}>
              <EffectBar effect={p.effect} margin={0} games={p.games} span={10} />
            </LeaderLine>
          ))}
        </div>
      )}
    </Card>
  )
}

const STYLE_ORDER = ['PRESSURE', 'BALANCED', 'TECH', 'SLOW']

/** Piedra, papel o tijera de aperturas: fila contra columna. */
function Duels({ duels }) {
  const { t, tn } = useI18n()
  const at = (mine, theirs) => duels.find((d) => d.mine === mine && d.theirs === theirs)
  return (
    <Card eyebrow="1v1" title={t('aimeta.duels')} icon={Swords}>
      <p className="muted ai-lead">{t('aimeta.duels.body')}</p>
      <div className="table-wrap">
        <table className="table ai-duels">
          <thead><tr><th />{STYLE_ORDER.map((k) => <th key={k} scope="col">{t(`style.${k}`)}</th>)}</tr></thead>
          <tbody>
            {STYLE_ORDER.map((mine) => (
              <tr key={mine}>
                <th scope="row">{t(`style.${mine}`)}</th>
                {STYLE_ORDER.map((theirs) => {
                  const d = at(mine, theirs)
                  if (!d) return <td key={theirs} className="faint">—</td>
                  const tone = toneOfEffect(d.effect, d.margin)
                  return <td key={theirs} className={`ai-duels__cell ai-duels__cell--${tone}`} title={`± ${d.margin.toFixed(1)} · ${tn('ai.games', d.games)}`}>{signed(d.effect)}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
