import { Component, lazy, Suspense } from 'react'

/**
 * Piezas que no son esenciales (aviso de cookies y espacios publicitarios). Se cargan aparte y, si el navegador las
 * bloquea (bloqueadores de anuncios o de avisos de cookies filtran por el nombre del archivo) o fallan al cargar,
 * simplemente no aparecen: el resto de la app sigue funcionando en vez de quedar en blanco.
 */
class Optional extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function optional(load) {
  const Part = lazy(load)
  return function OptionalPart(props) {
    return (
      <Optional>
        <Suspense fallback={null}>
          <Part {...props} />
        </Suspense>
      </Optional>
    )
  }
}

export const ConsentNotice = optional(() => import('../consent/ConsentNotice.jsx'))
export const AdSlot = optional(() => import('../slots/PlacementSlot.jsx'))
