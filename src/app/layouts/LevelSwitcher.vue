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
    aria-label="Niveau"
    class="w-full items-stretch lg:h-full"
    @update:model-value="(level) => level && selectLevel(level as Level)"
  >
    <!-- Les mêmes cases que le menu du bas : le bleu dit où on est. -->
    <ToggleGroupItem
      v-for="l in LEVELS"
      :key="l.value"
      :value="l.value"
      :title="l.label"
      class="h-11.5 flex-1 border-r-2 border-border bg-transparent px-0 text-lg font-medium ring-inset last:border-r-0 focus-visible:ring-ring data-[state=on]:bg-primary data-[state=on]:font-semibold data-[state=on]:text-primary-foreground data-[state=on]:shadow-[inset_0_-0.25rem_0_var(--foreground)] data-[state=on]:focus-visible:ring-accent lg:h-auto lg:w-20 lg:flex-none lg:text-xl lg:last:border-r-2 lg:data-[state=on]:shadow-[inset_0_-0.375rem_0_var(--foreground)]"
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
