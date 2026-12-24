<script setup lang="ts">
import { computed } from 'vue'
import { ChevronDownIcon } from '@lucide/vue'
import { Button } from '@/design-system/ui/button'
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
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import type { Subject, TeachingUnit } from '@/features/teaching-unit'
import { formatSubjectName } from '@/shared/utils/format'
import { progressState, type ExamSession, type SessionProgress } from './score.types'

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

function onSessionChange(value: unknown) {
  if (!value) return
  session.value = value as ExamSession
}
</script>

<template>
  <div class="mb-5.5 flex flex-wrap gap-x-5 gap-y-4">
    <div class="min-w-0 flex-[1_1_320px]">
      <div class="mb-1.5 text-xs font-bold tracking-wide uppercase">Matière</div>
      <Skeleton v-if="pending" class="h-12 w-full" />
      <Combobox
        v-else
        :model-value="currentSubject"
        by="id"
        @update:model-value="(v) => (subjectId = (v as Subject | null)?.id ?? null)"
      >
        <ComboboxAnchor as-child>
          <ComboboxTrigger as-child>
            <Button
              variant="outline"
              emphasis="compact"
              role="combobox"
              class="h-auto min-h-12 w-full justify-between gap-3 bg-card px-4 py-2 text-left text-base font-bold whitespace-normal"
            >
              {{ currentSubject ? formatSubjectName(currentSubject.name) : 'Sélectionner une matière' }}
              <ChevronDownIcon class="size-4 shrink-0 opacity-50" />
            </Button>
          </ComboboxTrigger>
        </ComboboxAnchor>
        <ComboboxList align="start" class="max-h-100 w-(--reka-combobox-trigger-width) min-w-75">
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
                  class="shrink-0 text-xs tabular-nums"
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
    <div>
      <div class="mb-1.5 text-xs font-bold tracking-wide uppercase">Session</div>
      <ToggleGroup
        :model-value="session"
        type="single"
        variant="outline"
        size="lg"
        @update:model-value="onSessionChange"
      >
        <ToggleGroupItem value="normale">Normale</ToggleGroupItem>
        <ToggleGroupItem value="rattrapage">Rattrapage</ToggleGroupItem>
      </ToggleGroup>
    </div>
  </div>
</template>
