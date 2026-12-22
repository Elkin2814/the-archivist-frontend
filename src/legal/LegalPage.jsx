import { Link, Navigate, useParams } from 'react-router'
import { useI18n } from '../i18n/I18nContext.jsx'
import { LEGAL_PAGES, legalDocs } from './legalContent.js'
import { LEGAL_PENDING, LEGAL_UPDATED } from './legalConfig.js'

export default function LegalPage() {
  const { doc } = useParams()
  const { lang, t } = useI18n()
  if (!LEGAL_PAGES.includes(doc)) return <Navigate to="/legal/privacy" replace />
  const page = legalDocs[lang][doc]

  return (
    <article className="legal-page">
      <nav className="legal-nav" aria-label={t('legal.nav')}>
        {LEGAL_PAGES.map((key) => (
          <Link key={key} to={`/legal/${key}`} aria-current={key === doc ? 'page' : undefined}>
            {legalDocs[lang][key].title}
          </Link>
        ))}
      </nav>
      <p className="legal-page__meta">{t('legal.updated', { date: LEGAL_UPDATED })}</p>
      {import.meta.env.DEV && LEGAL_PENDING && <p className="legal-page__draft">{t('legal.pending')}</p>}
      <p>{page.intro}</p>
      {page.sections.map((section) => (
        <section key={section.h}>
          <h2>{section.h}</h2>
          {section.p?.map((text) => <p key={text}>{text}</p>)}
          {section.ul && <ul>{section.ul.map((text) => <li key={text}>{text}</li>)}</ul>}
          {section.table && (
            <table>
              <thead><tr>{section.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{section.table.rows.map((row) => <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>)}</tbody>
            </table>
          )}
        </section>
      ))}
    </article>
  )
}
