import { useReferenceData } from '../../api/ReferenceDataContext.jsx'

/** Líder por su número en la API, con uno mínimo si el catálogo todavía no llega. */
export function useLeader() {
  const { leaderByApiId } = useReferenceData()
  return (id) => leaderByApiId(id) ?? { key: String(id), alias: `#${id}`, faction: 'UNKNOWN', apiId: id }
}
