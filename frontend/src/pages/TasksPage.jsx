import { useEffect, useState } from 'react'
import { api } from '../api'
import { Banner, Empty, Field, PageHeader, Tabs } from '../components/ui'
import { formatWhen, includesText, priorityLabel, taskStatus } from '../labels'

const emptyTask = { title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '' }

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [form, setForm] = useState(emptyTask)
  const [editing, setEditing] = useState(null)
  const [status, setStatus] = useState('ALL')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [panel, setPanel] = useState('results')

  async function load() {
    setTasks(await api('/api/tasks'))
  }

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [])

  const visible = tasks.filter((task) => (status === 'ALL' || task.status === status) && includesText(query, task.title, task.description))

  function bodyFrom(source) {
    return {
      title: source.title,
      description: source.description || null,
      status: source.status,
      priority: source.priority,
      dueDate: source.dueDate || null
    }
  }

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      if (editing) await api(`/api/tasks/${editing}`, { method: 'PUT', body: bodyFrom(form) })
      else await api('/api/tasks', { method: 'POST', body: bodyFrom(form) })
      setForm(emptyTask)
      setEditing(null)
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  async function changeStatus(task, next) {
    await api(`/api/tasks/${task.id}`, { method: 'PUT', body: bodyFrom({ ...task, dueDate: task.dueDate || '', description: task.description || '', status: next }) })
    await load()
  }

  async function remove(id) {
    if (!window.confirm('Görev silinsin mi?')) return
    await api(`/api/tasks/${id}`, { method: 'DELETE' })
    await load()
  }

  function edit(task) {
    setEditing(task.id)
    setForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate || ''
    })
    setPanel('entry')
  }

  return (
    <section>
      <PageHeader title="Görevler" subtitle="Yapılacak, devam eden ve biten işleri filtrele." />
      <Banner error={error} />
      <Tabs value={panel} onChange={setPanel} options={[['entry', 'Kayıt'], ['results', 'Sonuçlar']]} />
      {panel === 'entry' ? (
      <form className="card form-grid" onSubmit={onSubmit}>
        <h2>{editing ? 'Görevi güncelle' : 'Görev ekle'}</h2>
        <Field label="Başlık"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field>
        <Field label="Durum">
          <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {Object.entries(taskStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Öncelik">
          <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>
            {Object.entries(priorityLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Tarih"><input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} /></Field>
        <Field label="Açıklama"><textarea rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field>
        <div className="actions">
          <button className="btn primary" type="submit">{editing ? 'Kaydet' : 'Ekle'}</button>
          {editing ? <button className="btn ghost" type="button" onClick={() => { setEditing(null); setForm(emptyTask); setPanel('results') }}>Vazgeç</button> : null}
        </div>
      </form>
      ) : (
      <>
      <input className="search" placeholder="Görev ara" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="chips">
        <button type="button" className={status === 'ALL' ? 'chip active' : 'chip'} onClick={() => setStatus('ALL')}>Tümü</button>
        {Object.entries(taskStatus).map(([value, label]) => (
          <button key={value} type="button" className={status === value ? 'chip active' : 'chip'} onClick={() => setStatus(value)}>{label}</button>
        ))}
      </div>
      <div className="stack">
        {visible.length === 0 ? <Empty>Bu filtrede görev yok.</Empty> : visible.map((task) => (
          <article key={task.id} className="record">
            <div className="record-body">
              <strong>{task.title}</strong>
              <div className="meta">
                <span>{taskStatus[task.status]}</span>
                <span>{priorityLabel[task.priority]}</span>
                <span>{formatWhen(task.dueDate)}</span>
              </div>
              {task.description ? <p>{task.description}</p> : null}
            </div>
            <div className="actions">
              <select value={task.status} onChange={(event) => changeStatus(task, event.target.value)}>
                {Object.entries(taskStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button className="btn ghost" type="button" onClick={() => edit(task)}>Düzenle</button>
              <button className="btn danger" type="button" onClick={() => remove(task.id)}>Sil</button>
            </div>
          </article>
        ))}
      </div>
      </>
      )}
    </section>
  )
}
