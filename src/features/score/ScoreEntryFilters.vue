<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDownIcon } from '@lucide/vue'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxViewport,
} from '@/design-system/ui/combobox'
import { Skeleton } from '@/design-system/ui/skeleton'
import type { Subject, TeachingUnit } from '@/features/teaching-unit'
import { formatSubjectName } from '@/shared/utils/format'
import { progressState, type ExamSession, type SessionProgress } from './score.types'
import SessionToggle from './SessionToggle.vue'

const props = defineProps<{
  units: TeachingUnit[]
  progress: Map<number, SessionProgress>
  pending: boolean
}>()

const subjectId = defineModel<number | null>('subjectId', { required: true })
const session = defineModel<ExamSession>('session', { required: true })

const currentSubject = computed(
  () => props.units.flatMap((u) => u.subjects).find((s) => s.id === subjectId.value) ?? null,
)

/** Une matière encore à saisir montre son compte, les autres un simple mot. */
function progressLabel(subject: Subject): { text: string; isOpen: boolean } | null {
  const progress = props.progress.get(subject.id)
  if (!progress) return null
  const state = progressState(progress)
  if (state === 'complete') return { text: '✓ complète', isOpen: false }
  if (state === 'empty') return { text: 'personne', isOpen: false }
  return { text: `${progress.entered}/${progress.expected}`, isOpen: true }
}
</script>

<template>
  <div class="flex min-h-20 flex-wrap items-center gap-x-6 gap-y-2.5 border-b-2 border-border py-3.5 lg:pl-6">
    <div class="min-w-0 flex-[1_1_15rem]">
      <Skeleton v-if="pending" class="h-9 max-w-80" />
      <Combobox
        v-else
        :model-value="currentSubject"
        by="id"
        @update:model-value="(v) => (subjectId = (v as Subject | null)?.id ?? null)"
      >
        <ComboboxAnchor as-child>
          <ComboboxTrigger as-child>
            <button
              type="button"
              role="combobox"
              aria-label="Matière"
              class="flex min-h-11 items-center gap-2.5 text-left font-heading text-[1.75rem] leading-tight font-medium tracking-[-0.045em] decoration-2 underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-4xl"
            >
              {{ currentSubject ? formatSubjectName(currentSubject.name) : 'Sélectionner une matière' }}
              <ChevronDownIcon class="size-6 shrink-0" aria-hidden="true" />
            </button>
          </ComboboxTrigger>
        </ComboboxAnchor>
        <ComboboxList align="start" class="max-h-100 w-104 max-w-[calc(100vw-2rem)]">
          <ComboboxInput placeholder="Rechercher une matière…" />
          <ComboboxViewport class="max-h-88">
            <ComboboxEmpty>Aucune matière trouvée.</ComboboxEmpty>
            <ComboboxGroup v-for="unit in units" :key="unit.id" :heading="`${unit.code} — ${unit.name}`">
              <ComboboxItem
                v-for="s in unit.subjects"
                :key="s.id"
                :value="s"
                :text-value="s.name"
                class="gap-4 pr-2.5 data-[state=checked]:font-bold"
              >
                <span class="min-w-0 flex-1">{{ formatSubjectName(s.name) }}</span>
                <span
                  v-if="progressLabel(s)"
                  class="shrink-0 text-sm tabular-nums"
                  :class="progressLabel(s)?.isOpen ? 'font-bold' : 'font-medium text-muted-foreground'"
                >
                  {{ progressLabel(s)?.text }}
                </span>
              </ComboboxItem>
            </ComboboxGroup>
          </ComboboxViewport>
        </ComboboxList>
      </Combobox>
    </div>
    <SessionToggle v-model="session" />
  </div>
</template>
