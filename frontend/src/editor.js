export function languageOf(name = '') {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : ''
  const map = {
    js: 'JavaScript', jsx: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript',
    java: 'Java', py: 'Python', sql: 'SQL', json: 'JSON', md: 'Markdown',
    css: 'CSS', html: 'HTML', xml: 'XML', yml: 'YAML', yaml: 'YAML',
    sh: 'Shell', ps1: 'PowerShell', go: 'Go', rs: 'Rust', kt: 'Kotlin'
  }
  return map[ext] || 'Metin'
}
