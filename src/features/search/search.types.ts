import type { Student } from '@/features/student'
import type { Subject, TeachingUnit } from '@/features/teaching-unit'

/** SearchRequest côté back : en dessous, l'appel répond 422. */
export const MIN_SEARCH_LENGTH = 2

/** L'UE d'une matière trouvée arrive sans ses matières. */
export interface SubjectHit extends Subject {
  teaching_unit: Omit<TeachingUnit, 'subjects'>
}

/** Étudiants de toutes années, archivés en dernier ; 8 au plus par liste, vide sans la permission. */
export interface SearchResults {
  students: Student[]
  subjects: SubjectHit[]
}
