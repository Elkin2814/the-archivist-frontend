/**
 * Interruptores de funciones. Se leen al compilar (variables VITE_*).
 *
 * VITE_PAYMENTS_ENABLED=true muestra los planes sin anuncios y todo lo que los rodea: página de planes, tarjeta
 * "Tu plan" en la cuenta, enlace "Quitar anuncios" y las menciones de pagos en privacidad y términos.
 * Apagado por defecto: sin pasarela de pago ni anuncios reales no tiene sentido mostrarlo.
 */
export const PAYMENTS_ENABLED = import.meta.env.VITE_PAYMENTS_ENABLED === 'true'

/**
 * VITE_ACCOUNTS_ENABLED=true muestra el registro, el inicio de sesión y la sección Cuenta (y todo lo legal que los
 * menciona). Apagado por defecto: las cuentas solo se necesitan para los pagos, así que se activan junto con ellos.
 */
export const ACCOUNTS_ENABLED = import.meta.env.VITE_ACCOUNTS_ENABLED === 'true' || PAYMENTS_ENABLED
