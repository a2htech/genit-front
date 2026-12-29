<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed } from 'vue'
import { Badge, STATUS_FILLS, type StatusVariant } from '@/design-system/ui/badge'
import { cn } from '@/shared/lib/utils'

interface StackedBarSegment {
  key: string
  label: string
  value: number
  variant: StatusVariant
}

const props = defineProps<{
  segments: StackedBarSegment[]
  class?: HTMLAttributes['class']
}>()

const total = computed(() => props.segments.reduce((sum, s) => sum + s.value, 0))
const filledSegments = computed(() => props.segments.filter((s) => s.value > 0))

function pct(value: number): number {
  return total.value > 0 ? Math.round((value / total.value) * 100) : 0
}
</script>

<template>
  <div :class="cn('grid gap-3', props.class)">
    <div class="flex h-9 border-2 border-border" aria-hidden="true">
      <div
        v-for="s in filledSegments"
        :key="s.key"
        class="border-l-2 border-border first:border-l-0"
        :class="STATUS_FILLS[s.variant]"
        :style="{ flexGrow: s.value, flexBasis: 0 }"
      />
    </div>
    <ul class="grid gap-1">
      <li v-for="s in segments" :key="s.key" class="flex items-center gap-3 tabular-nums">
        <Badge :variant="s.variant">{{ s.label }}</Badge>
        <span class="ml-auto text-muted-foreground">{{ pct(s.value) }} %</span>
        <span class="min-w-10 text-right font-bold">{{ s.value.toLocaleString('fr-FR') }}</span>
      </li>
    </ul>
  </div>
</template>
