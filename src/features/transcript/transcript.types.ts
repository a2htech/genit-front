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

/** DecisionListEnum côté back : les listes officielles où paraissent les décisions d'une classe. */
export type DecisionList = 'admitted' | 'cumulants' | 'repeaters' | 'not_reenrolled'

export function decisionListOf(result: AnnualResult): DecisionList {
  if (result.expired) return 'not_reenrolled'
  if (result.status === 'C') return 'cumulants'
  if (result.status === 'R') return 'repeaters'
  return 'admitted'
}

/** Pas de cumul en fin de cycle, donc pas de liste des cumulants en L3 ni en M2. */
export function decisionListsFor(level: Level): DecisionList[] {
  const lists: DecisionList[] = ['admitted', 'cumulants', 'repeaters', 'not_reenrolled']
  return lists.filter((list) => list !== 'cumulants' || isDecisionApplicable('C', level))
}

const DECISION_LIST_LABELS: Record<DecisionList, string> = {
  admitted: 'Admis',
  cumulants: 'Cumulants',
  repeaters: 'Redoublants',
  not_reenrolled: 'Non autorisés à se réinscrire',
}

const DIPLOMA_LABELS: Partial<Record<Level, string>> = { L3: 'Licence acquise', M2: 'Master acquis' }

/** Mot pour mot DecisionListEnum::label() : la page dit ce que le fichier exporté imprime. */
export function decisionListLabel(list: DecisionList, level: Level): string {
  return (list === 'admitted' && DIPLOMA_LABELS[level]) || DECISION_LIST_LABELS[list]
}

/** Nombre de décisions par statut, pour une classe, sur l'année courante. Les exclus sont
 *  comptés dans `expired`, jamais dans R. */
export type DecisionCounts = Record<AcademicStatusCode | 'expired', number>

export type AnnualResultsSummary = Record<Level, DecisionCounts>
