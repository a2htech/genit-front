<script setup lang="ts">
import { Skeleton } from '@/design-system/ui/skeleton'
import type { Subject } from '@/features/teaching-unit'
import { formatSubjectName } from '@/shared/utils/format'
import type { SessionProgress } from './score.types'

defineProps<{
  subjects: Subject[]
  progress: Map<number, SessionProgress>
  currentId: number | null
  pending: boolean
}>()

const emit = defineEmits<{ select: [subjectId: number] }>()
</script>

<template>
  <!-- Sur petit écran, le menu « Matière » porte déjà les mêmes comptes. -->
  <nav aria-label="Matières à saisir" class="border-r-2 border-border max-lg:hidden">
    <div class="sticky top-0">
      <h2 class="flex min-h-20 items-center border-b-2 border-border pr-4 section-title">
        <Skeleton v-if="pending" class="h-6 w-40" />
        <template v-else-if="subjects.length === 0">Tout est saisi</template>
        <template v-else>{{ subjects.length }} matière{{ subjects.length > 1 ? 's' : '' }} à saisir</template>
      </h2>
      <ul class="max-h-[calc(100dvh-10rem)] overflow-y-auto">
        <li v-for="s in subjects" :key="s.id" class="border-b border-border/25">
          <button
            type="button"
            class="flex w-full items-baseline gap-4 px-4 py-3.5 text-left leading-snug outline-none focus-visible:ring-3 focus-visible:ring-inset"
            :class="
              s.id === currentId
                ? 'bg-primary font-semibold text-primary-foreground focus-visible:ring-accent'
                : 'hover:bg-muted focus-visible:ring-ring'
            "
            :aria-current="s.id === currentId || undefined"
            @click="emit('select', s.id)"
          >
            <span class="min-w-0 flex-1">{{ formatSubjectName(s.name) }}</span>
            <span class="tabular-nums">{{ progress.get(s.id)?.entered }}/{{ progress.get(s.id)?.expected }}</span>
          </button>
        </li>
      </ul>
    </div>
  </nav>
</template>
