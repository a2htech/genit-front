<script setup lang="ts">
import { useContextStore } from '@/features/academic-year'
import type { ScoreTask } from './score.types'

defineProps<{ task: ScoreTask }>()

const context = useContextStore()
</script>

<!-- La saisie suit le niveau du menu : il change avec la matière ouverte. -->
<template>
  <RouterLink
    :to="{ name: 'scores', query: { subject: task.id, session: task.session } }"
    @click="context.setLevel(task.level)"
  >
    <slot />
  </RouterLink>
</template>
