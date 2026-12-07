export const taskStatus = {
  TODO: 'Yapılacak',
  IN_PROGRESS: 'Devam ediyor',
  DONE: 'Tamamlandı'
}

export const priorityLabel = {
  LOW: 'Düşük',
  MEDIUM: 'Orta',
  HIGH: 'Yüksek'
}

export const jobStatus = {
  SAVED: 'Kaydedildi',
  APPLIED: 'Başvuruldu',
  INTERVIEW: 'Mülakat',
  OFFER: 'Teklif',
  REJECTED: 'Olumsuz'
}

export const projectStatus = {
  PLANNED: 'Planlandı',
  IN_PROGRESS: 'Devam ediyor',
  COMPLETED: 'Tamamlandı'
}

export const learningStatus = {
  NOT_STARTED: 'Başlanmadı',
  IN_PROGRESS: 'İzleniyor',
  COMPLETED: 'Bitti'
}

export function formatWhen(value) {
  if (!value) return 'Tarih yok'
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(year, month - 1, day))
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function includesText(query, ...fields) {
  const needle = query.trim().toLocaleLowerCase('tr')
  if (!needle) return true
  return fields.some((field) => (field || '').toLocaleLowerCase('tr').includes(needle))
}
