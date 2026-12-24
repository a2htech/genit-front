import { type Ref, computed } from 'vue'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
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
import type { DeliberationTarget } from './score.types'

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

/** Toujours relu à l'ouverture d'une page : une inscription ou la saisie d'un collègue le change aussi. */
export function useScoreProgressQuery() {
  return useQuery({ queryKey: scoreProgressKey, queryFn: fetchScoreProgress, staleTime: 0 })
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
