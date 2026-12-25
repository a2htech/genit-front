import type { Level } from '@/features/academic-year'

export type ExamSession = 'normale' | 'rattrapage'

/** Code numérique attendu en écriture (InsertScoresBySubjectRequest/UpdateScoreRequest) ; la lecture renvoie le libellé. */
export const SESSION_CODE: Record<ExamSession, '1' | '2'> = {
  normale: '1',
  rattrapage: '2',
}

export interface Score {
  id: number
  subject_id: number
  student_id: number
  session: ExamSession
  class_year: number
  score: number | null
  original: number | null
  created_at: string | null
  updated_at: string | null
}

/** Sans `original` (absence, données anciennes), une note n'est jamais signalée comme délibérée. */
export function isDeliberated(note: Pick<Score, 'score' | 'original'>): boolean {
  return note.original !== null && note.score !== note.original
}

/** Seul le rattrapage se délibère ; le bulletin n'expose pas son id, on le retrouve par étudiant et matière. */
export interface DeliberationTarget {
  studentId: number
  subjectId: number
  subjectName: string
}

export interface SubjectEligibleStudent {
  id: string
  first_name: string
  last_name: string
  class: Level
  cohort_year: number | null
  /** Matière acquise une année précédente : la repasser est volontaire, une note vide n'est pas un manque. */
  acquired_before: boolean
  score: Score | null
}

export interface SubjectEligibleStudents {
  regularSession: SubjectEligibleStudent[]
  retakeSession: SubjectEligibleStudent[]
}

/** `entered` compte les absents, `absent` les isole. */
export interface SessionProgress {
  expected: number
  entered: number
  absent: number
}

export interface SubjectScoreProgress {
  subject_id: number
  name: string
  class: Level
  regularSession: SessionProgress
  retakeSession: SessionProgress
}

/** `empty` : personne n'est attendu, le cas courant d'un rattrapage sans échec. */
export type ProgressState = 'none' | 'partial' | 'complete' | 'empty'

export function progressState({ expected, entered }: SessionProgress): ProgressState {
  if (expected === 0) return 'empty'
  if (entered === 0) return 'none'
  return entered < expected ? 'partial' : 'complete'
}

/** Ce qu'il reste à saisir : les matières sans aucune note, puis les incomplètes. */
export function leftToGrade<T>(items: T[], stateOf: (item: T) => ProgressState | undefined): T[] {
  return (['none', 'partial'] as const).flatMap((state) => items.filter((item) => stateOf(item) === state))
}

/** Une matière vue dans une session, avec ce qui y est déjà noté. */
export interface ScoreTask {
  id: number
  session: ExamSession
  level: Level
  name: string
  counts: SessionProgress
  state: ProgressState
}

export function sessionProgress(progress: SubjectScoreProgress, session: ExamSession): SessionProgress {
  return session === 'normale' ? progress.regularSession : progress.retakeSession
}
