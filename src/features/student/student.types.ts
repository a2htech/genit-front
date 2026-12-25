import type { StatusVariant } from '@/design-system/ui/badge'
import type { Level } from '@/features/academic-year'

export type Sex = 'M' | 'F'

export const SEX_LABELS: Record<Sex, string> = {
  M: 'Masculin',
  F: 'Féminin',
}

/** P/C/R/T calculé côté back (AcademicStatusEnum) : Passant/Cumul/Refus/Terminé. */
export type AcademicStatusCode = 'P' | 'C' | 'R' | 'T'

export const ACADEMIC_STATUS_CODES: AcademicStatusCode[] = ['P', 'C', 'R', 'T']

export const ACADEMIC_STATUS_VARIANTS: Record<AcademicStatusCode, StatusVariant> = {
  P: 'success',
  C: 'warning',
  R: 'failure',
  T: 'neutral',
}

/** Le même code dit comme une décision annuelle : Résultats, Dashboard, bascule d'année. */
export const ACADEMIC_STATUS_LABELS: Record<AcademicStatusCode, string> = {
  P: 'Admis(e)',
  C: 'Sous réserve',
  R: 'Refusé(e)',
  T: 'Terminé',
}

/** Le même code dit comme la situation de l'étudiant dans son cursus : fiche étudiant.
 *  T n'y apparaît jamais (AcademicStatusEnum::states() l'exclut), mais complète le Record. */
export const STUDENT_STATE_LABELS: Record<AcademicStatusCode, string> = {
  P: 'Passant(e)',
  C: 'Cumulant(e)',
  R: 'Redoublant(e)',
  T: 'Diplômé(e)',
}

export interface Student {
  id: number
  first_name: string
  last_name: string | null
  sex: Sex
  birthday: string
  birthplace: string | null
  address: string | null
  phone: string | null
  class: Level
  class_year: number
  state: AcademicStatusCode
  expired: boolean
  registered: boolean
  archived: boolean
  created_at: string | null
  updated_at: string | null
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

/** `GET /students/{id}` : archivé ou d'une autre année compris, avec une décision par année passée, non triées. */
export interface StudentDetail extends Student {
  annual_results: AnnualResult[]
}

/** Un étudiant est toujours créé en L1 ; class/class_year/state sont système, jamais saisis ici. */
export interface StudentFormValues {
  first_name: string
  last_name: string
  sex: Sex
  birthday: string
  birthplace: string
  address: string
  phone: string
}

export type StudentUpdatePayload = Partial<StudentFormValues> & { registered?: boolean }

export interface ArchivedStudentFilters {
  page: number
  name: string
  level: Level | 'all'
}

export function studentFullName(s: { first_name: string; last_name: string | null }): string {
  return `${s.first_name} ${s.last_name ?? ''}`.trim()
}

/** Mot par mot : les listes affichent « NOM Prénom », on doit pouvoir le taper dans les deux sens. */
export function matchesStudent(student: Student, search: string): boolean {
  const text = `${studentFullName(student)} ${student.id}`.toLowerCase()
  return search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export type StudentSortKey = 'id' | 'name' | 'birthday' | 'state' | 'registered'
export type SortDir = 'asc' | 'desc'

export interface StudentSort {
  key: StudentSortKey
  dir: SortDir
}

/** La liste s'ouvre sur la situation : passants, puis cumulants, puis redoublants. */
export const DEFAULT_STUDENT_SORT: StudentSort = { key: 'state', dir: 'asc' }

/** Rang métier, pas alphabétique — sinon C passerait avant P. */
const STATE_RANK: Record<AcademicStatusCode, number> = { P: 0, C: 1, R: 2, T: 3 }

const SORT_KEYS: readonly string[] = ['id', 'name', 'birthday', 'state', 'registered']

export function isStudentSortKey(value: unknown): value is StudentSortKey {
  return typeof value === 'string' && SORT_KEYS.includes(value)
}

function compare(a: Student, b: Student, key: StudentSortKey): number {
  switch (key) {
    case 'id':
      return a.id - b.id
    case 'name':
      return `${a.last_name ?? ''} ${a.first_name}`.localeCompare(`${b.last_name ?? ''} ${b.first_name}`, 'fr')
    case 'birthday':
      return a.birthday.localeCompare(b.birthday)
    case 'state':
      return STATE_RANK[a.state] - STATE_RANK[b.state]
    case 'registered':
      return Number(b.registered) - Number(a.registered)
  }
}

/** Tri stable : à égalité l'ordre d'origine (par id) tient, sinon précédent/suivant du bulletin sauterait. */
export function sortStudents(students: Student[], sort: StudentSort): Student[] {
  const factor = sort.dir === 'asc' ? 1 : -1
  return [...students].sort((a, b) => factor * compare(a, b, sort.key))
}
