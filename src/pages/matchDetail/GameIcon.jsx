import { useState } from 'react'
import { Box, FlaskConical, Zap } from 'lucide-react'
import { imageOf } from './matchModel.js'

const FALLBACK = { power: Zap, tech: FlaskConical, object: Box }

/**
 * Imagen oficial (CDN) de un poder, mejora, unidad o edificio. Si la Metadata aún no la tiene o no carga,
 * muestra un ícono del tipo en su lugar, para que las filas no cambien de alto.
 */
export default function GameIcon({ detail, id, kind = 'object', size = 24, title }) {
  const url = imageOf(detail, id)
  const [broken, setBroken] = useState(null)
  const Fallback = FALLBACK[kind] ?? Box
  const showImage = url && broken !== url
  return (
    <span className={`md-icon md-icon--${kind}`} style={{ width: size, height: size }} title={title} aria-hidden="true">
      {showImage ? (
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(url)} />
      ) : (
        <Fallback size={Math.round(size * 0.58)} strokeWidth={1.5} />
      )}
    </span>
  )
}
