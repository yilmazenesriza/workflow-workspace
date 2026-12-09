import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { RichView } from './RichText'

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {children}
    </header>
  )
}

export function Banner({ error }) {
  if (!error) return null
  return <div className="banner">{error}</div>
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function Modal({ title, onClose, children, compact = false }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-back" onClick={onClose}>
      <div className={compact ? 'modal compact' : 'modal'} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-top">
          <h2>{title}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Kapat">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Tabs({ value, onChange, options }) {
  return (
    <div className="tabs" role="tablist">
      {options.map(([id, label]) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          className={value === id ? 'tab active' : 'tab'}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function ExpandableText({ text, rich = false }) {
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const ref = useRef(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || open) return
    setOverflows(el.scrollHeight > el.clientHeight + 1)
  }, [text, open, rich])

  if (!text) return null

  return (
    <div className="expandable">
      {rich ? (
        <RichView ref={ref} html={text} className={open ? undefined : 'clamp'} />
      ) : (
        <p ref={ref} className={open ? undefined : 'clamp'}>{text}</p>
      )}
      {overflows ? (
        <button className="read-more" type="button" onClick={() => setOpen((value) => !value)}>
          {open ? 'Daha az göster' : 'Devamını oku'}
        </button>
      ) : null}
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function Progress({ value }) {
  return (
    <div className="progress" aria-hidden="true">
      <span style={{ width: `${Math.max(0, Math.min(100, value || 0))}%` }} />
    </div>
  )
}
