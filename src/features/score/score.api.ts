import { isAxiosError } from 'axios'
import { apiClient } from '@/shared/api/client'
import { downloadFile } from '@/shared/api/download'
import type { Level } from '@/features/academic-year'
import type { Student } from '@/features/student'
import {
  SESSION_CODE,
  type ExamSession,
  type Score,
  type SubjectEligibleStudents,
  type SubjectScoreProgress,
} from './score.types'

export async function fetchEligibleStudents(subjectId: number): Promise<SubjectEligibleStudents> {
  const { data } = await apiClient.get<{ data: SubjectEligibleStudents }>(`/subjects/${subjectId}/eligible-students`)
  return data.data
}

/** Ceux qui ont déjà la matière et peuvent la repasser par choix dans cette session. */
export async function fetchVoluntaryStudents(
  subjectId: number,
  session: ExamSession,
  name: string,
): Promise<Student[]> {
  const route = session === 'normale' ? 'regular-eligible-students' : 'retake-eligible-students'
  const { data } = await apiClient.get<{ data: Student[] }>(`/subjects/${subjectId}/${route}`, {
    params: name ? { name } : undefined,
  })
  return data.data
}

export interface StoreScoresPayload {
  subjectId: number
  session: ExamSession
  classYear: number
  scores: { student_id: number; score: number | null }[]
}

export async function storeScoresForSubject(payload: StoreScoresPayload): Promise<Score[]> {
  const { data } = await apiClient.post<{ data: Score[] }>(`/subjects/${payload.subjectId}/scores`, {
    subject_id: payload.subjectId,
    session: SESSION_CODE[payload.session],
    class_year: payload.classYear,
    scores: payload.scores,
  })
  return data.data
}

export async function updateScore(id: number, score: number | null): Promise<Score> {
  const { data } = await apiClient.patch<{ data: Score }>(`/scores/${id}`, { score })
  return data.data
}

export async function deleteScore(id: number): Promise<void> {
  await apiClient.delete(`/scores/${id}`)
}

/** Année courante seulement : 404 = pas de rattrapage cette année, donc rien à délibérer. */
export async function fetchCurrentYearRetakeScore(studentId: number, subjectId: number): Promise<Score | null> {
  try {
    const { data } = await apiClient.get<{ data: Score }>('/scores/latest', {
      params: {
        student_id: studentId,
        subject_id: subjectId,
        session: SESSION_CODE.rattrapage,
        across_all_years: 0,
      },
    })
    return data.data
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

/** Remplace `score` et laisse `original` intact ; le back recalcule le résultat de la matière. */
export async function deliberateScore(id: number, score: number): Promise<Score> {
  const { data } = await apiClient.put<{ data: Score }>(`/scores/${id}/deliberation`, { score })
  return data.data
}

/** Toutes les matières de l'année en cours, tous niveaux. */
export async function fetchScoreProgress(): Promise<SubjectScoreProgress[]> {
  const { data } = await apiClient.get<{ data: SubjectScoreProgress[] }>('/scores/progress')
  return data.data
}

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

/** Notes SN et SR du niveau, année en cours, ou d'une seule de ses matières ; cumulants en fin de feuille. */
export async function downloadScoreSheet(level: Level, subjectId?: number): Promise<void> {
  const params: Record<string, string> = { class: level }
  if (subjectId) params.subject_id = String(subjectId)
  await downloadFile('/scores/sheet', XLSX_MIME, `notes-${level}.xlsx`, params)
}
