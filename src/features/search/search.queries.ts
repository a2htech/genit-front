import { computed, type Ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { search } from './search.api'
import { MIN_SEARCH_LENGTH } from './search.types'

/** Ni cache ni `keepPreviousData` : la liste repasse par vide à chaque terme, seul moment où la combobox
 *  surligne le 1er résultat (Entrée l'ouvre). Les résultats restent aussi à jour. */
export function useSearchQuery(term: Ref<string>) {
  const q = computed(() => term.value.trim())
  return useQuery({
    queryKey: computed(() => ['search', q.value] as const),
    queryFn: () => search(q.value),
    enabled: computed(() => q.value.length >= MIN_SEARCH_LENGTH),
    gcTime: 0,
  })
}
