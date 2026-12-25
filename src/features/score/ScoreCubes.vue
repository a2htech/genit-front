<script setup lang="ts">
import { computed } from 'vue'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/design-system/ui/tooltip'
import { LEVELS } from '@/features/academic-year'
import ScoreTaskButton from './ScoreTaskButton.vue'
import type { ScoreTask } from './score.types'

const props = defineProps<{ tasks: ScoreTask[] }>()

const piles = computed(() =>
  LEVELS.map(({ value: level }) => ({ level, tasks: props.tasks.filter((task) => task.level === level) })),
)
const tallest = computed(() => Math.max(1, ...piles.value.map(({ tasks }) => tasks.length)))
</script>

<!-- Un cube par matière à noter. Hors du clavier et du lecteur d'écran : la liste porte les mêmes liens. -->
<template>
  <TooltipProvider disable-hoverable-content>
    <!-- Les cubes rétrécissent quand une pile monte, pour que la plus haute tienne dans le bandeau. -->
    <div
      aria-hidden="true"
      class="flex shrink-0 items-end gap-[calc(var(--cube)*0.18)] [--cube:min(6.1rem,9vw-2rem,calc(18rem/(0.59+var(--tallest)*0.564)))] max-md:hidden"
      :style="{ '--tallest': tallest }"
    >
      <div v-for="pile in piles" :key="pile.level" class="flex w-(--cube) flex-col-reverse">
        <span class="mt-3 text-center text-xl font-semibold">{{ pile.level }}</span>
        <Tooltip v-for="task in pile.tasks" :key="task.id">
          <TooltipTrigger as-child>
            <ScoreTaskButton
              :task="task"
              tabindex="-1"
              class="relative h-[calc(var(--cube)*0.564)] transition-[translate] duration-150 hover:z-10 hover:-translate-x-2"
            >
              <svg
                viewBox="-1 -1 88.6 102"
                class="absolute bottom-0 left-0 w-full stroke-border stroke-2 [stroke-linejoin:round]"
              >
                <path class="fill-card" d="M43.3 0 86.6 25 43.3 50 0 25Z" />
                <path
                  :class="task.state === 'none' ? 'fill-destructive' : 'fill-warning'"
                  d="M0 25 43.3 50V100L0 75Z"
                />
                <path class="fill-foreground" d="M86.6 25 43.3 50V100L86.6 75Z" />
              </svg>
            </ScoreTaskButton>
          </TooltipTrigger>
          <TooltipContent side="left" class="gap-2 text-base">
            <span class="font-semibold">{{ task.name }}</span> {{ task.counts.entered }}/{{ task.counts.expected }}
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  </TooltipProvider>
</template>
