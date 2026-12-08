import { useEffect, useRef, useState } from 'react'
import { api, apiBlob } from '../api'
import { Banner, Empty, Field, Modal, PageHeader, Tabs } from '../components/ui'
import { formatWhen, includesText } from '../labels'

function sizeLabel(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState([])
  const [name, setName] = useState('')
  const [file, setFile] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const keptUrls = useRef(new Set())
  const [rename, setRename] = useState(null)
  const [panel, setPanel] = useState('results')

  async function load() {
    setDocuments(await api('/api/documents'))
  }

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [])

  useEffect(() => () => {
    if (preview?.url && !keptUrls.current.has(preview.url)) URL.revokeObjectURL(preview.url)
  }, [preview])

  useEffect(() => () => {
    keptUrls.current.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  const visible = documents.filter((doc) => includesText(query, doc.name, doc.originalFilename))

  async function upload(event) {
    event.preventDefault()
    if (!file) return
    setError('')
    const form = new FormData()
    form.append('name', name || file.name.replace(/\.pdf$/i, ''))
    form.append('file', file)
    try {
      await api('/api/documents', { method: 'POST', form })
      setName('')
      setFile(null)
      event.target.reset()
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  async function openPreview(doc) {
    const blob = await apiBlob(`/api/documents/${doc.id}/file`)
    if (preview?.url) URL.revokeObjectURL(preview.url)
    setPreview({ name: doc.name, url: URL.createObjectURL(blob) })
  }

  function openInNewTab() {
    if (!preview?.url) return
    const tab = window.open(preview.url, '_blank')
    if (!tab) {
      setError('Yeni sekme açılamadı. Tarayıcı açılır pencereleri engelliyor olabilir.')
      return
    }
    keptUrls.current.add(preview.url)
  }

  async function download(doc) {
    const blob = await apiBlob(`/api/documents/${doc.id}/file?download=true`)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = doc.name.toLowerCase().endsWith('.pdf') ? doc.name : `${doc.name}.pdf`
    link.click()
    URL.revokeObjectURL(url)
  }

  async function replace(doc, nextFile) {
    if (!nextFile) return
    const form = new FormData()
    form.append('file', nextFile)
    try {
      await api(`/api/documents/${doc.id}/file`, { method: 'PUT', form })
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  async function saveName(event) {
    event.preventDefault()
    await api(`/api/documents/${rename.id}`, { method: 'PUT', body: { name: rename.name } })
    setRename(null)
    await load()
  }

  async function remove(doc) {
    if (!window.confirm('Belge silinsin mi?')) return
    await api(`/api/documents/${doc.id}`, { method: 'DELETE' })
    await load()
  }

  return (
    <section>
      <PageHeader title="Belgeler" subtitle="CV, sertifika ve diğer PDF dosyaların veritabanında durur." />
      <Banner error={error} />
      <Tabs value={panel} onChange={setPanel} options={[['entry', 'Kayıt'], ['results', 'Sonuçlar']]} />
      {panel === 'entry' ? (
      <form className="card form-grid" onSubmit={upload}>
        <h2>PDF yükle</h2>
        <Field label="Ad"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Boşsa dosya adı kullanılır" /></Field>
        <Field label="Dosya"><input type="file" accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] || null)} required /></Field>
        <button className="btn primary" type="submit">Yükle</button>
      </form>
      ) : (
      <>
      <input className="search" placeholder="Belge ara" value={query} onChange={(event) => setQuery(event.target.value)} />
      {visible.length === 0 ? <Empty>PDF yok.</Empty> : (
        <div className="cards">
          {visible.map((doc) => (
            <article key={doc.id} className="card">
              <h3>{doc.name}</h3>
              <p className="muted">{doc.originalFilename} · {sizeLabel(doc.sizeBytes)} · {formatWhen(doc.updatedAt)}</p>
              <div className="actions wrap">
                <button className="btn ghost" type="button" onClick={() => openPreview(doc)}>Görüntüle</button>
                <button className="btn ghost" type="button" onClick={() => download(doc)}>İndir</button>
                <button className="btn ghost" type="button" onClick={() => setRename({ id: doc.id, name: doc.name })}>Adlandır</button>
                <label className="btn ghost file-btn">
                  Güncelle
                  <input type="file" accept="application/pdf,.pdf" onChange={(event) => replace(doc, event.target.files?.[0])} />
                </label>
                <button className="btn danger" type="button" onClick={() => remove(doc)}>Sil</button>
              </div>
            </article>
          ))}
        </div>
      )}
      </>
      )}
      {preview ? (
        <Modal title={preview.name} onClose={() => setPreview(null)}>
          <div className="actions">
            <button className="btn ghost" type="button" onClick={openInNewTab}>Yeni sekmede aç</button>
          </div>
          <iframe className="pdf-frame" title={preview.name} src={preview.url} />
        </Modal>
      ) : null}
      {rename ? (
        <Modal title="Belgeyi adlandır" onClose={() => setRename(null)}>
          <form className="stack" onSubmit={saveName}>
            <Field label="Yeni ad"><input value={rename.name} onChange={(event) => setRename({ ...rename, name: event.target.value })} required /></Field>
            <button className="btn primary" type="submit">Kaydet</button>
          </form>
        </Modal>
      ) : null}
    </section>
  )
}
