import { CONTACT, OPERATOR } from './legalConfig.js'
import { ACCOUNTS_ENABLED, PAYMENTS_ENABLED } from '../config/features.js'

/**
 * Textos de las páginas legales. Cada sección: { h: título, p: [párrafos], ul: [viñetas], table: { head, rows } }.
 * Son una base redactada a partir de lo que la plataforma hace hoy; conviene que un abogado la revise antes de publicar.
 */
const es = {
  privacy: {
    title: 'Política de privacidad',
    intro: `The Archivist es una plataforma de estadísticas de Halo Wars 2. Responsable del tratamiento: ${OPERATOR} (${CONTACT}). Esta política explica qué datos se tratan, para qué y qué derechos tienes, conforme a la Ley 1581 de 2012 de Colombia y, cuando aplica, al reglamento europeo de protección de datos.`,
    sections: [
      { h: '1. Datos que se tratan', ul: [
        'Datos públicos de la Halo API (343 Industries / Microsoft): gamertags de jugadores rastreados, rangos, estadísticas y partidas. En los detalles de partida, los demás jugadores se muestran solo por su líder, no por su gamertag.',
        ...(ACCOUNTS_ENABLED ? ['Si creas una cuenta: correo electrónico, contraseña (guardada únicamente como hash con sal; nunca en texto), fecha de creación, sesiones activas (guardadas como hash)' + (PAYMENTS_ENABLED ? ', historial de tus búsquedas de gamertags y, si contratas el plan sin anuncios, el estado de la suscripción y la referencia del pago.' : ' e historial de tus búsquedas de gamertags.')] : []),
        'Datos técnicos mínimos del servidor (dirección IP, navegador, fecha) en registros de operación, para seguridad y para diagnosticar fallos.',
        ...(PAYMENTS_ENABLED ? ['No se guardan datos de tarjetas: los pagos, si se activan, los procesa un proveedor externo.'] : []),
      ] },
      { h: '2. Para qué se usan', ul: [
        'Mostrar estadísticas, perfiles y rankings de Halo Wars 2.',
        ...(ACCOUNTS_ENABLED ? ['Crear y proteger tu cuenta (verificación de correo, recuperación de contraseña, avisos de seguridad).'] : []),
        ...(PAYMENTS_ENABLED ? ['Gestionar el plan sin anuncios.'] : []),
        'Mostrar publicidad, solo si lo aceptas en el aviso de cookies.',
        'Mantener la seguridad del servicio y prevenir abusos.',
      ] },
      { h: '3. Base legal', p: ['Tu consentimiento (cookies de publicidad' + (ACCOUNTS_ENABLED ? ', registro de cuenta' : '') + '), la ejecución del servicio que pides' + (ACCOUNTS_ENABLED ? ' (cuenta' + (PAYMENTS_ENABLED ? ' y plan' : '') + ')' : '') + ' y el interés legítimo en la seguridad del servicio. Los datos de jugadores provienen de una API pública de Microsoft y se usan únicamente para estadísticas.'] },
      { h: '4. Con quién se comparten', ul: [
        'Proveedores de infraestructura (alojamiento, base de datos, Cloudflare) que tratan los datos por encargo nuestro.',
        ...(ACCOUNTS_ENABLED ? ['Proveedor de correo transaccional, para enviar verificaciones y avisos.'] : []),
        'Google (AdSense), solo si aceptas cookies de publicidad: puede usar cookies e identificadores para mostrar y medir anuncios. Más información en la política de cookies.',
        ...(PAYMENTS_ENABLED ? ['Proveedor de pagos, si el plan sin anuncios está activo.'] : []),
        'No vendemos tus datos personales.',
      ] },
      { h: '5. Cuánto tiempo se conservan', ul: [
        'Estadísticas públicas de partidas: de forma permanente, porque son la base histórica del servicio.',
        ...(ACCOUNTS_ENABLED ? ['Cuenta y búsquedas: hasta que elimines tu cuenta (puedes hacerlo desde Cuenta).'] : []),
        'Sesiones: 30 días como máximo desde el último uso.',
        'Registros técnicos: el tiempo mínimo necesario para seguridad.',
      ] },
      { h: '6. Tus derechos', p: [`Puedes conocer, actualizar, rectificar y suprimir tus datos, y revocar tu consentimiento, escribiendo a ${CONTACT}.${ACCOUNTS_ENABLED ? ' La eliminación de la cuenta está disponible dentro de la plataforma.' : ''} Si consideras que tus derechos no fueron atendidos, puedes acudir a la Superintendencia de Industria y Comercio (Colombia) o a tu autoridad de protección de datos.`] },
      { h: '7. Jugadores que aparecen en las estadísticas', p: [`Si eres un jugador de Halo Wars 2 y quieres que revisemos o retiremos tu perfil público de la plataforma, escribe a ${CONTACT} indicando tu gamertag.`] },
      { h: '8. Menores', p: ['El servicio no está dirigido a menores de 14 años y no recopilamos datos de ellos a sabiendas.' + (ACCOUNTS_ENABLED ? ' Si crees que un menor creó una cuenta, escríbenos para eliminarla.' : ' Si crees que un menor nos dio datos, escríbenos para eliminarlos.')] },
      { h: '9. Seguridad', p: [(ACCOUNTS_ENABLED ? 'Contraseñas con PBKDF2-HMAC-SHA256, sesión en cookie HttpOnly y Secure, protección contra CSRF, límite de intentos y comunicación cifrada (HTTPS).' : 'Límite de peticiones por visitante y comunicación cifrada (HTTPS).') + ' Ningún sistema es infalible; si ocurre un incidente que te afecte, te avisaremos.'] },
      { h: '10. Cambios', p: ['Si esta política cambia de forma relevante, actualizaremos la fecha de arriba y, cuando corresponda, te avisaremos.'] },
    ],
  },
  terms: {
    title: 'Términos de uso',
    intro: `Al usar The Archivist aceptas estos términos. El servicio lo ofrece ${OPERATOR} (${CONTACT}).`,
    sections: [
      { h: '1. Qué es el servicio', p: ['The Archivist ofrece estadísticas, rankings, perfiles y análisis de Halo Wars 2 a partir de datos públicos de la Halo API. Es un proyecto independiente: no está afiliado, patrocinado ni respaldado por Microsoft ni por 343 Industries. Halo y Halo Wars son marcas de Microsoft Corporation.'] },
      { h: '2. Todas las funciones son para todo el público', p: ['Todas las funciones de análisis están disponibles para cualquier persona, ' + (ACCOUNTS_ENABLED ? 'tenga o no cuenta y pague o no.' : 'sin necesidad de registrarse.') + ' El servicio se sostiene con publicidad y donaciones.' + (PAYMENTS_ENABLED ? ' El plan opcional sin anuncios solo quita la publicidad: no desbloquea datos ni funciones adicionales.' : '')] },
      { h: '3. Cuentas', accounts: true, ul: [
        'Debes dar un correo válido y mantener tu contraseña en secreto. Eres responsable de la actividad de tu cuenta.',
        'Puedes eliminar tu cuenta en cualquier momento desde la sección Cuenta.',
        'Podemos suspender cuentas que abusen del servicio.',
      ] },
      { h: '4. Uso aceptable', ul: [
        'No intentes sobrecargar, atacar ni extraer masivamente datos del servicio con herramientas automáticas.',
        'No uses el servicio para acosar a otros jugadores.',
        'No intentes acceder a cuentas o sistemas que no son tuyos.',
      ] },
      { h: '5. Exactitud de los datos y Juego limpio', p: ['Los datos vienen de una API de terceros y pueden tener retrasos, vacíos o errores. Las estadísticas son una muestra de los jugadores rastreados, no de todos. Los informes de Juego limpio son señales estadísticas, no acusaciones ni pruebas de trampa; no deben usarse para señalar o sancionar a nadie sin otras evidencias.'] },
      { h: '6. Publicidad', p: ['Mostramos anuncios de terceros (Google AdSense) siempre etiquetados como publicidad. No controlamos su contenido. Solo se cargan si aceptas las cookies de publicidad.'] },
      { h: '7. Propiedad', p: ['El código y el diseño de The Archivist pertenecen a su responsable. Los datos de partidas y los nombres e imágenes de Halo pertenecen a sus titulares (Microsoft).'] },
      { h: '8. Sin garantías y límite de responsabilidad', p: ['El servicio se ofrece "tal cual", sin garantía de disponibilidad continua ni de exactitud. En la medida permitida por la ley, no respondemos por daños derivados del uso del servicio o de su interrupción.'] },
      { h: '9. Cambios y ley aplicable', p: ['Podemos actualizar estos términos; el uso posterior implica aceptarlos. Se rigen por las leyes de Colombia.'] },
      { h: '10. Contacto', p: [`Escribe a ${CONTACT}.`] },
    ],
  },
  cookies: {
    title: 'Política de cookies',
    intro: 'Usamos cookies y almacenamiento local. Algunas son imprescindibles; las de publicidad solo se activan si las aceptas.',
    sections: [
      { h: '1. Qué usamos', table: {
        head: ['Nombre', 'Para qué', 'Tipo', 'Duración'],
        rows: [
          ...(ACCOUNTS_ENABLED ? [['archivist_session', 'Mantiene tu sesión iniciada (HttpOnly, Secure).', 'Necesaria', 'Hasta 30 días']] : []),
          ...(ACCOUNTS_ENABLED ? [['archivist_csrf', 'Protege los formularios de peticiones falsas.', 'Necesaria', 'Con la sesión']] : []),
          ['archivist.lang, archivist.sidebar.collapsed', 'Recuerdan idioma y estado del menú (almacenamiento local).', 'Preferencia', 'Hasta que las borres'],
          ['archivist.consent.v1', 'Guarda tu decisión sobre las cookies de publicidad.', 'Necesaria', 'Hasta que la borres'],
          ['Google AdSense (varias)', 'Mostrar y medir anuncios, limitar su frecuencia y prevenir fraude.', 'Publicidad', 'Según Google'],
        ],
      } },
      { h: '2. Cookies necesarias', p: [ACCOUNTS_ENABLED ? 'Sin ellas no podrías iniciar sesión ni usar el servicio con seguridad. No requieren consentimiento.' : 'Guardan tu idioma, el estado del menú y tu decisión sobre las cookies. No requieren consentimiento.'] },
      { h: '3. Cookies de publicidad', p: ['Solo se cargan si pulsas "Aceptar anuncios" en el aviso. Las coloca Google, que puede usarlas para mostrar anuncios y medir su rendimiento. Puedes ver cómo Google usa los datos en policies.google.com/technologies/partner-sites y gestionar los anuncios personalizados en adssettings.google.com.'] },
      { h: '4. Cambiar tu decisión', p: ['Pulsa "Preferencias de cookies" en el pie del menú lateral cuando quieras. También puedes borrar las cookies desde tu navegador; el aviso volverá a aparecer.'] },
    ],
  },
}

