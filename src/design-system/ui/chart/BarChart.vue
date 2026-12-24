<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { computed } from 'vue'
import { cn } from '@/shared/lib/utils'

interface BarDatum {
  label: string
  value: number
}

const props = defineProps<{
  data: BarDatum[]
  class?: HTMLAttributes['class']
}>()

const max = computed(() => Math.max(1, ...props.data.map((d) => d.value)))
</script>

<template>
  <ul :class="cn('grid gap-1.5', props.class)">
    <li v-for="d in data" :key="d.label" class="grid grid-cols-[1.75rem_minmax(0,1fr)_2.75rem] items-center gap-2.5">
      <span class="font-bold">{{ d.label }}</span>
      <span class="h-3.5 bg-foreground" :style="{ width: `${(d.value / max) * 100}%` }" />
      <span class="text-right tabular-nums">{{ d.value.toLocaleString('fr-FR') }}</span>
    </li>
  </ul>
</template>
