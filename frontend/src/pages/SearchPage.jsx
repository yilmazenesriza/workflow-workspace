import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Banner, Empty, PageHeader } from '../components/ui'

const groups = [
  ['skills', 'Beceriler'],
  ['learning', 'Dersler'],
  ['tasks', 'Görevler'],
  ['jobs', 'Başvurular'],
  ['documents', 'Belgeler'],
  ['projects', 'Projeler'],
  ['files', 'Proje dosyaları'],
  ['notes', 'Notlar']
]

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      setResult(await api(`/api/search?q=${encodeURIComponent(query)}`))
    } catch (err) {
      setError(err.message)
    }
  }

  const total = result ? groups.reduce((sum, [key]) => sum + result[key].length, 0) : 0

  return (
    <section>
      <PageHeader title="Arama" subtitle="Beceriler, görevler, ilanlar, belgeler, projeler ve notlar." />
      <Banner error={error} />
      <form className="search-bar" onSubmit={onSubmit}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="En az 2 karakter" />
        <button className="btn primary" type="submit">Ara</button>
      </form>
      {result && total === 0 ? <Empty>Sonuç yok.</Empty> : null}
      {result ? groups.map(([key, label]) => result[key].length === 0 ? null : (
        <article key={key} className="card stack">
          <h2>{label}</h2>
          {result[key].map((hit) => (
            <Link key={`${hit.type}-${hit.id}-${hit.title}`} className="hit" to={hit.path}>
              <strong>{hit.title}</strong>
              {hit.snippet ? <span>{hit.snippet}</span> : null}
            </Link>
          ))}
        </article>
      )) : null}
    </section>
  )
}