const en = {
  privacy: {
    title: 'Privacy policy',
    intro: `The Archivist is a Halo Wars 2 statistics platform. Data controller: ${OPERATOR} (${CONTACT}). This policy explains what data is processed, why, and your rights under Colombia's Law 1581 of 2012 and, where applicable, the EU data protection regulation.`,
    sections: [
      { h: '1. Data we process', ul: [
        'Public Halo API data (343 Industries / Microsoft): tracked players’ gamertags, ranks, stats and matches. In match details, other players are shown only by leader, not by gamertag.',
        ...(ACCOUNTS_ENABLED ? ['If you create an account: email, password (stored only as a salted hash, never in plain text), creation date, active sessions (stored as hashes)' + (PAYMENTS_ENABLED ? ', your gamertag search history and, if you buy the ad-free plan, subscription status and payment reference.' : ' and your gamertag search history.')] : []),
        'Minimal technical server data (IP address, browser, date) in operation logs, for security and troubleshooting.',
        ...(PAYMENTS_ENABLED ? ['We do not store card data: payments, if enabled, are processed by an external provider.'] : []),
      ] },
      { h: '2. What we use it for', ul: [
        'Showing Halo Wars 2 statistics, profiles and rankings.',
        ...(ACCOUNTS_ENABLED ? ['Creating and protecting your account (email verification, password recovery, security notices).'] : []),
        ...(PAYMENTS_ENABLED ? ['Managing the ad-free plan.'] : []),
        'Showing advertising, only if you accept it in the cookie notice.',
        'Keeping the service secure and preventing abuse.',
      ] },
      { h: '3. Legal basis', p: ['Your consent (advertising cookies' + (ACCOUNTS_ENABLED ? ', account sign-up' : '') + '), performance of the service you request' + (ACCOUNTS_ENABLED ? ' (account' + (PAYMENTS_ENABLED ? ' and plan' : '') + ')' : '') + ' and our legitimate interest in security. Player data comes from a public Microsoft API and is used only for statistics.'] },
      { h: '4. Who we share it with', ul: [
        'Infrastructure providers (hosting, database, Cloudflare) acting on our behalf.',
        ...(ACCOUNTS_ENABLED ? ['A transactional email provider, to send verifications and notices.'] : []),
        'Google (AdSense), only if you accept advertising cookies: it may use cookies and identifiers to serve and measure ads. See the cookie policy.',
        ...(PAYMENTS_ENABLED ? ['A payment provider, if the ad-free plan is active.'] : []),
        'We do not sell your personal data.',
      ] },
      { h: '5. Retention', ul: [
        'Public match statistics: kept permanently, as they are the service’s historical base.',
        ...(ACCOUNTS_ENABLED ? ['Account and searches: until you delete your account (you can do it from Account).'] : []),
        'Sessions: 30 days at most from last use.',
        'Technical logs: the minimum time needed for security.',
      ] },
      { h: '6. Your rights', p: [`You can access, update, correct and delete your data, and withdraw consent, by writing to ${CONTACT}.${ACCOUNTS_ENABLED ? ' Account deletion is available inside the platform.' : ''} If you feel your rights were not met, you can contact Colombia’s Superintendencia de Industria y Comercio or your local data protection authority.`] },
      { h: '7. Players shown in the statistics', p: [`If you are a Halo Wars 2 player and want your public profile reviewed or removed, write to ${CONTACT} with your gamertag.`] },
      { h: '8. Children', p: ['The service is not aimed at children under 14 and we do not knowingly collect their data.' + (ACCOUNTS_ENABLED ? ' If you think a child created an account, contact us to delete it.' : ' If you think a child gave us data, contact us to delete it.')] },
      { h: '9. Security', p: [(ACCOUNTS_ENABLED ? 'Passwords hashed with PBKDF2-HMAC-SHA256, HttpOnly and Secure session cookie, CSRF protection, attempt limits and encrypted traffic (HTTPS).' : 'Per-visitor request limits and encrypted traffic (HTTPS).') + ' No system is infallible; if an incident affects you, we will tell you.'] },
      { h: '10. Changes', p: ['If this policy changes materially we will update the date above and, where appropriate, notify you.'] },
    ],
  },
  terms: {
    title: 'Terms of use',
    intro: `By using The Archivist you accept these terms. The service is provided by ${OPERATOR} (${CONTACT}).`,
    sections: [
      { h: '1. What the service is', p: ['The Archivist offers Halo Wars 2 statistics, rankings, profiles and analysis built from public Halo API data. It is an independent project: not affiliated with, sponsored or endorsed by Microsoft or 343 Industries. Halo and Halo Wars are trademarks of Microsoft Corporation.'] },
      { h: '2. Every feature is for everyone', p: ['All analysis features are available to anyone, ' + (ACCOUNTS_ENABLED ? 'with or without an account and whether or not they pay.' : 'with no sign-up needed.') + ' The service is funded by advertising and donations.' + (PAYMENTS_ENABLED ? ' The optional ad-free plan only removes ads: it does not unlock extra data or features.' : '')] },
      { h: '3. Accounts', accounts: true, ul: [
        'You must provide a valid email and keep your password secret. You are responsible for your account’s activity.',
        'You can delete your account at any time from the Account section.',
        'We may suspend accounts that abuse the service.',
      ] },
      { h: '4. Acceptable use', ul: [
        'Do not try to overload, attack or mass-scrape the service with automated tools.',
        'Do not use the service to harass other players.',
        'Do not try to access accounts or systems that are not yours.',
      ] },
      { h: '5. Data accuracy and Fair play', p: ['Data comes from a third-party API and may be delayed, incomplete or wrong. Statistics are a sample of tracked players, not of all players. Fair play reports are statistical signals, not accusations or proof of cheating, and must not be used to name or punish anyone without other evidence.'] },
      { h: '6. Advertising', p: ['We show third-party ads (Google AdSense), always labeled as advertising. We do not control their content. They load only if you accept advertising cookies.'] },
      { h: '7. Ownership', p: ['The Archivist’s code and design belong to its operator. Match data and Halo names and images belong to their owners (Microsoft).'] },
      { h: '8. No warranty and liability limit', p: ['The service is provided "as is", with no guarantee of continuous availability or accuracy. To the extent permitted by law, we are not liable for damages arising from use of, or interruption to, the service.'] },
      { h: '9. Changes and governing law', p: ['We may update these terms; continued use means acceptance. They are governed by the laws of Colombia.'] },
      { h: '10. Contact', p: [`Write to ${CONTACT}.`] },
    ],
  },
  cookies: {
    title: 'Cookie policy',
    intro: 'We use cookies and local storage. Some are essential; advertising ones are enabled only if you accept them.',
    sections: [
      { h: '1. What we use', table: {
        head: ['Name', 'Purpose', 'Type', 'Duration'],
        rows: [
          ...(ACCOUNTS_ENABLED ? [['archivist_session', 'Keeps you signed in (HttpOnly, Secure).', 'Necessary', 'Up to 30 days']] : []),
          ...(ACCOUNTS_ENABLED ? [['archivist_csrf', 'Protects forms from forged requests.', 'Necessary', 'With the session']] : []),
          ['archivist.lang, archivist.sidebar.collapsed', 'Remember language and menu state (local storage).', 'Preference', 'Until you clear them'],
          ['archivist.consent.v1', 'Stores your choice about advertising cookies.', 'Necessary', 'Until you clear it'],
          ['Google AdSense (several)', 'Serve and measure ads, cap frequency and prevent fraud.', 'Advertising', 'Set by Google'],
        ],
      } },
      { h: '2. Necessary cookies', p: [ACCOUNTS_ENABLED ? 'Without them you could not sign in or use the service securely. They do not require consent.' : 'They store your language, the menu state and your cookie choice. They do not require consent.'] },
      { h: '3. Advertising cookies', p: ['They load only if you press "Accept ads" in the notice. Google sets them and may use them to serve ads and measure performance. See how Google uses data at policies.google.com/technologies/partner-sites and manage personalized ads at adssettings.google.com.'] },
      { h: '4. Changing your choice', p: ['Press "Cookie preferences" in the sidebar footer at any time. You can also clear cookies in your browser; the notice will appear again.'] },
    ],
  },
}

// Sin cuentas se quitan las secciones marcadas y se renumeran los títulos.
function withoutAccounts(lang) {
  if (ACCOUNTS_ENABLED) return lang
  return Object.fromEntries(Object.entries(lang).map(([key, doc]) => [key, {
    ...doc,
    sections: doc.sections.filter((sec) => !sec.accounts).map((sec, i) => ({ ...sec, h: sec.h.replace(/^\d+\./, `${i + 1}.`) })),
  }]))
}

export const legalDocs = { es: withoutAccounts(es), en: withoutAccounts(en) }
export const LEGAL_PAGES = ['privacy', 'terms', 'cookies']
