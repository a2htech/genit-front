<script setup lang="ts">
import { useRouter } from 'vue-router'
import { Skeleton } from '@/design-system/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { useCurrentAcademicYearQuery } from './academic-year.queries'
import { useContextStore } from './context.store'
import { LEVELS, type Level } from './academic-year.types'

const router = useRouter()
const context = useContextStore()
const { data: currentYear, isPending } = useCurrentAcademicYearQuery()

function selectLevel(value: unknown) {
  const level = value as Level | undefined
  if (!level) return
  context.setLevel(level)
  router.push({ name: 'dashboard' })
}
</script>

<template>
  <div class="mx-auto max-w-230 px-6 py-12">
    <div class="mb-9 text-center">
      <h1 class="mb-4 page-title">Bienvenue</h1>
      <Skeleton v-if="isPending" class="mx-auto h-4 w-90" />
      <p v-else class="text-muted-foreground">
        Choisissez votre niveau pour l'année universitaire {{ currentYear?.year }}. Ce contexte sera actif pour toute
        votre session.
      </p>
    </div>

    <ToggleGroup
      type="single"
      :model-value="context.level ?? undefined"
      aria-label="Niveau"
      class="grid w-full grid-cols-2 gap-5 sm:grid-cols-5"
      @update:model-value="selectLevel"
    >
      <ToggleGroupItem
        v-for="n in LEVELS"
        :key="n.value"
        :value="n.value"
        class="flex h-auto flex-col gap-1 surface py-6"
      >
        <span class="font-heading text-3xl font-bold">{{ n.value }}</span>
        <span class="text-sm">{{ n.label }}</span>
      </ToggleGroupItem>
    </ToggleGroup>
  </div>
</template>
