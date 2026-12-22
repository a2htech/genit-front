import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useContextStore, type Level } from '@/features/academic-year'
import { createSubject, deleteSubject, fetchSubject, fetchTeachingUnits, updateSubject } from './teaching-unit.api'
import type { SubjectFormValues, SubjectUpdatePayload } from './teaching-unit.types'

/** Préfixe commun à tous les niveaux, pour invalider le programme en entier. */
export const allTeachingUnitsKey = ['teaching-units'] as const

function teachingUnitsKey(level: string | null) {
  return [...allTeachingUnitsKey, level] as const
}

/** Sans niveau, celui consulté dans l'en-tête. */
export function useTeachingUnitsQuery(levelSource?: MaybeRefOrGetter<Level>) {
  const context = useContextStore()
  const level = computed(() => (levelSource ? toValue(levelSource) : context.level))
  return useQuery({
    queryKey: computed(() => teachingUnitsKey(level.value)),
    queryFn: () => fetchTeachingUnits(level.value!),
    enabled: computed(() => level.value !== null),
  })
}

const allSubjectsKey = ['subject'] as const

export function useSubjectQuery(id: Ref<number | null>) {
  return useQuery({
    queryKey: computed(() => [...allSubjectsKey, id.value] as const),
    queryFn: () => fetchSubject(id.value!),
    enabled: computed(() => id.value !== null),
    retry: false,
  })
}

/** Une fiche matière liste aussi ses voisines d'UE : toutes sont périmées. */
function useInvalidateTeachingUnits() {
  const context = useContextStore()
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: teachingUnitsKey(context.level) })
    queryClient.invalidateQueries({ queryKey: allSubjectsKey })
  }
}

export function useCreateSubjectMutation() {
  const invalidate = useInvalidateTeachingUnits()
  return useMutation({
    mutationFn: (payload: SubjectFormValues) => createSubject(payload),
    onSuccess: invalidate,
  })
}

export function useUpdateSubjectMutation() {
  const invalidate = useInvalidateTeachingUnits()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: SubjectUpdatePayload }) => updateSubject(id, payload),
    onSuccess: invalidate,
  })
}

export function useDeleteSubjectMutation() {
  const invalidate = useInvalidateTeachingUnits()
  return useMutation({
    mutationFn: (id: number) => deleteSubject(id),
    onSuccess: invalidate,
  })
}
