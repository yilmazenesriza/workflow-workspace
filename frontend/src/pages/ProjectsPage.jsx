import { useEffect, useState } from 'react'
import { api, apiBlob } from '../api'
import { Banner, Empty, Field, PageHeader } from '../components/ui'
import { includesText, projectStatus } from '../labels'
import { languageOf } from '../editor'

function Tree({ files, parentId, selectedId, onSelect, depth = 0 }) {
  const children = files
    .filter((file) => file.parentId === parentId)
    .sort((a, b) => (a.directory === b.directory ? a.name.localeCompare(b.name, 'tr') : a.directory ? -1 : 1))
  if (children.length === 0) return null
  return (
    <ul className="tree">
      {children.map((file) => (
        <li key={file.id}>
          <button type="button" className={file.id === selectedId ? 'active' : ''} style={{ paddingLeft: `${12 + depth * 14}px` }} onClick={() => onSelect(file)}>
            {file.directory ? '▸' : '·'} {file.name}
          </button>
          {file.directory ? <Tree files={files} parentId={file.id} selectedId={selectedId} onSelect={onSelect} depth={depth + 1} /> : null}
        </li>
      ))}
    </ul>
  )
}

const emptyProject = { name: '', description: '', status: 'PLANNED' }

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [projectForm, setProjectForm] = useState(emptyProject)
  const [currentId, setCurrentId] = useState(null)
  const [files, setFiles] = useState([])
  const [selected, setSelected] = useState(null)
  const [draft, setDraft] = useState('')
  const [dirty, setDirty] = useState(false)
  const [fileName, setFileName] = useState('')
  const [directory, setDirectory] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)

  async function loadProjects() {
    setProjects(await api('/api/projects'))
  }

  async function loadFiles(id) {
    setFiles(await api(`/api/projects/${id}/files`))
  }

  useEffect(() => {
    loadProjects().catch((err) => setError(err.message))
  }, [])

  const current = projects.find((project) => project.id === currentId) || null
  const visible = projects.filter((project) => includesText(query, project.name, project.description))

  async function openProject(project) {
    if (dirty && !window.confirm('Kaydedilmemiş değişiklik var. Devam edilsin mi?')) return
    setCurrentId(project.id)
    setProjectForm({ name: project.name, description: project.description || '', status: project.status })
    setSelected(null)
    setDraft('')
    setDirty(false)
    await loadFiles(project.id)
  }

  async function saveProject(event) {
    event.preventDefault()
    setError('')
    const body = { ...projectForm, description: projectForm.description || null }
    try {
      if (current) {
        await api(`/api/projects/${current.id}`, { method: 'PUT', body })
      } else {
        const created = await api('/api/projects', { method: 'POST', body })
        setCurrentId(created.id)
        setProjectForm({ name: created.name, description: created.description || '', status: created.status })
        await loadFiles(created.id)
      }
      await loadProjects()
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeProject() {
    if (!current || !window.confirm('Proje ve dosyaları silinsin mi?')) return
    await api(`/api/projects/${current.id}`, { method: 'DELETE' })
    setCurrentId(null)
    setFiles([])
    setSelected(null)
    setProjectForm(emptyProject)
    await loadProjects()
  }

  function chooseFile(file) {
    if (dirty && selected && selected.id !== file.id && !window.confirm('Kaydedilmemiş değişiklik var. Devam edilsin mi?')) return
    setSelected(file)
    setDraft(file.content || '')
    setDirty(false)
  }

  async function saveFile() {
    if (!current || !selected || selected.directory || selected.binary) return
    const updated = await api(`/api/projects/${current.id}/files/${selected.id}`, {
      method: 'PUT',
      body: { name: selected.name, content: draft }
    })
    setSelected(updated)
    setDirty(false)
    await loadFiles(current.id)
  }

  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        saveFile()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function createFile(event) {
    event.preventDefault()
    if (!current) return
    const parentId = selected?.directory ? selected.id : selected?.parentId || null
    const created = await api(`/api/projects/${current.id}/files`, {
      method: 'POST',
      body: { name: fileName, directory, parentId, content: directory ? null : '' }
    })
    setFileName('')
    await loadFiles(current.id)
    if (!created.directory) chooseFile(created)
  }

  function targetParentId() {
    if (!selected) return null
    return selected.directory ? selected.id : selected.parentId
  }

  async function uploadFiles(fileList) {
    if (!current || !fileList?.length) return
    setUploading(true)
    setError('')
    try {
      const parentId = targetParentId()
      for (const file of fileList) {
        const form = new FormData()
        form.append('file', file)
        if (parentId) form.append('parentId', String(parentId))
        if (file.webkitRelativePath) form.append('relativePath', file.webkitRelativePath)
        await api(`/api/projects/${current.id}/files/upload`, { method: 'POST', form })
      }
      await loadFiles(current.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  async function downloadFile() {
    if (!current || !selected || selected.directory) return
    const blob = await apiBlob(`/api/projects/${current.id}/files/${selected.id}/raw`)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = selected.name
    link.click()
    URL.revokeObjectURL(url)
  }

  async function removeFile() {
    if (!current || !selected) return
    const message = selected.directory ? 'Klasör ve içindeki dosyalar silinsin mi?' : 'Dosya silinsin mi?'
    if (!window.confirm(message)) return
    await api(`/api/projects/${current.id}/files/${selected.id}`, { method: 'DELETE' })
    setSelected(null)
    setDraft('')
    await loadFiles(current.id)
  }

  async function renameFile() {
    if (!current || !selected) return
    const name = window.prompt('Yeni ad', selected.name)
    if (!name) return
    const updated = await api(`/api/projects/${current.id}/files/${selected.id}`, {
      method: 'PUT',
      body: { name, content: selected.directory ? null : draft }
    })
    setSelected(updated)
    await loadFiles(current.id)
  }

  return (
    <section className="projects-page">
      <PageHeader title="Projeler" subtitle="Planladığın veya yaptığın projelerin dosyalarını düzenle.">
        <input className="search" placeholder="Proje ara" value={query} onChange={(event) => setQuery(event.target.value)} />
      </PageHeader>
      <Banner error={error} />
      <div className="project-layout">
        <div className="card stack">
          <div className="row-between">
            <h2>Projeler</h2>
            <button className="btn ghost" type="button" onClick={() => { setCurrentId(null); setProjectForm(emptyProject); setFiles([]); setSelected(null) }}>Yeni</button>
          </div>
          {visible.length === 0 ? <Empty>Proje yok.</Empty> : visible.map((project) => (
            <button key={project.id} className={project.id === currentId ? 'item-btn active' : 'item-btn'} type="button" onClick={() => openProject(project)}>
              <strong>{project.name}</strong>
              <span>{projectStatus[project.status]}</span>
            </button>
          ))}
          <form className="stack" onSubmit={saveProject}>
            <Field label="Ad"><input value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} required /></Field>
            <Field label="Durum">
              <select value={projectForm.status} onChange={(event) => setProjectForm({ ...projectForm, status: event.target.value })}>
                {Object.entries(projectStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="Açıklama"><textarea rows="3" value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} /></Field>
            <div className="actions">
              <button className="btn primary" type="submit">{current ? 'Projeyi kaydet' : 'Oluştur'}</button>
              {current ? <button className="btn danger" type="button" onClick={removeProject}>Sil</button> : null}
            </div>
          </form>
        </div>
        <div className="card files-pane">
          <h2>Dosyalar</h2>
          {!current ? <Empty>Bir proje seç.</Empty> : (
            <>
              <Tree files={files} parentId={null} selectedId={selected?.id} onSelect={chooseFile} />
              <form className="stack" onSubmit={createFile}>
                <Field label={selected?.directory ? `${selected.name} içine ekle` : 'Kök dizine veya seçili dosyanın klasörüne ekle'}>
                  <input value={fileName} onChange={(event) => setFileName(event.target.value)} placeholder="App.java" required />
                </Field>
                <label className="check"><input type="checkbox" checked={directory} onChange={(event) => setDirectory(event.target.checked)} /> Klasör</label>
                <button className="btn ghost" type="submit">Oluştur</button>
                <label className="btn ghost file-btn">
                  {uploading ? 'Yükleniyor…' : 'Dosya yükle'}
                  <input type="file" multiple disabled={uploading} onChange={(event) => { uploadFiles(event.target.files); event.target.value = '' }} />
                </label>
                <label className="btn ghost file-btn">
                  Klasör yükle
                  <input type="file" multiple disabled={uploading} webkitdirectory="" directory="" onChange={(event) => { uploadFiles(event.target.files); event.target.value = '' }} />
                </label>
              </form>
            </>
          )}
        </div>
        <div className="card editor-pane">
          {!selected ? <Empty>Düzenlemek için bir dosya seç.</Empty> : selected.directory ? (
            <div className="stack">
              <strong>{selected.name}</strong>
              <p className="muted">Klasör seçildi. İçine dosya yükleyebilir veya oluşturabilirsin.</p>
              <div className="actions">
                <button className="btn ghost" type="button" onClick={renameFile}>Adlandır</button>
                <button className="btn danger" type="button" onClick={removeFile}>Sil</button>
              </div>
            </div>
          ) : selected.binary ? (
            <div className="stack">
              <strong>{selected.name}</strong>
              <p className="muted">Bu dosya metin değil. Bilgisayarından indirip açabilirsin.</p>
              <div className="actions">
                <button className="btn primary" type="button" onClick={downloadFile}>İndir</button>
                <button className="btn danger" type="button" onClick={removeFile}>Sil</button>
              </div>
            </div>
          ) : (
            <>
              <div className="row-between">
                <strong>{selected.name}</strong>
                <div className="actions">
                  <button className="btn ghost" type="button" onClick={renameFile}>Adlandır</button>
                  <button className="btn ghost" type="button" onClick={downloadFile}>İndir</button>
                  <button className="btn primary" type="button" onClick={saveFile}>{dirty ? 'Kaydet' : 'Kaydedildi'}</button>
                  <button className="btn danger" type="button" onClick={removeFile}>Sil</button>
                </div>
              </div>
              <div className="editor-wrap">
                <div className="editor-lang">{languageOf(selected.name)} · Ctrl+S</div>
                <textarea
                  className="code-editor"
                  spellCheck="false"
                  value={draft}
                  onChange={(event) => { setDraft(event.target.value); setDirty(true) }}
                  onKeyDown={(event) => {
                    if (event.key === 'Tab') {
                      event.preventDefault()
                      const el = event.target
                      const start = el.selectionStart
                      const end = el.selectionEnd
                      const next = `${draft.slice(0, start)}  ${draft.slice(end)}`
                      setDraft(next)
                      setDirty(true)
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 2
                      })
                    }
                  }}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
