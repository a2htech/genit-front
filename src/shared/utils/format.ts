export function formatScore(score: number | null | undefined): string {
  return typeof score === 'number' ? String(score) : '—'
}

export function formatAverage(average: number | null | undefined): string {
  return typeof average === 'number' ? average.toFixed(2) : '—'
}

export function formatNumber(value: number): string {
  return value.toLocaleString('fr-FR')
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('fr-FR').format(new Date(date))
}

/** L'API n'expose que l'année de fin (2026) ; l'UI affiche la plage universitaire. */
export function formatAcademicYear(year: number): string {
  return `${year - 1}-${year}`
}

export function isFailingScore(score: number | null | undefined): boolean {
  return typeof score === 'number' && score < 10
}

/** Les matières importées sont tout en majuscules, fatigant à lire ; un sigle entre parenthèses les garde. */
export function formatSubjectName(name: string): string {
  if (name !== name.toUpperCase()) return name
  const lower = name.toLowerCase().replace(/\([^)]*\)/g, (acronym) => acronym.toUpperCase())
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}
