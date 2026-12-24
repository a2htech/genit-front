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
    <dt class="font-medium">{{ label }}</dt>
    <dd
      v-if="value"
      class="mt-2 font-heading text-[4rem] leading-none font-medium tracking-[-0.036em] lg:text-[4.75rem]"
    >
      {{ value }}<small v-if="unit" class="text-[1.75rem] text-muted-foreground"> {{ unit }}</small>
    </dd>
    <dd v-if="$slots.default" class="mt-4"><slot /></dd>
  </div>
</template>
