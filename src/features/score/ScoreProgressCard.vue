<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Card } from '@/design-system/ui/card'
import { Skeleton } from '@/design-system/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/design-system/ui/tooltip'
import { LEVELS, useContextStore, type Level } from '@/features/academic-year'
import { formatSubjectName } from '@/shared/utils/format'
import { useScoreProgressQuery } from './score.queries'
import { progressState, sessionProgress, type ExamSession, type ProgressState } from './score.types'

const router = useRouter()
const context = useContextStore()
const { data: progress, isPending } = useScoreProgressQuery()
const session = ref<ExamSession>('normale')

const STATES: Record<ProgressState, { label: string; plural: string; class: string }> = {
  none: { label: 'sans note', plural: 'sans note', class: 'border-border bg-destructive' },
  partial: { label: 'incomplète', plural: 'incomplètes', class: 'border-border bg-warning' },
  complete: { label: 'complète', plural: 'complètes', class: 'border-primary/40 bg-primary/15' },
  empty: { label: 'sans rattrapage', plural: 'sans rattrapage', class: 'border-dashed border-border/30' },
}

const cells = computed(() =>
  (progress.value ?? []).map((subject) => {
    const counts = sessionProgress(subject, session.value)
    const state = progressState(counts)
    const count = state === 'partial' ? ` (${counts.entered}/${counts.expected})` : ''
    return {
      id: subject.subject_id,
      level: subject.class,
      state,
      name: formatSubjectName(subject.name),
      status: `${STATES[state].label}${count}`,
    }
  }),
)

const rows = computed(() =>
  LEVELS.map(({ value: level }) => ({ level, cells: cells.value.filter((c) => c.level === level) })),
)

const legend = computed(() =>
  (Object.keys(STATES) as ProgressState[])
    .map((state) => ({ state, count: cells.value.filter((c) => c.state === state).length }))
    .filter(({ count }) => count > 0),
)

/** La saisie suit le niveau de l'en-tête : il change avec la matière ouverte. */
function open(level: Level, subjectId: number) {
  context.setLevel(level)
  router.push({ name: 'scores', query: { subject: subjectId, session: session.value } })
}
</script>

<template>
  <Card class="px-5">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <div class="font-heading text-lg font-extrabold">Avancement des notes</div>
        <div class="text-sm text-muted-foreground">Un carré par matière, cliquez pour l'ouvrir.</div>
      </div>
      <ToggleGroup
        :model-value="session"
        type="single"
        variant="outline"
        size="sm"
        aria-label="Session"
        @update:model-value="(v) => v && (session = v as ExamSession)"
      >
        <ToggleGroupItem value="normale">Normale</ToggleGroupItem>
        <ToggleGroupItem value="rattrapage">Rattrapage</ToggleGroupItem>
      </ToggleGroup>
    </div>

    <Skeleton v-if="isPending" class="h-31 w-full" />
    <template v-else>
      <!-- Sans survol de la bulle : elle masquerait les carrés voisins. -->
      <TooltipProvider disable-hoverable-content>
        <div class="flex flex-col gap-1.5">
          <div v-for="row in rows" :key="row.level" class="flex items-start gap-3">
            <span class="w-6 shrink-0 font-heading text-sm leading-5 font-extrabold">{{ row.level }}</span>
            <ul class="flex flex-wrap gap-1">
              <li v-for="cell in row.cells" :key="cell.id" class="flex">
                <Tooltip>
                  <TooltipTrigger as-child>
                    <button
                      type="button"
                      class="size-5 border-2 outline-none hover:ring-2 hover:ring-foreground focus-visible:ring-3 focus-visible:ring-ring"
                      :class="STATES[cell.state].class"
                      :aria-label="`${cell.name} : ${cell.status}`"
                      @click="open(row.level, cell.id)"
                    />
                  </TooltipTrigger>
                  <TooltipContent :side-offset="6" class="flex-col items-start gap-0">
                    <span class="text-sm font-bold">{{ cell.name }}</span>
                    <span>{{ cell.status }}</span>
                  </TooltipContent>
                </Tooltip>
              </li>
            </ul>
          </div>
        </div>
      </TooltipProvider>
      <ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
        <li v-for="{ state, count } in legend" :key="state" class="flex items-center gap-1.5">
          <span class="size-3 border-2" :class="STATES[state].class" aria-hidden="true" />
          {{ count }} {{ count > 1 ? STATES[state].plural : STATES[state].label }}
        </li>
      </ul>
    </template>
  </Card>
</template>
