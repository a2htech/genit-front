import { isAxiosError } from 'axios'
import { apiClient } from '@/shared/api/client'
import { downloadFile } from '@/shared/api/download'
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

/** `pastYear` absent = année en cours. Le back ne veut `class_year` que pour une année passée. */
function classParams(level: Level, pastYear?: number): Record<string, string> {
  return pastYear ? { class: level, class_year: String(pastYear) } : { class: level }
}

/** Sur une année passée, `failed_subjects` est la dette d'aujourd'hui, pas celle de l'année lue. */
export async function fetchAnnualResults(level: Level, pastYear?: number): Promise<AnnualResult[]> {
  const { data } = await apiClient.get<{ data: AnnualResult[] }>('/annual-results', {
    params: classParams(level, pastYear),
  })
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

/** Fiches PDF et Word du niveau. Un niveau entier peut prendre ~30 s. */
export async function downloadTranscriptsArchive(level: Level, pastYear?: number): Promise<void> {
  await downloadFile('/transcripts', 'application/zip', `fiches-${level}.zip`, classParams(level, pastYear))
}

const DECISION_LISTS_MIME = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
} as const

export type DecisionListsFormat = keyof typeof DECISION_LISTS_MIME

/** Les listes officielles d'un niveau (admis, cumulants…), une page ou une feuille par liste. */
export async function downloadDecisionLists(
  level: Level,
  format: DecisionListsFormat,
  pastYear?: number,
): Promise<void> {
  await downloadFile(
    '/annual-results',
    DECISION_LISTS_MIME[format],
    `resultats-${level}.${format}`,
    classParams(level, pastYear),
  )
}
