import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Banner, Field } from '../components/ui'

export default function AuthPages({ mode }) {
  const { user, ready, login, register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const isRegister = mode === 'register'

  if (ready && user) return <Navigate to="/" replace />

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    if (isRegister && password !== again) {
      setError('Şifreler aynı değil')
      return
    }
    setPending(true)
    try {
      if (isRegister) await register(fullName, email, password)
      else await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={onSubmit}>
        <p className="eyebrow">Workflow</p>
        <h1>{isRegister ? 'Hesap oluştur' : 'Tekrar hoş geldin'}</h1>
        <p className="lede">
          Ders ilerlemen, görevlerin, başvuruların ve notların bu hesapta durur.
        </p>
        <Banner error={error} />
        {isRegister ? (
          <Field label="Ad soyad">
            <input value={fullName} onChange={(event) => setFullName(event.target.value)} required />
          </Field>
        ) : null}
        <Field label="E-posta">
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <Field label="Şifre">
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
        </Field>
        {isRegister ? (
          <Field label="Şifre tekrar">
            <input type="password" value={again} onChange={(event) => setAgain(event.target.value)} minLength={8} required />
          </Field>
        ) : null}
        <button className="btn primary" type="submit" disabled={pending}>
          {pending ? 'Bekleniyor…' : isRegister ? 'Kayıt ol' : 'Giriş yap'}
        </button>
        <div className="auth-links">
          {isRegister ? <Link to="/login">Hesabım var</Link> : <Link to="/register">Hesap oluştur</Link>}
          <Link to="/forgot-password">Şifremi unuttum</Link>
        </div>
      </form>
    </div>
  )
}

export function ForgotPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState('')

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      const result = await api('/api/auth/forgot-password', { method: 'POST', body: { email } })
      setMessage(result.message)
      setToken(result.resetToken || '')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={onSubmit}>
        <p className="eyebrow">Şifre</p>
        <h1>Şifremi unuttum</h1>
        <p className="lede">E-posta adresini yaz. Yerelde SMTP yoksa sıfırlama kodu burada görünür.</p>
        <Banner error={error} />
        {message ? <div className="note-box">{message}</div> : null}
        {token ? (
          <div className="note-box">
            Sıfırlama kodu: <code>{token}</code>
            <Link to={`/reset-password?token=${encodeURIComponent(token)}`}>Şifreyi yenile</Link>
          </div>
        ) : null}
        <Field label="E-posta">
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        </Field>
        <button className="btn primary" type="submit">Kod oluştur</button>
        <div className="auth-links"><Link to="/login">Girişe dön</Link></div>
      </form>
    </div>
  )
}

export function ResetPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [token, setToken] = useState(params.get('token') || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function onSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token, password } })
      navigate('/login')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={onSubmit}>
        <p className="eyebrow">Şifre</p>
        <h1>Yeni şifre belirle</h1>
        <Banner error={error} />
        <Field label="Sıfırlama kodu">
          <input value={token} onChange={(event) => setToken(event.target.value)} required />
        </Field>
        <Field label="Yeni şifre">
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
        </Field>
        <button className="btn primary" type="submit">Şifreyi kaydet</button>
        <div className="auth-links"><Link to="/login">Girişe dön</Link></div>
      </form>
    </div>
  )
}
