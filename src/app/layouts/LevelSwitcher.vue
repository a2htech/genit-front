<script setup lang="ts">
import { ref } from 'vue'
import { ConfirmDialog } from '@/design-system/ui/confirm-dialog'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { LEVELS, useContextStore, type Level } from '@/features/academic-year'
import { discardUnsavedChanges, hasUnsavedChanges } from '@/shared/lib/unsaved-changes'

const context = useContextStore()

/** Niveau demandé alors que la page a des modifications non enregistrées : attend la confirmation. */
const pendingLevel = ref<Level | null>(null)

function selectLevel(level: Level) {
  if (hasUnsavedChanges()) pendingLevel.value = level
  else context.setLevel(level)
}

function confirmLevelChange() {
  if (!pendingLevel.value) return
  discardUnsavedChanges()
  context.setLevel(pendingLevel.value)
  pendingLevel.value = null
}
</script>

<template>
  <ToggleGroup
    :model-value="context.level ?? undefined"
    type="single"
    variant="outline"
    aria-label="Niveau"
    class="w-full"
    @update:model-value="(level) => level && selectLevel(level as Level)"
  >
    <ToggleGroupItem
      v-for="l in LEVELS"
      :key="l.value"
      :value="l.value"
      :title="l.label"
      class="min-w-0 flex-1 px-0 font-bold"
    >
      {{ l.value }}
    </ToggleGroupItem>
  </ToggleGroup>

  <ConfirmDialog
    :open="pendingLevel !== null"
    title="Modifications non enregistrées"
    description="Changer de niveau abandonnera les modifications en cours sur cette page."
    confirm-label="Changer quand même"
    destructive
    @update:open="pendingLevel = null"
    @confirm="confirmLevelChange"
  />
</template>
