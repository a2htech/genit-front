import { type MaybeRefOrGetter, type Ref, computed, toValue } from 'vue'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { usePermissions } from '@/features/auth'
import { formatSubjectName } from '@/shared/utils/format'
import {
  deleteScore,
  deliberateScore,
  fetchCurrentYearRetakeScore,
  fetchEligibleStudents,
  fetchRetakeEligibleStudents,
  fetchScoreProgress,
  storeScoresForSubject,
  updateScore,
  type StoreScoresPayload,
} from './score.api'
import {
  progressState,
  sessionProgress,
  type DeliberationTarget,
  type ExamSession,
  type ProgressState,
  type ScoreTask,
} from './score.types'

function eligibleStudentsKey(subjectId: number | null) {
  return ['subjects', subjectId, 'eligible-students'] as const
}

export function useEligibleStudentsQuery(subjectId: Ref<number | null>) {
  return useQuery({
    queryKey: computed(() => eligibleStudentsKey(subjectId.value)),
    queryFn: () => fetchEligibleStudents(subjectId.value!),
    enabled: computed(() => subjectId.value !== null),
  })
}

export function useRetakeEligibleStudentsQuery(subjectId: Ref<number | null>, name: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ['subjects', subjectId.value, 'retake-eligible-students', name.value] as const),
    queryFn: () => fetchRetakeEligibleStudents(subjectId.value!, name.value),
    enabled: computed(() => subjectId.value !== null),
    placeholderData: keepPreviousData,
  })
}

const scoreProgressKey = ['scores', 'progress'] as const

/** Relu à l'ouverture d'une page : une inscription ou la saisie d'un collègue le change aussi.
 *  Trois secondes de répit, sinon le menu et la page le demandent deux fois au chargement. */
export function useScoreProgressQuery(options: { enabled?: Ref<boolean>; staleTime?: number } = {}) {
  return useQuery({ queryKey: scoreProgressKey, queryFn: fetchScoreProgress, staleTime: 3000, ...options })
}

/** Toutes les matières, tous niveaux : vide pour qui ne note que les siennes. */
export function useScoreTasks(session: MaybeRefOrGetter<ExamSession>, options: { staleTime?: number } = {}) {
  const { can } = usePermissions()
  const enabled = computed(() => can('scores.manage-all'))
  const { data, isPending } = useScoreProgressQuery({ ...options, enabled })
  // La page de saisie remplit le même cache, pour un enseignant aussi.
  const progress = computed(() => (enabled.value && data.value) || [])

  const subjects = computed<ScoreTask[]>(() =>
    progress.value.map((subject) => {
      const counts = sessionProgress(subject, toValue(session))
      return {
        id: subject.subject_id,
        session: toValue(session),
        level: subject.class,
        name: formatSubjectName(subject.name),
        counts,
        state: progressState(counts),
      }
    }),
  )
  const inState = (state: ProgressState) => subjects.value.filter((s) => s.state === state)
  /** Ce qu'il reste à saisir : les matières sans aucune note, puis les incomplètes. */
  const tasks = computed(() => [...inState('none'), ...inState('partial')])

  return { tasks, isPending }
}

/** Une note modifiée change la liste de la matière et l'avancement affiché partout. */
function useInvalidateScores() {
  const queryClient = useQueryClient()
  return (subjectId: number | null) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: eligibleStudentsKey(subjectId) }),
      queryClient.invalidateQueries({ queryKey: scoreProgressKey }),
    ])
}

export interface SaveScoresPayload {
  create: StoreScoresPayload | null
  update: { id: number; score: number | null }[]
}

/** Créations et corrections dans une seule mutation : un seul rafraîchissement à la fin, sans clignotement. */
export function useSaveScoresMutation(subjectId: Ref<number | null>) {
  const invalidate = useInvalidateScores()
  return useMutation({
    mutationFn: ({ create, update }: SaveScoresPayload) =>
      Promise.all([
        ...(create ? [storeScoresForSubject(create)] : []),
        ...update.map(({ id, score }) => updateScore(id, score)),
      ]),
    onSuccess: () => invalidate(subjectId.value),
  })
}

export function useDeleteScoreMutation(subjectId: Ref<number | null>) {
  const invalidate = useInvalidateScores()
  return useMutation({
    mutationFn: (id: number) => deleteScore(id),
    onSuccess: () => invalidate(subjectId.value),
  })
}

const currentYearRetakeScoreKey = ['scores', 'current-year-retake'] as const

export function useCurrentYearRetakeScoreQuery(target: Ref<DeliberationTarget | null>) {
  return useQuery({
    queryKey: computed(() => [...currentYearRetakeScoreKey, target.value?.studentId, target.value?.subjectId] as const),
    queryFn: () => fetchCurrentYearRetakeScore(target.value!.studentId, target.value!.subjectId),
    enabled: computed(() => target.value !== null),
  })
}

export function useDeliberateScoreMutation() {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateScores()
  return useMutation({
    mutationFn: ({ id, score }: { id: number; score: number }) => deliberateScore(id, score),
    onSuccess: (score) => {
      queryClient.invalidateQueries({ queryKey: currentYearRetakeScoreKey })
      invalidate(score.subject_id)
    },
  })
}
