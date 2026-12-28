/**
 * Datos del responsable que aparecen en las páginas legales. Se definen al desplegar (variables de Vite):
 *   VITE_OPERATOR_NAME="Nombre y apellido del responsable"
 *   VITE_CONTACT_EMAIL=contacto@tu-dominio.com
 * Si faltan, se muestran marcadores visibles para que no se publique sin completarlos.
 */
const env = import.meta.env
export const OPERATOR = env.VITE_OPERATOR_NAME || '[nombre del responsable]'
export const CONTACT = env.VITE_CONTACT_EMAIL || '[correo de contacto]'
export const LEGAL_UPDATED = '2026-12-27'
export const LEGAL_PENDING = !env.VITE_OPERATOR_NAME || !env.VITE_CONTACT_EMAIL
