<script setup lang="ts">
import type { PrimitiveProps } from 'reka-ui'
import { Button } from '@/design-system/ui/button'

defineProps<
  PrimitiveProps & {
    /** Fond menthe, à côté d'un texte (« Enregistrer ») ; sinon le bouton occupe toute la case. */
    filled?: boolean
  }
>()
</script>

<template>
  <Button
    :as="as"
    :as-child="asChild"
    emphasis="compact"
    class="h-auto border-0 text-lg tracking-tight focus-visible:ring-inset"
    :class="
      filled
        ? 'min-w-36 bg-accent px-6 text-accent-foreground hover:bg-card focus-visible:ring-ring disabled:bg-transparent disabled:text-background lg:text-xl xl:min-w-54'
        : 'flex-1 justify-between gap-6 bg-foreground py-1 pr-1.5 pl-4 text-xl text-background focus-visible:ring-accent lg:pr-3 lg:pl-8 lg:text-[1.625rem] [&_svg]:bg-accent [&_svg]:p-2.5 [&_svg]:text-accent-foreground hover:[&_svg]:bg-card lg:[&_svg]:p-3 [&_svg:not([class*=size-])]:size-9 lg:[&_svg:not([class*=size-])]:size-12'
    "
  >
    <slot />
  </Button>
</template>
