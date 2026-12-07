import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { Banner, PageHeader, Progress } from '../components/ui'
import { formatWhen, learningStatus, taskStatus } from '../labels'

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
            <article className="card">
              <h2>Açık görevler</h2>
              {data.upcomingTasks.length === 0 ? <p className="muted">Açık görev yok.</p> : (
                <ul className="plain">
                  {data.upcomingTasks.map((task) => (
                    <li key={task.id}>
                      <Link to="/tasks">{task.title}</Link>
                      <div className="meta">
                        <span>{taskStatus[task.status]}</span>
                        <span>{formatWhen(task.dueDate)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
            <article className="card">
              <h2>Devam eden dersler</h2>
              {data.activeLearning.length === 0 ? <p className="muted">Takip edilen ders yok.</p> : (
                <ul className="plain">
                  {data.activeLearning.map((item) => (
                    <li key={item.id}>
                      <Link to="/skills">{item.title}</Link>
                      <div className="meta">
                        <span>{learningStatus[item.status]}</span>
                        <span>%{item.progress}</span>
                      </div>
                      <Progress value={item.progress} />
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>
        </>
      ) : null}
    </section>
  )
}
