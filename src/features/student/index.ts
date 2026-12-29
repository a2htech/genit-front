export { studentRoutes } from './student.routes'
export { default as StudentFormModal } from './StudentFormModal.vue'
export { useDeleteStudentMutation, useFilteredStudents, useStudentQuery, useStudentsQuery } from './student.queries'
export {
  ACADEMIC_STATUS_CODES,
  ACADEMIC_STATUS_LABELS,
  ACADEMIC_STATUS_VARIANTS,
  DEFAULT_STUDENT_SORT,
  SEX_LABELS,
  STUDENT_STATE_LABELS,
  isStudentSortKey,
  matchesStudent,
  studentFullName,
} from './student.types'
export type { AcademicStatusCode, AnnualResult, Student, StudentDetail, StudentSort } from './student.types'
