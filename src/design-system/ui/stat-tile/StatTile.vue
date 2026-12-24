<script setup lang="ts">
defineProps<{
  label: string
  value?: string
  unit?: string
}>()
</script>

<!-- À poser dans un <dl> ; le slot reçoit un graphique ou un détail. -->
<template>
  <div>
    <dt class="text-muted-foreground">{{ label }}</dt>
    <dd v-if="value" class="mt-1 font-heading text-[2.75rem] leading-none font-bold tracking-tight">
      {{ value }}<small v-if="unit" class="text-xl"> {{ unit }}</small>
    </dd>
    <dd v-if="$slots.default" class="mt-3.5"><slot /></dd>
  </div>
</template>
