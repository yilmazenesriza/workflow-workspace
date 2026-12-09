import { forwardRef, memo, useEffect, useRef, useState } from 'react'

const EditorSurface = memo(function EditorSurface({ editorRef, onInput, onPaste, onBlur }) {
  return (
    <div
      ref={editorRef}
      className="rte-body"
      contentEditable
      role="textbox"
      aria-multiline="true"
      spellCheck="true"
      suppressContentEditableWarning
      onInput={onInput}
      onPaste={onPaste}
      onBlur={onBlur}
    />
  )
})

const TAG = /<\/?(p|div|br|strong|b|em|i|u|s|strike|del|code|pre|span|ul|ol|li|h2|h3|a|blockquote|font)\b/i
const ALLOWED = new Set(['P', 'DIV', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'STRIKE', 'DEL', 'CODE', 'PRE', 'SPAN', 'UL', 'OL', 'LI', 'H2', 'H3', 'A', 'BLOCKQUOTE'])
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT'])

function escapeText(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function safeColor(value) {
  if (!value) return ''
  const color = value.trim()
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(color)) return color
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*(?:0|1|0?\.\d+)\s*)?\)$/i.test(color)) return color
  if (/^[a-z]{3,20}$/i.test(color)) return color
  return ''
}

function scrub(element) {
  if (element.tagName === 'A') {
    const href = (element.getAttribute('href') || '').trim()
    ;[...element.attributes].forEach((attr) => element.removeAttribute(attr.name))
    if (/^(https?:|mailto:)/i.test(href)) {
      element.setAttribute('href', href)
      element.setAttribute('rel', 'noreferrer noopener')
      element.setAttribute('target', '_blank')
    }
    return
  }
  if (element.tagName === 'SPAN') {
    const color = safeColor(element.style.color)
    const background = safeColor(element.style.backgroundColor)
    const weight = element.style.fontWeight
    const fontStyle = element.style.fontStyle
    const decoration = `${element.style.textDecorationLine} ${element.style.textDecoration}`
    ;[...element.attributes].forEach((attr) => element.removeAttribute(attr.name))
    if (color) element.style.color = color
    if (background) element.style.backgroundColor = background
    if (weight === 'bold' || weight === '700') element.style.fontWeight = 'bold'
    if (fontStyle === 'italic') element.style.fontStyle = 'italic'
    const lines = []
    if (decoration.includes('underline')) lines.push('underline')
    if (decoration.includes('line-through')) lines.push('line-through')
    if (lines.length) element.style.textDecoration = lines.join(' ')
    if (!element.getAttribute('style')) element.replaceWith(...element.childNodes)
    return
  }
  ;[...element.attributes].forEach((attr) => element.removeAttribute(attr.name))
}

function sanitizeNode(node) {
  ;[...node.childNodes].forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) return
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove()
      return
    }
    if (DROP.has(child.tagName)) {
      child.remove()
      return
    }
    if (child.tagName === 'FONT') {
      const span = node.ownerDocument.createElement('span')
      const color = safeColor(child.getAttribute('color') || child.style.color)
      if (color) span.style.color = color
      span.append(...child.childNodes)
      child.replaceWith(span)
      sanitizeNode(span)
      scrub(span)
      return
    }
    sanitizeNode(child)
    if (!ALLOWED.has(child.tagName)) {
      child.replaceWith(...child.childNodes)
      return
    }
    scrub(child)
  })
}

export function sanitizeHtml(html) {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html')
  const root = doc.body.firstElementChild
  if (!root) return ''
  sanitizeNode(root)
  root.querySelectorAll('span').forEach((span) => {
    if (!span.textContent && !span.querySelector('br')) span.remove()
  })
  return root.innerHTML
}

export function plainToHtml(text) {
  if (!text) return ''
  return text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((part) => {
    const body = escapeText(part).replace(/\n/g, '<br>')
    return `<p>${body || '<br>'}</p>`
  }).join('')
}

