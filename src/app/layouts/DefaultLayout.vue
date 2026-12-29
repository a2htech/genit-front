<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FullPageLoader } from '@/design-system/ui/full-page-loader'
import { useAuthStore } from '@/features/auth'
import AppSidebar from './AppSidebar.vue'

const route = useRoute()
const auth = useAuthStore()

const showChrome = computed(() => route.meta.requiresContext !== false)
</script>

<template>
  <FullPageLoader v-if="!auth.isLoaded" />
  <div
    v-else
    class="min-h-screen print:block"
    :class="showChrome && 'lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)]'"
  >
    <AppSidebar v-if="showChrome" />
    <main
      :class="
        showChrome && 'px-4 pt-5 pb-[calc(var(--dock)+2rem)] sm:px-6 lg:max-w-352 lg:pt-9 lg:pb-14 xl:pr-12 xl:pl-14'
      "
    >
      <RouterView />
    </main>
  </div>
</template>
