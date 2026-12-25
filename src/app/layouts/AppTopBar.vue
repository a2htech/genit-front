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
    class="flex flex-wrap items-center gap-2 border-b-2 border-border py-2.5 lg:h-20 lg:flex-nowrap lg:items-stretch lg:gap-0 lg:py-0"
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
      class="flex flex-col pl-4 text-foreground no-underline sm:pl-6 lg:flex-row lg:items-center lg:gap-3.5 lg:pr-9 lg:pl-12"
    >
      <span class="font-heading text-[2.2rem] leading-[0.95] font-semibold tracking-[-0.075em] lg:text-[2.9rem]">
        GENIT
      </span>
      <span v-if="currentYear" class="text-sm font-medium text-muted-foreground lg:text-[0.9375rem] lg:leading-tight">
        <span class="max-lg:sr-only lg:block">Année</span> {{ formatAcademicYear(currentYear.year) }}
      </span>
    </RouterLink>

    <div
      v-if="hasAccess"
      class="order-last -mb-2.5 w-full border-t-2 border-border lg:order-none lg:mb-0 lg:w-auto lg:border-t-0 lg:border-l-2"
    >
      <LevelSwitcher />
    </div>

    <div class="ml-auto flex items-center gap-2 pr-4 sm:pr-6 lg:items-stretch lg:gap-0 lg:pr-12">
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

      <div class="flex items-center lg:pl-4"><UserButton /></div>
    </div>
  </header>
</template>