export function toEditorHtml(value) {
  if (!value) return ''
  if (TAG.test(value)) return sanitizeHtml(value)
  return plainToHtml(value)
}

export function plainText(value) {
  if (!value) return ''
  if (!TAG.test(value)) return value
  const doc = new DOMParser().parseFromString(sanitizeHtml(value), 'text/html')
  return doc.body.textContent || ''
}

function commandState(command) {
  try {
    return document.queryCommandState(command)
  } catch {
    return false
  }
}

export function RichEditor({ value, onChange, placeholder = 'Notunu buraya yaz' }) {
  const editorRef = useRef(null)
  const savedRange = useRef(null)
  const emitted = useRef(null)
  const handlers = useRef({})
  const surfaceHandlers = useRef(null)
  if (!surfaceHandlers.current) {
    surfaceHandlers.current = {
      onInput: (event) => handlers.current.input(event),
      onPaste: (event) => handlers.current.paste(event),
      onBlur: (event) => handlers.current.blur(event)
    }
  }
  const [marks, setMarks] = useState({ bold: false, italic: false, underline: false, strike: false })
  const empty = !plainText(value).trim()

  useEffect(() => {
    const editor = editorRef.current
    if (!editor || emitted.current === value) return
    const html = toEditorHtml(value)
    emitted.current = html
    if (editor.innerHTML !== html) editor.innerHTML = html
  }, [value])

  useEffect(() => {
    const onSelection = () => {
      const editor = editorRef.current
      const selection = window.getSelection()
      if (!editor || !selection?.rangeCount) return
      const range = selection.getRangeAt(0)
      if (!editor.contains(range.commonAncestorContainer)) return
      savedRange.current = range.cloneRange()
      setMarks({
        bold: commandState('bold'),
        italic: commandState('italic'),
        underline: commandState('underline'),
        strike: commandState('strikeThrough')
      })
    }
    document.addEventListener('selectionchange', onSelection)
    return () => document.removeEventListener('selectionchange', onSelection)
  }, [])

  function emit(html = editorRef.current?.innerHTML || '') {
    emitted.current = html
    onChange(html)
  }

  function restoreSelection() {
    const editor = editorRef.current
    if (!editor) return false
    const range = savedRange.current?.cloneRange()
    editor.focus()
    try { document.execCommand('styleWithCSS', false, true) } catch { /* older browsers */ }
    const selection = window.getSelection()
    if (range && editor.contains(range.commonAncestorContainer)) {
      selection.removeAllRanges()
      selection.addRange(range)
      savedRange.current = range
      return true
    }
    const next = document.createRange()
    next.selectNodeContents(editor)
    next.collapse(false)
    selection.removeAllRanges()
    selection.addRange(next)
    savedRange.current = next.cloneRange()
    return true
  }

  function run(command, arg) {
    restoreSelection()
    document.execCommand(command, false, arg)
    emit()
  }

  function highlight(color) {
    restoreSelection()
    const applied = document.execCommand('hiliteColor', false, color)
    if (!applied) document.execCommand('backColor', false, color)
    emit()
  }

  function wrapCode() {
    restoreSelection()
    const selection = window.getSelection()
    if (!selection?.rangeCount) return
    const range = selection.getRangeAt(0)
    const code = document.createElement('code')
    if (range.collapsed) code.textContent = 'kod'
    else code.appendChild(range.extractContents())
    range.insertNode(code)
    const caret = document.createRange()
    caret.selectNodeContents(code)
    caret.collapse(false)
    selection.removeAllRanges()
    selection.addRange(caret)
    savedRange.current = caret.cloneRange()
    emit()
  }

  function insertCodeBlock() {
    restoreSelection()
    const selection = window.getSelection()
    if (!selection?.rangeCount) return
    const range = selection.getRangeAt(0)
    const holder = document.createElement('div')
    holder.appendChild(range.cloneContents())
    const escaped = escapeText(holder.textContent || '')
    range.deleteContents()
    document.execCommand('insertHTML', false, `<pre><code>${escaped || '<br>'}</code></pre><p><br></p>`)
    emit()
  }

  function addLink() {
    restoreSelection()
    const entered = window.prompt('Bağlantı adresi. Kaldırmak için boş bırak.', 'https://')
    if (entered === null) return
    const url = entered.trim()
    if (!url) {
      document.execCommand('unlink')
    } else {
      const href = /^(https?:|mailto:)/i.test(url) ? url : `https://${url}`
      document.execCommand('createLink', false, href)
    }
    emit()
  }

  function onPaste(event) {
    event.preventDefault()
    const html = event.clipboardData.getData('text/html')
    const text = event.clipboardData.getData('text/plain')
    if (html) document.execCommand('insertHTML', false, sanitizeHtml(html))
    else document.execCommand('insertText', false, text)
    emit()
  }

  handlers.current = {
    input: () => emit(),
    paste: onPaste,
    blur: () => emit(sanitizeHtml(editorRef.current?.innerHTML || ''))
  }

  return (
    <div className="rte">
      <div className="rte-bar" onMouseDown={(event) => {
        if (event.target.closest('input')) return
        event.preventDefault()
      }}>
        <button type="button" className={marks.bold ? 'rte-btn active' : 'rte-btn'} title="Kalın" onClick={() => run('bold')}><b>B</b></button>
        <button type="button" className={marks.italic ? 'rte-btn active' : 'rte-btn'} title="İtalik" onClick={() => run('italic')}><i>I</i></button>
        <button type="button" className={marks.underline ? 'rte-btn active' : 'rte-btn'} title="Altı çizili" onClick={() => run('underline')}><u>U</u></button>
        <button type="button" className={marks.strike ? 'rte-btn active' : 'rte-btn'} title="Üstü çizili" onClick={() => run('strikeThrough')}><s>S</s></button>
        <label className="rte-color" title="Yazı rengi">
          <span>A</span>
          <input type="color" defaultValue="#1c1916" aria-label="Yazı rengi" onChange={(event) => run('foreColor', event.target.value)} />
        </label>
        <label className="rte-color" title="Vurgu rengi">
          <span className="rte-mark">A</span>
          <input type="color" defaultValue="#ffe4cc" aria-label="Vurgu rengi" onChange={(event) => highlight(event.target.value)} />
        </label>
        <button type="button" className="rte-btn" title="Başlık" onClick={() => run('formatBlock', '<h2>')}>H</button>
        <button type="button" className="rte-btn" title="Normal paragraf" onClick={() => run('formatBlock', '<p>')}>¶</button>
        <button type="button" className="rte-btn" title="Madde listesi" onClick={() => run('insertUnorderedList')}>• Liste</button>
        <button type="button" className="rte-btn" title="Numaralı liste" onClick={() => run('insertOrderedList')}>1. Liste</button>
        <button type="button" className="rte-btn" title="Satır içi kod" onClick={wrapCode}>{'</>'}</button>
        <button type="button" className="rte-btn" title="Kod bloğu" onClick={insertCodeBlock}>Kod</button>
        <button type="button" className="rte-btn" title="Alıntı" onClick={() => run('formatBlock', '<blockquote>')}>Alıntı</button>
        <button type="button" className="rte-btn" title="Bağlantı" onClick={addLink}>Bağlantı</button>
        <button type="button" className="rte-btn" title="Biçimi temizle" onClick={() => { restoreSelection(); document.execCommand('removeFormat'); document.execCommand('unlink'); emit() }}>Temizle</button>
      </div>
      <div className="rte-surface">
        {empty ? <span className="rte-placeholder">{placeholder}</span> : null}
        <EditorSurface editorRef={editorRef} {...surfaceHandlers.current} />
      </div>
    </div>
  )
}

export const RichView = forwardRef(function RichView({ html, className }, ref) {
  const safe = toEditorHtml(html)
  if (!safe) return null
  return <div ref={ref} className={className ? `rich-text ${className}` : 'rich-text'} dangerouslySetInnerHTML={{ __html: safe }} />
})
