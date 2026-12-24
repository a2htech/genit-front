<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/shared/lib/utils'

const props = defineProps<{
  class?: HTMLAttributes['class']
  /** Déjà posé dans un cadre : le tableau n'ajoute pas le sien. */
  flush?: boolean
}>()
</script>

<template>
  <div
    data-slot="table-container"
    class="relative w-full overflow-x-auto"
    :class="!flush && 'border-y-2 border-border [&_tr>*:first-child]:pl-0 [&_tr>*:last-child]:pr-0'"
  >
    <table data-slot="table" :class="cn('w-full caption-bottom', props.class)">
      <slot />
    </table>
  </div>
</template>
