<script setup lang="ts">
import { ChevronRightIcon } from '@lucide/vue'
import TableCell from './TableCell.vue'
</script>

<!-- Dernière case d'une rangée qui ouvre une page. -->
<template>
  <TableCell class="w-15 border-l border-border/25 bg-muted p-0 group-hover/row:bg-accent max-sm:hidden">
    <ChevronRightIcon class="mx-auto size-5" aria-hidden="true" />
  </TableCell>
</template>
