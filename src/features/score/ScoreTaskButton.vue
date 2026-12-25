<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useContextStore } from '@/features/academic-year'
import type { ScoreTask } from './score.types'

const props = defineProps<{ task: ScoreTask }>()

const router = useRouter()
const context = useContextStore()

/** Un bouton, pas un lien : la saisie suit le niveau du menu, que l'adresse ne porte pas. */
function open() {
  context.setLevel(props.task.level)
  router.push({ name: 'scores', query: { subject: props.task.id, session: props.task.session } })
}
</script>

<template>
  <button type="button" @click="open"><slot /></button>
</template>
