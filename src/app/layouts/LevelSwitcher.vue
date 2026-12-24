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
    :spacing="1.5"
    aria-label="Niveau"
    class="lg:gap-2.5"
    @update:model-value="(level) => level && selectLevel(level as Level)"
  >
    <!-- Des touches de clavier : celle du niveau ouvert reste enfoncée. -->
    <ToggleGroupItem
      v-for="l in LEVELS"
      :key="l.value"
      :value="l.value"
      :title="l.label"
      class="mb-1.5 w-11 rounded-[0.6rem] px-0 text-foreground shadow-[0_0.4rem_0_var(--warning)] transition-[translate,box-shadow] duration-100 hover:translate-y-0.5 hover:bg-card hover:shadow-[0_0.28rem_0_var(--warning)] focus-visible:ring-accent active:translate-y-1.25 active:shadow-[0_0.1rem_0_var(--warning)] data-[state=on]:translate-y-1.25 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-[0_0.1rem_0_var(--warning)] lg:w-13.5"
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
