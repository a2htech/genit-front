<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { refDebounced } from '@vueuse/core'
import { CheckIcon, PlusIcon } from '@lucide/vue'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
  ComboboxViewport,
} from '@/design-system/ui/combobox'
import { Spinner } from '@/design-system/ui/spinner'
import { studentFullName, type Student } from '@/features/student'
import { useVoluntaryStudentsQuery } from './score.queries'
import type { ExamSession } from './score.types'

const props = defineProps<{
  subjectId: number | null
  session: ExamSession
  excludedIds: number[]
}>()

const emit = defineEmits<{ add: [student: Student] }>()

const search = ref('')
const debouncedSearch = refDebounced(search, 300)
const { data: results, isFetching } = useVoluntaryStudentsQuery(
  toRef(props, 'subjectId'),
  toRef(props, 'session'),
  debouncedSearch,
)
const options = computed(() => (results.value ?? []).filter((s) => !props.excludedIds.includes(s.id)))

function onSelect(value: unknown) {
  const student = value as Student | undefined
  if (!student) return
  emit('add', student)
  search.value = ''
}
</script>

<template>
  <Combobox :model-value="null" ignore-filter by="id" @update:model-value="onSelect">
    <ComboboxAnchor as-child>
      <ComboboxTrigger as-child>
        <button
          type="button"
          class="flex w-full items-center gap-2 py-1 font-semibold text-muted-foreground hover:text-foreground"
        >
          <PlusIcon class="size-4" />
          {{
            session === 'normale' ? 'Ajouter un étudiant qui repasse la matière' : 'Ajouter un étudiant au rattrapage'
          }}
        </button>
      </ComboboxTrigger>
    </ComboboxAnchor>
    <ComboboxList align="start" class="w-75">
      <ComboboxInput v-model="search" placeholder="Nom de l'étudiant…" />
      <ComboboxViewport>
        <ComboboxEmpty>
          <Spinner v-if="isFetching" class="size-4" />
          <span v-else>Aucun étudiant trouvé.</span>
        </ComboboxEmpty>
        <ComboboxItem v-for="s in options" :key="s.id" :value="s">
          {{ studentFullName(s) }}
          <ComboboxItemIndicator><CheckIcon /></ComboboxItemIndicator>
        </ComboboxItem>
      </ComboboxViewport>
    </ComboboxList>
  </Combobox>
</template>
