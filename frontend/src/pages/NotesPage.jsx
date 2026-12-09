import { useEffect, useState } from 'react'
import { api } from '../api'
import { RichEditor, plainText, sanitizeHtml, toEditorHtml } from '../components/RichText'
import { Banner, Empty, ExpandableText, Field, PageHeader, Tabs } from '../components/ui'
import { formatWhen, includesText } from '../labels'

export default function NotesPage() {
  const [notes, setNotes] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [panel, setPanel] = useState('results')

  async function load() {
    setNotes(await api('/api/notes'))
  }

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [])

  const selected = notes.find((note) => note.id === selectedId) || null
  const visible = notes.filter((note) => includesText(query, note.title, plainText(note.content)))

  function openNote(note) {
    setSelectedId(note.id)
    setTitle(note.title)
    setContent(note.content || '')
    setPanel('entry')
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    const stored = plainText(content).trim() ? sanitizeHtml(toEditorHtml(content)) : ''
    const body = { title, content: stored }
    try {
      if (selected) {
        await api(`/api/notes/${selected.id}`, { method: 'PUT', body })
      } else {
        await api('/api/notes', { method: 'POST', body })
      }
      setSelectedId(null)
      setTitle('')
      setContent('')
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  function cancel() {
    setSelectedId(null)
    setTitle('')
    setContent('')
    setError('')
    setPanel('results')
  }

  async function remove() {
    if (!selected || !window.confirm('Not silinsin mi?')) return
    await api(`/api/notes/${selected.id}`, { method: 'DELETE' })
    setSelectedId(null)
    setTitle('')
    setContent('')
    await load()
    setPanel('results')
  }

  return (
    <section>
      <PageHeader title="Notlar" subtitle="Beceri notlarından ayrı, serbest notların." />
      <Banner error={error} />
      <Tabs value={panel} onChange={setPanel} options={[['entry', 'Kayıt'], ['results', 'Sonuçlar']]} />
      {panel === 'entry' ? (
        <form className="card stack" onSubmit={save}>
          <Field label="Başlık"><input value={title} onChange={(event) => setTitle(event.target.value)} required /></Field>
          <div className="field">
            <span>İçerik</span>
            <RichEditor value={content} onChange={setContent} />
          </div>
          <div className="actions">
            <button className="btn primary" type="submit">{selected ? 'Güncelle' : 'Ekle'}</button>
            {selected ? <button className="btn danger" type="button" onClick={remove}>Sil</button> : null}
            <button className="btn ghost" type="button" onClick={cancel}>Vazgeç</button>
          </div>
        </form>
      ) : (
        <div className="stack">
          <div className="row-between">
            <input className="search" placeholder="Not ara" value={query} onChange={(event) => setQuery(event.target.value)} />
            <button className="btn ghost" type="button" onClick={() => { setSelectedId(null); setTitle(''); setContent(''); setPanel('entry') }}>Yeni not</button>
          </div>
          {visible.length === 0 ? <Empty>Not yok.</Empty> : visible.map((note) => (
            <article key={note.id} className="record">
              <div className="record-body">
                <strong>{note.title}</strong>
                <div className="meta"><span>{formatWhen(note.updatedAt)}</span></div>
                <ExpandableText text={note.content} rich />
              </div>
              <button className="btn ghost" type="button" onClick={() => openNote(note)}>Düzenle</button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
