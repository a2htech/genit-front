<script setup lang="ts">
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import type { ExamSession } from './score.types'

const session = defineModel<ExamSession>({ required: true })
</script>

<template>
  <ToggleGroup
    :model-value="session"
    type="single"
    variant="outline"
    aria-label="Session"
    class="max-sm:w-full"
    @update:model-value="(value) => value && (session = value as ExamSession)"
  >
    <ToggleGroupItem value="normale" class="max-sm:flex-1">Normale</ToggleGroupItem>
    <ToggleGroupItem value="rattrapage" class="max-sm:flex-1">Rattrapage</ToggleGroupItem>
  </ToggleGroup>
</template>
