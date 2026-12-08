import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { Banner, Empty, Field, Modal, PageHeader, Progress, Tabs } from '../components/ui'
import { includesText, learningStatus } from '../labels'

const emptySkill = { name: '', category: '', level: 40, notes: '' }
const emptyLesson = { title: '', source: '', url: '', progress: 0, status: 'NOT_STARTED', notes: '', skillId: '' }

export default function SkillsPage() {
  const [skills, setSkills] = useState([])
  const [lessons, setLessons] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [skillForm, setSkillForm] = useState(emptySkill)
  const [lessonForm, setLessonForm] = useState(emptyLesson)
  const [editingLesson, setEditingLesson] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [panel, setPanel] = useState('results')
  const [entry, setEntry] = useState('skill')
  const [filterId, setFilterId] = useState(null)
  const [noteSkill, setNoteSkill] = useState(null)

  async function load() {
    const [skillData, lessonData] = await Promise.all([api('/api/skills'), api('/api/learning')])
    setSkills(skillData)
    setLessons(lessonData)
    return skillData
  }

  useEffect(() => {
    load().catch((err) => setError(err.message))
  }, [])

  const selected = skills.find((skill) => skill.id === selectedId) || null
  const visibleSkills = skills.filter((skill) => includesText(query, skill.name, skill.category, skill.notes))
  const visibleLessons = useMemo(() => lessons.filter((lesson) => {
    const matchesSkill = filterId == null || lesson.skillId === filterId
    return matchesSkill && includesText(query, lesson.title, lesson.source, lesson.notes, lesson.skillName)
  }), [lessons, filterId, query])

  function editSkill(skill) {
    setSelectedId(skill.id)
    setSkillForm({ name: skill.name, category: skill.category || '', level: skill.level, notes: skill.notes || '' })
    setLessonForm({ ...emptyLesson, skillId: skill.id })
    setEditingLesson(null)
    setEntry('skill')
    setPanel('entry')
  }

  async function saveSkill(event) {
    event.preventDefault()
    setError('')
    const body = { ...skillForm, level: Number(skillForm.level), category: skillForm.category || null, notes: skillForm.notes || null }
    try {
      if (selected) await api(`/api/skills/${selected.id}`, { method: 'PUT', body })
      else {
        const created = await api('/api/skills', { method: 'POST', body })
        setSelectedId(created.id)
      }
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  async function removeSkill() {
    if (!selected || !window.confirm('Bu beceri silinsin mi? Bağlı dersler durur.')) return
    await api(`/api/skills/${selected.id}`, { method: 'DELETE' })
    setSelectedId(null)
    setSkillForm(emptySkill)
    await load()
    setPanel('results')
  }

  async function saveLesson(event) {
    event.preventDefault()
    setError('')
    const body = {
      ...lessonForm,
      skillId: lessonForm.skillId ? Number(lessonForm.skillId) : null,
      progress: Number(lessonForm.progress),
      source: lessonForm.source || null,
      url: lessonForm.url || null,
      notes: lessonForm.notes || null
    }
    try {
      if (editingLesson) await api(`/api/learning/${editingLesson}`, { method: 'PUT', body })
      else await api('/api/learning', { method: 'POST', body })
      setLessonForm({ ...emptyLesson, skillId: selectedId || '' })
      setEditingLesson(null)
      await load()
      setPanel('results')
    } catch (err) {
      setError(err.message)
    }
  }

  function editLesson(lesson) {
    setEditingLesson(lesson.id)
    setLessonForm({
      title: lesson.title,
      source: lesson.source || '',
      url: lesson.url || '',
      progress: lesson.progress,
      status: lesson.status,
      notes: lesson.notes || '',
      skillId: lesson.skillId || ''
    })
    setEntry('lesson')
    setPanel('entry')
  }

  async function removeLesson(id) {
    if (!window.confirm('Bu ders kaydı silinsin mi?')) return
    await api(`/api/learning/${id}`, { method: 'DELETE' })
    if (editingLesson === id) {
      setEditingLesson(null)
      setLessonForm({ ...emptyLesson, skillId: selectedId || '' })
    }
    await load()
  }

  return (
    <section>
      <PageHeader title="Beceriler" subtitle="Unuttuğun konuları, izlediğin dersleri ve seviyeni burada tut." />
      <Banner error={error} />
      <Tabs value={panel} onChange={setPanel} options={[['entry', 'Kayıt'], ['results', 'Sonuçlar']]} />
      {panel === 'entry' ? (
        <div className="stack">
          <Tabs value={entry} onChange={setEntry} options={[['skill', 'Beceri'], ['lesson', 'Ders']]} />
          {entry === 'skill' ? (
          <form className="card form-grid" onSubmit={saveSkill}>
            <h2>{selected ? 'Beceriyi güncelle' : 'Beceri ekle'}</h2>
            <Field label="Ad"><input value={skillForm.name} onChange={(event) => setSkillForm({ ...skillForm, name: event.target.value })} required /></Field>
            <Field label="Kategori"><input value={skillForm.category} onChange={(event) => setSkillForm({ ...skillForm, category: event.target.value })} placeholder="Backend, SQL..." /></Field>
            <Field label={`Seviye %${skillForm.level}`}>
              <input type="range" min="0" max="100" value={skillForm.level} onChange={(event) => setSkillForm({ ...skillForm, level: Number(event.target.value) })} />
            </Field>
            <Field label="Notlar"><textarea rows="4" value={skillForm.notes} onChange={(event) => setSkillForm({ ...skillForm, notes: event.target.value })} /></Field>
            <div className="actions">
              <button className="btn primary" type="submit">{selected ? 'Kaydet' : 'Ekle'}</button>
              {selected ? <button className="btn danger" type="button" onClick={removeSkill}>Sil</button> : null}
              {selected ? <button className="btn ghost" type="button" onClick={() => { setSelectedId(null); setSkillForm(emptySkill); setPanel('results') }}>Vazgeç</button> : null}
            </div>
          </form>
          ) : (
          <form className="card form-grid" onSubmit={saveLesson}>
            <h2>{editingLesson ? 'Ders kaydını güncelle' : 'İzlenen ders ekle'}</h2>
            <Field label="Başlık"><input value={lessonForm.title} onChange={(event) => setLessonForm({ ...lessonForm, title: event.target.value })} required /></Field>
            <Field label="Beceri">
              <select value={lessonForm.skillId} onChange={(event) => setLessonForm({ ...lessonForm, skillId: event.target.value })}>
                <option value="">Bağsız</option>
                {skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
              </select>
            </Field>
            <Field label="Kaynak"><input value={lessonForm.source} onChange={(event) => setLessonForm({ ...lessonForm, source: event.target.value })} placeholder="YouTube, Udemy..." /></Field>
            <Field label="Bağlantı"><input value={lessonForm.url} onChange={(event) => setLessonForm({ ...lessonForm, url: event.target.value })} /></Field>
            <Field label="Durum">
              <select value={lessonForm.status} onChange={(event) => setLessonForm({ ...lessonForm, status: event.target.value })}>
                {Object.entries(learningStatus).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label={`İlerleme %${lessonForm.progress}`}>
              <input type="range" min="0" max="100" value={lessonForm.progress} onChange={(event) => setLessonForm({ ...lessonForm, progress: Number(event.target.value) })} />
            </Field>
            <Field label="Ders notu"><textarea rows="3" value={lessonForm.notes} onChange={(event) => setLessonForm({ ...lessonForm, notes: event.target.value })} /></Field>
            <div className="actions">
              <button className="btn primary" type="submit">{editingLesson ? 'Güncelle' : 'Ders ekle'}</button>
              {editingLesson ? <button className="btn ghost" type="button" onClick={() => { setEditingLesson(null); setLessonForm({ ...emptyLesson, skillId: selectedId || '' }); setPanel('results') }}>Vazgeç</button> : null}
            </div>
          </form>
          )}
        </div>
      ) : (
        <div className="stack">
          <input className="search" placeholder="Beceri veya ders ara" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="chips">
            <button type="button" className={filterId == null ? 'chip active' : 'chip'} onClick={() => setFilterId(null)}>Tüm dersler</button>
            {skills.map((skill) => (
              <button key={skill.id} type="button" className={filterId === skill.id ? 'chip active' : 'chip'} onClick={() => setFilterId(skill.id)}>{skill.name}</button>
            ))}
          </div>
          <div className="row-between">
            <h2>Beceriler</h2>
            <button className="btn ghost" type="button" onClick={() => { setSelectedId(null); setSkillForm(emptySkill); setEntry('skill'); setPanel('entry') }}>Yeni beceri</button>
          </div>
          {visibleSkills.length === 0 ? <Empty>Henüz beceri yok.</Empty> : visibleSkills.map((skill) => (
            <article key={skill.id} className="record">
              <div className="record-body">
                <strong>{skill.name}</strong>
                <div className="meta">
                  <span>{skill.category || 'Kategori yok'}</span>
                  <span>%{skill.level}</span>
                  {skill.notes?.trim() ? (
                    <button
                      className="note-mark"
                      type="button"
                      aria-label={`${skill.name} notunu göster`}
                      onClick={() => setNoteSkill(skill)}
                    >
                      <NoteIcon />
                    </button>
                  ) : null}
                </div>
                <Progress value={skill.level} />
              </div>
              <button className="btn ghost" type="button" onClick={() => editSkill(skill)}>Düzenle</button>
            </article>
          ))}
          <div className="row-between">
            <h2>Dersler</h2>
            <button className="btn ghost" type="button" onClick={() => { setEditingLesson(null); setLessonForm({ ...emptyLesson, skillId: filterId || '' }); setEntry('lesson'); setPanel('entry') }}>Yeni ders</button>
          </div>
            {visibleLessons.length === 0 ? <Empty>Bu görünümde ders yok.</Empty> : visibleLessons.map((lesson) => (
              <article key={lesson.id} className="record">
                <div className="record-body">
                  <strong>{lesson.title}</strong>
                  <div className="meta">
                    <span>{lesson.skillName || 'Bağsız'}</span>
                    <span>{lesson.source || 'Kaynak yok'}</span>
                    <span>{learningStatus[lesson.status]}</span>
                    <span>%{lesson.progress}</span>
                  </div>
                  <Progress value={lesson.progress} />
                  {lesson.notes ? <p>{lesson.notes}</p> : null}
                  {lesson.url ? <a href={lesson.url} target="_blank" rel="noreferrer">Derse git</a> : null}
                </div>
                <div className="actions">
                  <button className="btn ghost" type="button" onClick={() => editLesson(lesson)}>Düzenle</button>
                  <button className="btn danger" type="button" onClick={() => removeLesson(lesson.id)}>Sil</button>
                </div>
              </article>
            ))}
        </div>
      )}
      {noteSkill ? (
        <Modal title={`${noteSkill.name} notu`} compact onClose={() => setNoteSkill(null)}>
          <p className="note-popup">{noteSkill.notes}</p>
        </Modal>
      ) : null}
    </section>
  )
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6.5 3.5h8.2l4.8 4.8v12.2a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 20.5V5a1.5 1.5 0 0 1 1.5-1.5Zm7.4 1.6v3.7h3.7l-3.7-3.7ZM8 12.2h8v1.4H8v-1.4Zm0 3.2h6.2v1.4H8v-1.4Z"
      />
    </svg>
  )
}
