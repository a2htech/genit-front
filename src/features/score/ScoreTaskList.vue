<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { ArrowRightIcon } from '@lucide/vue'
import { Skeleton } from '@/design-system/ui/skeleton'
import ScoreTaskButton from './ScoreTaskButton.vue'
import type { ScoreTask } from './score.types'

const props = defineProps<{
  tasks: ScoreTask[]
  pending: boolean
}>()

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
</script>

<template>
  <section aria-label="Matières à noter" class="border-t-2 border-border">
    <div v-if="pending" class="grid gap-3 py-4">
      <Skeleton v-for="i in 6" :key="i" class="h-10" />
    </div>
    <p v-else-if="tasks.length === 0" class="border-b border-border py-8 text-muted-foreground">
      Rien à saisir pour cette session.
    </p>
    <ul v-else ref="list" class="grid gap-x-12 lg:grid-cols-2">
      <li v-for="task in visibleTasks" :key="task.id" class="border-b border-border">
        <ScoreTaskButton
          :task="task"
          class="group grid min-h-15 w-full grid-cols-[2.25rem_minmax(0,1fr)_auto_2.75rem] items-center gap-3 text-left ring-ring outline-none ring-inset focus-visible:ring-3 sm:grid-cols-[2.75rem_minmax(0,1fr)_auto_3.75rem]"
        >
          <span class="text-muted-foreground">{{ task.level }}</span>
          <span
            class="py-2 text-lg leading-snug font-medium tracking-tight wrap-break-word decoration-2 underline-offset-4 group-hover:underline"
          >
            {{ task.name }}
          </span>
          <span class="tabular-nums" :class="task.state === 'none' && 'font-semibold'">
            {{ task.counts.entered }}/{{ task.counts.expected }}
          </span>
          <span class="grid place-items-center self-stretch border-l border-border bg-muted group-hover:bg-accent">
            <ArrowRightIcon class="size-5" aria-hidden="true" />
          </span>
        </ScoreTaskButton>
      </li>
    </ul>
    <button
      v-if="visibleTasks.length < tasks.length"
      type="button"
      class="min-h-13 w-full border-b border-border font-semibold ring-ring outline-none ring-inset hover:bg-muted focus-visible:ring-3"
      @click="showAll"
    >
      Afficher les {{ tasks.length }} matières
    </button>
  </section>
</template>
