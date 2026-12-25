<script setup lang="ts">
import { computed } from 'vue'
import { UserButton } from '@clerk/vue'
import { ChevronDownIcon, MenuIcon } from '@lucide/vue'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/design-system/ui/dropdown-menu'
import { useCurrentAcademicYearQuery } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { SearchPalette } from '@/features/search'
import { formatAcademicYear } from '@/shared/utils/format'
import LevelSwitcher from './LevelSwitcher.vue'
import { useNavigation } from './navigation'

const { can, hasAccess } = usePermissions()
const { data: currentYear } = useCurrentAcademicYearQuery()
const { adminPages, activePage } = useNavigation()

const isAdminActive = computed(() => adminPages.value.some((page) => page.name === activePage.value))

const focusMenu = () => document.getElementById('bottom-bar')?.focus()
</script>

<template>
  <header
    class="flex flex-wrap items-center gap-2 pt-2.5 lg:h-20 lg:flex-nowrap lg:items-stretch lg:gap-0 lg:border-b-2 lg:border-border lg:pt-0"
  >
    <!-- Le menu est en bas : au clavier, ce bouton évite de traverser toute la page. -->
    <button
      type="button"
      class="fixed -top-20 left-4 z-50 border-2 border-border bg-accent px-4 py-2 font-semibold text-accent-foreground outline-none focus:top-2 focus-visible:ring-3 focus-visible:ring-ring"
      @click="focusMenu"
    >
      Aller au menu
    </button>
    <RouterLink
      :to="{ name: 'dashboard' }"
      class="mr-auto flex items-center pl-4 font-heading text-[2.4rem] leading-none font-semibold tracking-[-0.075em] text-foreground no-underline sm:pl-6 lg:mr-0 lg:pr-10 lg:pl-12 lg:text-[2.9rem]"
    >
      GENIT
    </RouterLink>

    <div
      class="order-last flex min-h-14 w-full items-center justify-between gap-3 bg-foreground px-4 py-1.5 font-medium text-background sm:px-6 lg:order-none lg:mr-auto lg:w-auto lg:gap-7 lg:px-7 lg:text-lg"
    >
      <span v-if="currentYear" class="leading-tight max-[22rem]:sr-only lg:whitespace-nowrap">
        <span class="sr-only">Année</span> {{ formatAcademicYear(currentYear.year) }}
      </span>
      <LevelSwitcher v-if="hasAccess" />
    </div>

    <SearchPalette v-if="can('students.view') || can('curriculum.view')" />

    <DropdownMenu v-if="adminPages.length > 0">
      <DropdownMenuTrigger as-child>
        <button
          type="button"
          class="flex h-11 items-center gap-2 border-2 border-border px-4 font-medium ring-ring outline-none ring-inset hover:bg-muted focus-visible:ring-3 aria-expanded:bg-muted lg:h-full lg:border-0 lg:px-5"
          :class="isAdminActive && 'bg-primary text-primary-foreground hover:bg-primary aria-expanded:bg-primary'"
          :aria-current="isAdminActive || undefined"
        >
          <MenuIcon class="size-5 lg:hidden" aria-hidden="true" />
          <span class="max-[22rem]:sr-only lg:hidden">Menu</span>
          <span class="max-lg:hidden">Administration</span>
          <ChevronDownIcon class="size-4.5 max-lg:hidden" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-80">
        <DropdownMenuItem v-for="page in adminPages" :key="page.name" as-child>
          <RouterLink
            :to="{ name: page.name }"
            :aria-current="page.name === activePage ? 'page' : undefined"
            class="text-foreground no-underline not-focus:aria-[current=page]:bg-muted"
          >
            <component :is="page.icon" class="size-5" aria-hidden="true" />
            <span>
              <span class="block">{{ page.label }}</span>
              <span class="block text-sm font-normal text-muted-foreground">{{ page.description }}</span>
            </span>
          </RouterLink>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <div class="flex items-center pr-4 sm:pr-6 lg:pr-12 lg:pl-4"><UserButton /></div>
  </header>
</template>
