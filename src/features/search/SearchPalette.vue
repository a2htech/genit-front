<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { refDebounced, useEventListener } from '@vueuse/core'
import { SearchIcon } from '@lucide/vue'
import { Badge } from '@/design-system/ui/badge'
import {
  Combobox,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxViewport,
} from '@/design-system/ui/combobox'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/design-system/ui/dialog'
import { Spinner } from '@/design-system/ui/spinner'
import { useCurrentAcademicYearQuery } from '@/features/academic-year'
import { studentFullName } from '@/features/student'
import { isRetiredIn } from '@/features/teaching-unit'
import { formatAcademicYear } from '@/shared/utils/format'
import { useSearchQuery } from './search.queries'
import { MIN_SEARCH_LENGTH } from './search.types'

const router = useRouter()
const { data: currentYear } = useCurrentAcademicYearQuery()

const open = ref(false)
const term = ref('')
const { data: results, isFetching } = useSearchQuery(refDebounced(term, 250))

// La requête suit le terme avec 250 ms de retard : sous le minimum, ses résultats disparaissent tout de suite.
const hasQuery = computed(() => term.value.trim().length >= MIN_SEARCH_LENGTH)
const students = computed(() => (hasQuery.value ? (results.value?.students ?? []) : []))
const subjects = computed(() => (hasQuery.value ? (results.value?.subjects ?? []) : []))

const shortcut = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K'

useEventListener(document, 'keydown', (event: KeyboardEvent) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value = !open.value
  }
})

watch(open, (isOpen) => {
  if (!isOpen) term.value = ''
})

function openResult(target: unknown) {
  if (!target) return
  open.value = false
  router.push(target as RouteLocationRaw)
}
</script>

<template>
  <button
    type="button"
    class="flex items-center gap-2 border-2 border-border bg-card px-3 py-1.5 text-xs font-bold whitespace-nowrap text-muted-foreground shadow-brutal-sm transition-transform duration-100 hover:translate-x-0.5 hover:translate-y-0.5 hover:text-foreground hover:shadow-none"
    @click="open = true"
  >
    <SearchIcon class="size-3.5" /> Rechercher
    <kbd class="border border-border px-1 font-sans text-[10px]">{{ shortcut }}</kbd>
  </button>

  <Dialog v-model:open="open">
    <DialogContent :show-close-button="false" class="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-xl">
      <DialogTitle class="sr-only">Rechercher</DialogTitle>
      <DialogDescription class="sr-only">Un étudiant ou une matière, quel que soit son niveau.</DialogDescription>

      <!-- Liste toujours ouverte : sa fermeture (Échap, sélection) ferme la palette. -->
      <Combobox
        :open="true"
        ignore-filter
        :model-value="null"
        @update:model-value="openResult"
        @update:open="(isOpen) => isOpen || (open = false)"
      >
        <ComboboxInput v-model="term" placeholder="Nom d'un étudiant ou d'une matière…" />
        <ComboboxList position="inline" class="max-h-none w-full border-0 shadow-none">
          <ComboboxViewport class="max-h-[60vh]">
            <ComboboxEmpty>
              <Spinner v-if="hasQuery && isFetching" class="size-4" />
              <span v-else-if="hasQuery">Aucun étudiant ni matière trouvé.</span>
              <span v-else>Tapez au moins {{ MIN_SEARCH_LENGTH }} lettres d'un nom.</span>
            </ComboboxEmpty>

            <ComboboxGroup v-if="students.length > 0" heading="Étudiants">
              <ComboboxItem
                v-for="s in students"
                :key="`student-${s.id}`"
                :value="{ name: 'student-detail', params: { studentId: s.id } }"
              >
                <span class="flex-1 font-bold">{{ studentFullName(s) }}</span>
                <Badge v-if="s.archived">Archivé(e)</Badge>
                <span class="text-xs text-muted-foreground">
                  {{ s.class }} · {{ formatAcademicYear(s.class_year) }}
                </span>
              </ComboboxItem>
            </ComboboxGroup>

            <ComboboxGroup v-if="subjects.length > 0" heading="Matières">
              <ComboboxItem
                v-for="s in subjects"
                :key="`subject-${s.id}`"
                :value="{ name: 'subject-detail', params: { subjectId: s.id } }"
              >
                <span class="flex-1 font-bold">{{ s.name }}</span>
                <Badge v-if="currentYear && isRetiredIn(s, currentYear.year)" variant="warning">Plus enseignée</Badge>
                <span class="text-xs text-muted-foreground">
                  {{ s.teaching_unit.class }} · S{{ s.teaching_unit.semester }} · {{ s.teaching_unit.code }}
                </span>
              </ComboboxItem>
            </ComboboxGroup>
          </ComboboxViewport>
        </ComboboxList>
      </Combobox>
    </DialogContent>
  </Dialog>
</template>
