import { Link } from 'react-router'
import { useI18n } from '../../i18n/I18nContext.jsx'

/** Nombre de un jugador de la partida: con gamertag es un enlace a su perfil; sin él, el líder con su número. */
export default function PlayerName({ player, className = 'row__name' }) {
  const { t } = useI18n()
  if (!player.name) return <span className={className}>{player.alias}</span>
  return (
    <Link
      to={`/players/${encodeURIComponent(player.name)}/overview`}
      className={`${className} md-player-link`}
      title={t('matchDetail.openProfile', { name: player.name })}
    >
      {player.name}
    </Link>
  )
}
