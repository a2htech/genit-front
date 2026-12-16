import type { Level } from '@/features/academic-year'
import type { AcademicStatusCode } from '@/features/student'

/** AcademicStatusEnum::label() côté back (P/C/R/T résolus en toutes lettres). */
export type AcademicStatusLabel = 'PASSED' | 'CONDITIONAL' | 'FAILED' | 'COMPLETED'

/** Recopie AcademicStatusEnum::frenchLabel(), qui sert à l'export PDF : le bulletin à l'écran
 *  doit dire mot pour mot ce que son PDF imprime. */
export const STATUS_LABEL_FR: Record<AcademicStatusLabel, string> = {
  PASSED: 'Admis(e)',
  CONDITIONAL: 'Sous réserve',
  FAILED: 'Refusé(e)',
  COMPLETED: 'Diplômé(e)',
}

export type Mention = 'NV' | 'VP' | 'VAB' | 'VB' | 'VTB'

export const MENTION_LABEL_FR: Record<Mention, string> = {
  NV: 'Non Validé',
  VP: 'Validé Passable',
  VAB: 'Validé Assez Bien',
  VB: 'Validé Bien',
  VTB: 'Validé Très Bien',
}

/** `score` null : aucune note si `absent` est faux, ABS (note enregistrée à vide) sinon. */
export interface TranscriptScore {
  score: number | null
  original: number | null
  absent: boolean
}

export interface TranscriptSubject {
  id: number
  name: string
  hourlyVolume: number
  credits: number
  coefficient: number
  regularSession: TranscriptScore
  retakeSession: TranscriptScore
}

export interface TranscriptSessionResult {
  unitAverage: number
  creditsEarned: number
  mention: Mention
}

export interface TranscriptTeachingUnit {
  code: string
  name: string
  credits: number
  subjects: TranscriptSubject[]
  regularSession: TranscriptSessionResult
  retakeSession: TranscriptSessionResult
}

export interface TranscriptSemesterSummary {
  creditsValidated: string
  status: AcademicStatusLabel
}

export interface TranscriptSemester {
  number: number
  teachingUnits: TranscriptTeachingUnit[]
  result: { regularSession: TranscriptSemesterSummary; retakeSession: TranscriptSemesterSummary }
}

export interface TranscriptStudent {
  id: number
  nine: string | null
  firstName: string
  lastName: string | null
  sex: string | null
  birthday: string | null
  birthplace: string | null
  class: Level
}

export interface TranscriptInstitution {
  name: string
  domain: string
  faculty: string
  program: string
  programCode: string
}

export interface Transcript {
  student: TranscriptStudent
  /** Année de présence (année de fin) : courante au niveau courant, dernière notée sur un niveau passé. */
  academicYear: number | null
  institution: TranscriptInstitution
  semesters: TranscriptSemester[]
  annualResult: AcademicStatusLabel
  cumulExpired: boolean
}

export interface FailedSubject {
  id: number
  name: string
}

/** Décision annuelle (P/C/R/T) déjà calculée et persistée pour un étudiant, telle que listée par classe. */
export interface AnnualResult {
  id: number
  student_id: number
  class: string
  class_year: number
  status: AcademicStatusCode
  /** La dette de l'année précédente n'a pas été rattrapée à temps (cumul expiré). */
  expired: boolean
  failed_subjects: FailedSubject[]
}

/** AcademicStatusEnum::allowsCumul()/isTerminal() côté back : pas de cumul en L3/M2, seul M2 est terminal. */
export function isDecisionApplicable(status: AcademicStatusCode, level: Level): boolean {
  if (status === 'P') return level !== 'M2'
  if (status === 'C') return level !== 'L3' && level !== 'M2'
  if (status === 'T') return level === 'M2'
  return true
}

/** Nombre de décisions par statut, pour une classe, sur l'année courante. Les exclus sont
 *  comptés dans `expired`, jamais dans R. */
export type DecisionCounts = Record<AcademicStatusCode | 'expired', number>

export type AnnualResultsSummary = Record<Level, DecisionCounts>
