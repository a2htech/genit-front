<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import type { BadgeVariants, StatusVariant } from '.'
import { computed } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { Primitive } from 'reka-ui'
import { cn } from '@/shared/lib/utils'
import { STATUS_FILLS, badgeVariants } from '.'

const props = defineProps<
  PrimitiveProps & {
    variant?: BadgeVariants['variant']
    class?: HTMLAttributes['class']
  }
>()

const delegatedProps = reactiveOmit(props, 'class')
const statusFill = computed<string | undefined>(() => STATUS_FILLS[props.variant as StatusVariant])
</script>

<template>
  <Primitive
    data-slot="badge"
    :data-variant="variant"
    :class="cn(badgeVariants({ variant }), props.class)"
    v-bind="delegatedProps"
  >
    <span v-if="statusFill" class="size-4.5 shrink-0 border-2 border-border" :class="statusFill" aria-hidden="true" />
    <slot />
  </Primitive>
</template>
