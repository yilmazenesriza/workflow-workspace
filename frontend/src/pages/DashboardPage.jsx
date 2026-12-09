import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Banner, PageHeader, Progress } from '../components/ui'
import { formatWhen, learningStatus, taskStatus } from '../labels'

const PAGE_SIZE = 5

function PagedCard({ title, items, empty, renderItem }) {
  const [page, setPage] = useState(0)
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const current = Math.min(page, pageCount - 1)
  const visible = items.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE)

  useEffect(() => {
    if (page > pageCount - 1) setPage(pageCount - 1)
  }, [page, pageCount])

  return (
    <article className="card">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="muted">{empty}</p> : (
        <ul className="plain">
          {visible.map(renderItem)}
        </ul>
      )}
      {items.length > PAGE_SIZE ? (
        <nav className="pager" aria-label={`${title} sayfaları`}>
          {Array.from({ length: pageCount }, (_, index) => (
            <button
              key={index}
              className={index === current ? 'page-btn active' : 'page-btn'}
              type="button"
              aria-current={index === current ? 'page' : undefined}
              onClick={() => setPage(index)}
            >
              {index + 1}
            </button>
          ))}
        </nav>
      ) : null}
    </article>
  )
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/api/dashboard').then(setData).catch((err) => setError(err.message))
  }, [])

  return (
    <section>
      <PageHeader title="Genel bakış" subtitle="Becerilerin, açık görevlerin ve izlediğin dersler bir arada." />
      <Banner error={error} />
      {data ? (
        <>
          <div className="stats">
            <article><span>Ortalama seviye</span><strong>%{data.averageSkillLevel}</strong><Progress value={data.averageSkillLevel} /></article>
            <article><span>Beceriler</span><strong>{data.skillCount}</strong></article>
            <article><span>İzlenen ders</span><strong>{data.learningInProgress}</strong></article>
            <article><span>Açık görev</span><strong>{data.openTasks}</strong></article>
            <article><span>Tamamlanan</span><strong>{data.doneTasks}</strong></article>
            <article><span>Başvuru</span><strong>{data.applicationCount}</strong></article>
            <article><span>Belge</span><strong>{data.documentCount}</strong></article>
            <article><span>Proje</span><strong>{data.projectCount}</strong></article>
            <article><span>Not</span><strong>{data.noteCount}</strong></article>
          </div>
          <div className="split">
            <PagedCard
              title="Açık görevler"
              items={data.upcomingTasks}
              empty="Açık görev yok."
              renderItem={(task) => (
                <li key={task.id}>
                  <Link to="/tasks">{task.title}</Link>
                  <div className="meta">
                    <span>{taskStatus[task.status]}</span>
                    <span>{formatWhen(task.dueDate)}</span>
                  </div>
                </li>
              )}
            />
            <PagedCard
              title="Devam eden dersler"
              items={data.activeLearning}
              empty="Takip edilen ders yok."
              renderItem={(item) => (
                <li key={item.id}>
                  <Link to="/skills">{item.title}</Link>
                  <div className="meta">
                    <span>{learningStatus[item.status]}</span>
                    <span>%{item.progress}</span>
                  </div>
                  <Progress value={item.progress} />
                </li>
              )}
            />
          </div>
        </>
      ) : null}
    </section>
  )
}
