import { isAxiosError } from 'axios'
import { apiClient } from '@/shared/api/client'
import type { Level } from '@/features/academic-year'
import type { Student } from '@/features/student'
import type { AnnualResult, AnnualResultsSummary, Transcript } from './transcript.types'

export async function fetchTranscript(studentId: number): Promise<Transcript> {
  const { data } = await apiClient.get<{ data: Transcript }>(`/students/${studentId}/transcript`)
  return data.data
}

/** Niveau historique : 404 = pas assez de notes saisies à ce niveau, pas une erreur à propager. */
export async function fetchTranscriptForClass(studentId: number, level: Level): Promise<Transcript | null> {
  try {
    const { data } = await apiClient.get<{ data: Transcript }>(`/students/${studentId}/transcripts/${level}`)
    return data.data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

export async function fetchAnnualResults(level: Level): Promise<AnnualResult[]> {
  const { data } = await apiClient.get<{ data: AnnualResult[] }>('/annual-results', { params: { class: level } })
  return data.data
}

export async function calculateAnnualResultsForClass(level: Level): Promise<void> {
  await apiClient.post('/annual-results/calculations', { class: level })
}

/** Réponse renvoyée telle quelle par le back (pas d'enveloppe `data`). */
export async function fetchAnnualResultsSummary(): Promise<AnnualResultsSummary> {
  const { data } = await apiClient.get<AnnualResultsSummary>('/annual-results/summary')
  return data
}

export async function fetchStudentsMissingAnnualResults(): Promise<Student[]> {
  const { data } = await apiClient.get<{ data: Student[] }>('/annual-results/missing')
  return data.data
}

/** Recalcule tous les niveaux, décisions déjà calculées comprises. Répond 202 : le calcul part
 *  en file et n'est pas fini au retour. */
export async function calculateAllAnnualResults(): Promise<void> {
  await apiClient.post('/annual-results/calculations', {})
}

/** Le back nomme le fichier : `filename*` garde les accents, `filename` en est le repli ASCII. */
function attachmentName(disposition: string): string | undefined {
  const encoded = /filename\*=utf-8''([^;]+)/i.exec(disposition)?.[1]
  return encoded ? decodeURIComponent(encoded) : /filename="([^"]+)"/.exec(disposition)?.[1]
}

/** Un fichier revient de la même URL que son JSON : seul le header `Accept` change. */
async function downloadFile(url: string, accept: string, fallbackName: string, params?: Record<string, string>) {
  const response = await apiClient.get(url, { headers: { Accept: accept }, params, responseType: 'blob' })
  const objectUrl = URL.createObjectURL(response.data as Blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = attachmentName(String(response.headers['content-disposition'] ?? '')) ?? fallbackName
  link.click()
  URL.revokeObjectURL(objectUrl)
}

const TRANSCRIPT_MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const

export type TranscriptFileFormat = keyof typeof TRANSCRIPT_MIME

export async function downloadTranscript(studentId: number, format: TranscriptFileFormat): Promise<void> {
  await downloadFile(
    `/students/${studentId}/transcript`,
    TRANSCRIPT_MIME[format],
    `fiche-resultats-${studentId}.${format}`,
  )
}

export async function downloadTranscriptForClass(
  studentId: number,
  level: Level,
  format: TranscriptFileFormat,
): Promise<void> {
  await downloadFile(
    `/students/${studentId}/transcripts/${level}`,
    TRANSCRIPT_MIME[format],
    `fiche-resultats-${studentId}-${level}.${format}`,
  )
}

/** Fiches PDF et Word des inscrits du niveau, année en cours. Un niveau entier peut prendre ~30 s. */
export async function downloadTranscriptsArchive(level: Level): Promise<void> {
  await downloadFile('/transcripts', 'application/zip', `fiches-${level}.zip`, { class: level })
}

const DECISION_LISTS_MIME = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const

export type DecisionListsFormat = keyof typeof DECISION_LISTS_MIME

/** Les listes officielles d'un niveau (admis, cumulants…), une page ou une feuille par liste. */
export async function downloadDecisionLists(level: Level, format: DecisionListsFormat): Promise<void> {
  await downloadFile('/annual-results', DECISION_LISTS_MIME[format], `resultats-${level}.${format}`, { class: level })
}
