<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import { ChevronRightIcon } from '@lucide/vue'
import { Progress } from '@/design-system/ui/progress'
import { Skeleton } from '@/design-system/ui/skeleton'
import { useContextStore } from '@/features/academic-year'
import type { ExamSession, ScoreTask } from './score.types'
import SessionToggle from './SessionToggle.vue'

const props = defineProps<{
  tasks: ScoreTask[]
  completeCount: number
  pending: boolean
}>()

const session = defineModel<ExamSession>('session', { required: true })

const router = useRouter()
const context = useContextStore()

/** En début d'année, toutes les matières sont à noter : la liste ne montre que le début. */
const MAX_ROWS = 12
const showsAll = ref(false)
const visibleTasks = computed(() => (showsAll.value ? props.tasks : props.tasks.slice(0, MAX_ROWS)))

const list = useTemplateRef('list')

async function showAll() {
  showsAll.value = true
  // Le bouton disparaît : sans ça, le clavier repart du haut de la page.
  await nextTick()
  list.value?.querySelectorAll('button')[MAX_ROWS]?.focus()
}

const emptyCount = computed(() => props.tasks.filter((task) => task.state === 'none').length)
const partialCount = computed(() => props.tasks.length - emptyCount.value)

/** Un bouton, pas un lien : la saisie suit le niveau du menu, que l'adresse ne porte pas. */
function openTask(task: ScoreTask) {
  context.setLevel(task.level)
  router.push({ name: 'scores', query: { subject: task.id, session: session.value } })
}
</script>

<template>
  <section aria-label="Matières à noter" class="surface">
    <header class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b-2 border-border p-4 lg:px-6">
      <p v-if="emptyCount > 0" class="flex items-center gap-2.5">
        <span class="size-4.5 border-2 border-dashed border-destructive" aria-hidden="true" />
        {{ emptyCount }} sans note
      </p>
      <p v-if="partialCount > 0" class="flex items-center gap-2.5">
        <span class="flex size-4.5 border-2 border-border" aria-hidden="true"><span class="w-3/5 bg-primary" /></span>
        {{ partialCount }} incomplète{{ partialCount > 1 ? 's' : '' }}
      </p>
      <p v-if="completeCount > 0" class="text-muted-foreground">
        {{ completeCount }} complète{{ completeCount > 1 ? 's' : '' }}
      </p>
      <SessionToggle v-model="session" class="ml-auto max-sm:order-first" />
    </header>

    <div v-if="pending" class="grid gap-3 p-4 lg:px-6">
      <Skeleton v-for="i in 6" :key="i" class="h-8" />
    </div>
    <p v-else-if="tasks.length === 0" class="px-4 py-12 text-center text-muted-foreground">
      Rien à saisir pour cette session.
    </p>
    <ul v-else ref="list">
      <li v-for="task in visibleTasks" :key="task.id" class="border-b border-border/15 last:border-b-0">
        <button
          type="button"
          class="flex min-h-12 w-full items-center gap-4 px-4 py-2 text-left ring-ring outline-none ring-inset hover:bg-muted focus-visible:ring-3 lg:px-6"
          @click="openTask(task)"
        >
          <span class="w-8 shrink-0 font-bold lg:w-12">{{ task.level }}</span>
          <span class="min-w-0 flex-1 font-semibold wrap-anywhere">{{ task.name }}</span>
          <Progress
            :model-value="(task.counts.entered / task.counts.expected) * 100"
            class="w-28 max-sm:hidden"
            :class="task.state === 'none' && 'border-dashed border-destructive'"
            aria-hidden="true"
          />
          <span class="min-w-18 text-right tabular-nums">{{ task.counts.entered }}/{{ task.counts.expected }}</span>
          <ChevronRightIcon class="size-5 shrink-0 max-sm:hidden" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <button
      v-if="visibleTasks.length < tasks.length"
      type="button"
      class="min-h-12 w-full border-t-2 border-border px-4 font-semibold ring-ring outline-none ring-inset hover:bg-muted focus-visible:ring-3"
      @click="showAll"
    >
      Afficher les {{ tasks.length }} matières
    </button>
  </section>
</template>
