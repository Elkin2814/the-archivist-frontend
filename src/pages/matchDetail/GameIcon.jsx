import { useState } from 'react'
import { Box, FlaskConical } from 'lucide-react'
import PowerGlyph from '../../components/PowerGlyph.jsx'
import { imageOf } from './matchModel.js'

/**
 * Imagen oficial (CDN) de una mejora, unidad o edificio. Si la Metadata no la tiene o no carga, muestra un ícono en su
 * lugar, para que las filas no cambien de alto. Los poderes no tienen imagen oficial: llevan el ícono de lo que hacen.
 */
export default function GameIcon({ detail, id, kind = 'object', size = 24, title }) {
  const url = imageOf(detail, id)
  const [broken, setBroken] = useState(null)
  const Fallback = kind === 'tech' ? FlaskConical : Box
  const showImage = url && broken !== url
  return (
    <span className={`md-icon md-icon--${kind}`} style={{ width: size, height: size }} title={title} aria-hidden="true">
      {showImage ? (
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(url)} />
      ) : kind === 'power' ? (
        <PowerGlyph powerKey={id} size={Math.round(size * 0.58)} />
      ) : (
        <Fallback size={Math.round(size * 0.58)} strokeWidth={1.5} />
      )}
    </span>
  )
}
