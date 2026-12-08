import { useEffect, useState } from 'react'
import { api } from '../api'
import { Banner, Empty, ExpandableText, Field, PageHeader, Tabs } from '../components/ui'
import { formatWhen, includesText, jobStatus } from '../labels'

const emptyJob = { company: '', roleTitle: '', location: '', url: '', status: 'SAVED', appliedOn: '', criteria: '', notes: '' }

export default function JobsPage() {
  const [jobs, setJobs] = useState([])
  const [form, setForm] = useState(emptyJob)
  const [editing, setEditing] = useState(null)
  const [status, setStatus] = useState('ALL')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [panel, setPanel] = useState('results')

  async function load() {
    setJobs(await api('/api/jobs'))
  }

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [])

  const visible = jobs.filter((job) => (status === 'ALL' || job.status === status) && includesText(query, job.company, job.roleTitle, job.location, job.criteria, job.notes))

  function payload(source) {
    return {
      company: source.company,
      roleTitle: source.roleTitle,
      location: source.location || null,
      url: source.url || null,
      status: source.status,
      appliedOn: source.appliedOn || null,
      criteria: source.criteria || null,
      notes: source.notes || null
    }
  }

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      if (editing) await api(`/api/jobs/${editing}`, { method: 'PUT', body: payload(form) })
      else await api('/api/jobs', { method: 'POST', body: payload(form) })
      setForm(emptyJob)
      setEditing(null)
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  function edit(job) {
    setEditing(job.id)
    setForm({
      company: job.company,
      roleTitle: job.roleTitle,
      location: job.location || '',
      url: job.url || '',
      status: job.status,
      appliedOn: job.appliedOn || '',
      criteria: job.criteria || '',
      notes: job.notes || ''
    })
    setPanel('entry')
  }

  async function remove(id) {
    if (!window.confirm('Başvuru silinsin mi?')) return
    await api(`/api/jobs/${id}`, { method: 'DELETE' })
    await load()
  }

  return (
    <section>
      <PageHeader title="Başvurular" subtitle="İlanı, kriterlerini ve sürecin hangi adımında olduğunu kaydet." />
      <Banner error={error} />
      <Tabs value={panel} onChange={setPanel} options={[['entry', 'Kayıt'], ['results', 'Sonuçlar']]} />
      {panel === 'entry' ? (
      <form className="card form-grid" onSubmit={onSubmit}>
        <h2>{editing ? 'Başvuruyu güncelle' : 'İlan ekle'}</h2>
        <Field label="Şirket"><input value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} required /></Field>
        <Field label="Pozisyon"><input value={form.roleTitle} onChange={(event) => setForm({ ...form, roleTitle: event.target.value })} required /></Field>
        <Field label="Konum"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} /></Field>
        <Field label="İlan bağlantısı"><input value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} /></Field>
        <Field label="Durum">
          <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            {Object.entries(jobStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Başvuru tarihi"><input type="date" value={form.appliedOn} onChange={(event) => setForm({ ...form, appliedOn: event.target.value })} /></Field>
        <Field label="Kriterler"><textarea rows="8" value={form.criteria} onChange={(event) => setForm({ ...form, criteria: event.target.value })} placeholder="Deneyim, teknoloji, maaş, lokasyon..." /></Field>
        <Field label="Notlar"><textarea rows="8" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></Field>
        <div className="actions">
          <button className="btn primary" type="submit">{editing ? 'Kaydet' : 'Ekle'}</button>
          {editing ? <button className="btn ghost" type="button" onClick={() => { setEditing(null); setForm(emptyJob); setPanel('results') }}>Vazgeç</button> : null}
        </div>
      </form>
      ) : (
      <>
      <input className="search" placeholder="Şirket, pozisyon veya kriter ara" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="chips">
        <button type="button" className={status === 'ALL' ? 'chip active' : 'chip'} onClick={() => setStatus('ALL')}>Tümü</button>
        {Object.entries(jobStatus).map(([value, label]) => (
          <button key={value} type="button" className={status === value ? 'chip active' : 'chip'} onClick={() => setStatus(value)}>{label}</button>
        ))}
      </div>
      <div className="stack">
        {visible.length === 0 ? <Empty>Bu filtrede başvuru yok.</Empty> : visible.map((job) => (
          <article key={job.id} className="record">
            <div className="record-body">
              <strong>{job.company}</strong>
              <div className="meta">
                <span>{job.roleTitle}</span>
                <span>{job.location || 'Konum yok'}</span>
                <span>{jobStatus[job.status]}</span>
                <span>{formatWhen(job.appliedOn)}</span>
              </div>
              {job.criteria ? (
                <div className="job-block">
                  <strong>Kriterler</strong>
                  <ExpandableText text={job.criteria} />
                </div>
              ) : null}
              {job.notes ? (
                <div className="job-block">
                  <strong>Notlar</strong>
                  <ExpandableText text={job.notes} />
                </div>
              ) : null}
              {job.url ? <a href={job.url} target="_blank" rel="noreferrer">İlanı aç</a> : null}
            </div>
            <div className="actions">
              <button className="btn ghost" type="button" onClick={() => edit(job)}>Düzenle</button>
              <button className="btn danger" type="button" onClick={() => remove(job.id)}>Sil</button>
            </div>
          </article>
        ))}
      </div>
      </>
      )}
    </section>
  )
}
