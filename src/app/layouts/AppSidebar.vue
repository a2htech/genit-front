<script setup lang="ts">
import { computed } from 'vue'
import { UserButton } from '@clerk/vue'
import { GraduationCapIcon, MenuIcon } from '@lucide/vue'
import { Button } from '@/design-system/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/design-system/ui/dropdown-menu'
import { useContextStore, useCurrentAcademicYearQuery } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { useScoreTasks } from '@/features/score'
import { SearchPalette } from '@/features/search'
import { formatAcademicYear } from '@/shared/utils/format'
import LevelSwitcher from './LevelSwitcher.vue'
import { useNavigation } from './navigation'

const context = useContextStore()
const { can, hasAccess } = usePermissions()
const { data: currentYear } = useCurrentAcademicYearQuery()
const { pages, adminPages, activePage } = useNavigation()
const isAdminActive = computed(() => adminPages.value.some((page) => page.name === activePage.value))

// Le menu reste monté sur toutes les pages : il se contente d'un compte vieux de quelques minutes.
const { tasks } = useScoreTasks('normale', { staleTime: 5 * 60 * 1000 })
const remainingSubjects = computed(() => tasks.value.filter((task) => task.level === context.level).length)
</script>

<template>
  <!-- Une colonne à gauche ; sous `lg`, une barre en haut et le menu principal collé en bas de l'écran. -->
  <header
    class="z-30 flex flex-wrap items-center gap-2 border-b-2 border-border bg-accent px-4 py-3.5 text-accent-foreground sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-0 lg:border-r-2 lg:border-b-0 lg:p-0 lg:print:hidden short:lg:overflow-x-hidden short:lg:overflow-y-auto"
  >
    <RouterLink
      :to="{ name: 'dashboard' }"
      class="mr-auto flex items-center gap-3 text-foreground no-underline lg:mx-5 lg:mt-6 lg:mb-5 short:lg:my-3.5"
    >
      <span
        class="grid size-10 shrink-0 place-items-center bg-foreground text-accent max-[24rem]:hidden lg:size-12"
        style="clip-path: polygon(0 0, 100% 0, 100% 68%, 68% 100%, 0 100%)"
      >
        <GraduationCapIcon class="size-6.5" aria-hidden="true" />
      </span>
      <span class="whitespace-nowrap">
        <span class="block font-heading text-3xl leading-none font-bold tracking-tight">GENIT</span>
        <span v-if="currentYear" class="text-sm font-semibold">
          <span class="max-lg:sr-only">Année</span> {{ formatAcademicYear(currentYear.year) }}
        </span>
      </span>
    </RouterLink>

    <div v-if="hasAccess" class="order-last w-full lg:order-none lg:px-5">
      <LevelSwitcher />
    </div>

    <div v-if="can('students.view') || can('curriculum.view')" class="lg:mt-3 lg:mb-5 lg:px-5 short:lg:mb-3">
      <SearchPalette />
    </div>

    <nav
      aria-label="Menu principal"
      class="fixed right-[env(safe-area-inset-right,0px)] bottom-0 left-[env(safe-area-inset-left,0px)] z-40 grid h-(--dock) auto-cols-fr grid-flow-col border-t-2 border-border bg-accent pb-[env(safe-area-inset-bottom,0px)] lg:static lg:block lg:h-auto lg:border-t-0 lg:pb-0 print:hidden"
    >
      <RouterLink
        v-for="page in pages"
        :key="page.name"
        :to="{ name: page.name }"
        :aria-current="page.name === activePage ? 'page' : undefined"
        class="relative flex flex-col items-center justify-center gap-0.5 text-sm font-semibold text-foreground no-underline ring-ring outline-none ring-inset hover:bg-card/50 focus-visible:ring-3 aria-[current=page]:bg-foreground aria-[current=page]:text-background aria-[current=page]:ring-accent lg:min-h-11.5 lg:flex-row lg:justify-start lg:gap-3 lg:px-5 lg:text-[1.0625rem] lg:aria-[current=page]:-mr-4 short:lg:min-h-10"
      >
        <component :is="page.icon" class="size-5.5 shrink-0" aria-hidden="true" />
        {{ page.label }}
        <span
          v-if="page.name === 'scores' && remainingSubjects > 0"
          class="border-2 border-border bg-destructive px-1.5 text-sm leading-tight font-bold text-destructive-foreground max-lg:absolute max-lg:top-1 max-lg:left-[calc(50%+0.4rem)] lg:ml-auto lg:in-aria-[current=page]:mr-4"
        >
          {{ remainingSubjects }}<span class="sr-only"> à noter en {{ context.level }}</span>
        </span>
      </RouterLink>
    </nav>

    <template v-if="adminPages.length > 0">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button
            variant="outline"
            emphasis="compact"
            class="px-2.5 lg:hidden"
            :class="isAdminActive && 'bg-foreground text-background hover:bg-foreground'"
            :aria-current="isAdminActive || undefined"
          >
            <MenuIcon class="size-5" /> Menu
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-64 lg:hidden">
          <DropdownMenuItem v-for="page in adminPages" :key="page.name" as-child>
            <RouterLink
              :to="{ name: page.name }"
              :aria-current="page.name === activePage ? 'page' : undefined"
              class="text-foreground no-underline not-focus:aria-[current=page]:bg-foreground not-focus:aria-[current=page]:text-background"
            >
              <component :is="page.icon" class="size-5" aria-hidden="true" /> {{ page.label }}
            </RouterLink>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <nav aria-labelledby="admin-nav" class="max-lg:hidden">
        <h2 id="admin-nav" class="px-5 pt-5 pb-1.5 font-bold short:pt-3">Administration</h2>
        <RouterLink
          v-for="page in adminPages"
          :key="page.name"
          :to="{ name: page.name }"
          :aria-current="page.name === activePage ? 'page' : undefined"
          class="flex min-h-10 items-center px-5 font-medium text-foreground no-underline ring-ring outline-none ring-inset hover:bg-card/50 focus-visible:ring-3 aria-[current=page]:-mr-4 aria-[current=page]:bg-foreground aria-[current=page]:text-background aria-[current=page]:ring-accent short:min-h-8.5"
        >
          {{ page.label }}
        </RouterLink>
      </nav>
    </template>

    <div class="lg:mt-auto lg:border-t-2 lg:border-border lg:px-5 lg:py-4 short:lg:py-2.5">
      <UserButton show-name />
    </div>
  </header>
</template>
