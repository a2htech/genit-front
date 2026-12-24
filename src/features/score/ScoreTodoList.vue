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
  <nav aria-label="Matières à saisir" class="sticky top-6 self-start max-lg:hidden">
    <Skeleton v-if="pending" class="mx-4 h-5 w-40" />
    <template v-else>
      <h2 class="px-4 pb-2 font-heading text-[15px] font-extrabold">
        <template v-if="subjects.length === 0">Tout est saisi</template>
        <template v-else>{{ subjects.length }} matière{{ subjects.length > 1 ? 's' : '' }} à saisir</template>
      </h2>
      <ul class="max-h-[70vh] overflow-y-auto">
        <li v-for="s in subjects" :key="s.id">
          <button
            type="button"
            class="flex w-full items-baseline gap-3 border-l-4 px-3 py-3 text-left text-sm leading-snug outline-none hover:bg-card focus-visible:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
            :class="s.id === currentId ? 'border-primary bg-card font-bold' : 'border-transparent font-medium'"
            :aria-current="s.id === currentId || undefined"
            @click="emit('select', s.id)"
          >
            <span class="min-w-0 flex-1">{{ formatSubjectName(s.name) }}</span>
            <span class="text-[13px] font-semibold text-muted-foreground tabular-nums">
              {{ progress.get(s.id)?.entered }}/{{ progress.get(s.id)?.expected }}
            </span>
          </button>
        </li>
      </ul>
    </template>
  </nav>
</template>
