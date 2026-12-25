<script setup lang="ts">
import { computed } from 'vue'
import { useContextStore } from '@/features/academic-year'
import { useScoreTasks } from '@/features/score'
import { useNavigation } from './navigation'

const context = useContextStore()
const { pages, activePage } = useNavigation()

// Le menu reste monté sur toutes les pages : il se contente d'un compte vieux de quelques minutes.
const { tasks } = useScoreTasks('normale', { staleTime: 5 * 60 * 1000 })
const remainingSubjects = computed(() => tasks.value.filter((task) => task.level === context.level).length)
</script>

<template>
  <footer
    id="bottom-bar"
    tabindex="-1"
    class="sticky bottom-0 z-30 flex flex-col border-t-2 border-border bg-background pb-[env(safe-area-inset-bottom,0px)] lg:flex-row print:hidden short:flex-row short:flex-wrap-reverse"
  >
    <!-- Rempli par PageAction. Avant le menu dans la page : Tab y mène dès la fin du contenu. -->
    <div
      id="page-action"
      class="flex min-h-11 bg-foreground text-background empty:max-lg:hidden lg:order-last lg:flex-1 short:order-last short:flex-1"
    />
    <nav
      aria-label="Menu principal"
      class="grid auto-cols-fr grid-flow-col lg:w-140 xl:w-180 short:min-w-80 short:flex-1"
    >
      <RouterLink
        v-for="page in pages"
        :key="page.name"
        :to="{ name: page.name }"
        :aria-current="page.name === activePage ? 'page' : undefined"
        class="relative flex min-h-13 flex-col items-center justify-center gap-0.5 border-r-2 border-border text-sm font-medium text-foreground no-underline ring-ring outline-none ring-inset last:border-r-0 hover:bg-muted focus-visible:ring-3 aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:ring-accent aria-[current=page]:before:absolute aria-[current=page]:before:inset-x-0 aria-[current=page]:before:top-0 aria-[current=page]:before:h-1 aria-[current=page]:before:bg-foreground lg:min-h-18 lg:text-base lg:aria-[current=page]:before:h-1.5 xl:flex-row xl:gap-2.5 xl:text-lg short:min-h-11 short:flex-row"
      >
        <component :is="page.icon" class="size-5.5 shrink-0 short:max-lg:hidden" aria-hidden="true" />
        {{ page.label }}
        <span
          v-if="page.name === 'scores' && remainingSubjects > 0"
          class="rounded-full bg-destructive px-1.5 text-sm leading-normal font-semibold text-destructive-foreground in-aria-[current=page]:bg-card in-aria-[current=page]:text-foreground max-xl:absolute max-xl:top-1.5 max-xl:left-[calc(50%+0.4rem)] xl:px-2 xl:text-base short:static"
        >
          {{ remainingSubjects }}<span class="sr-only"> à noter en {{ context.level }}</span>
        </span>
      </RouterLink>
    </nav>
  </footer>
</template>
