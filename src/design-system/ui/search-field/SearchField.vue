<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { SearchIcon } from '@lucide/vue'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/design-system/ui/input-group'
import { cn } from '@/shared/lib/utils'

const props = defineProps<{
  /** Nom du champ, visible tant qu'il est vide. */
  label: string
  class?: HTMLAttributes['class']
}>()

const model = defineModel<string>({ required: true })
</script>

<template>
  <InputGroup :class="cn('border-2 bg-card', props.class)">
    <InputGroupAddon><SearchIcon class="size-5" aria-hidden="true" /></InputGroupAddon>
    <InputGroupInput v-model="model" type="search" :placeholder="label" :aria-label="label" />
  </InputGroup>
</template>
