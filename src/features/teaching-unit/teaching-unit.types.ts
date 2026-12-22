import type { Level } from '@/features/academic-year'

export interface Subject {
  id: number
  name: string
  credit: number
  hourly_vol: number
  teaching_unit_id: number
  /** `clerk_id` de l'enseignant affecté, comparable à celui de `GET /me`. */
  user_id: string | null
  /** Nom lu dans Clerk par le back ; champs `null` si Clerk n'a pas répondu. */
  teacher: { first_name: string | null; last_name: string | null } | null
  /** Années de fin (2026 = 2025-2026), bornes comprises ; `null` = pas de borne. */
  first_year: number | null
  last_year: number | null
  created_at: string | null
  updated_at: string | null
}

export interface TeachingUnit {
  id: number
  name: string
  code: string
  semester: number
  class: Level
  created_at: string | null
  updated_at: string | null
  subjects: Subject[]
}

/** `GET /subjects/{id}` : la matière, son UE et toutes les matières de cette UE (elle comprise). */
export interface SubjectDetail extends Subject {
  teaching_unit: TeachingUnit
}

export interface SubjectFormValues {
  name: string
  credit: number
  hourly_vol: number
  teaching_unit_id: number
}

export type SubjectUpdatePayload = Partial<SubjectFormValues>

export function teacherLabel({ teacher }: Subject): string {
  if (!teacher) return 'Aucun enseignant'
  return `${teacher.first_name ?? ''} ${teacher.last_name ?? ''}`.trim() || 'Enseignant inconnu'
}

/** Retirée du programme avant l'année `year` : borne `last_year` de `Subject::scopeTaughtIn` côté back. */
export function isRetiredIn(subject: Pick<Subject, 'last_year'>, year: number): boolean {
  return subject.last_year !== null && subject.last_year < year
}

/** SemesterEnum::allowedSemesters côté back : le semestre est numéroté sur tout le cursus (1..10), pas juste S1/S2. */
export function semestersForLevel(level: Level): [number, number] {
  switch (level) {
    case 'L1':
      return [1, 2]
    case 'L2':
      return [3, 4]
    case 'L3':
      return [5, 6]
    case 'M1':
      return [7, 8]
    case 'M2':
      return [9, 10]
  }
}
