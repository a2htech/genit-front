<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { FullPageLoader } from '@/design-system/ui/full-page-loader'
import { useAuthStore } from '@/features/auth'
import AppBottomBar from './AppBottomBar.vue'
import AppTopBar from './AppTopBar.vue'

const route = useRoute()
const auth = useAuthStore()

const showChrome = computed(() => route.meta.requiresContext !== false)
</script>

<template>
  <FullPageLoader v-if="!auth.isLoaded" />
  <div v-else class="flex min-h-dvh flex-col">
    <AppTopBar v-if="showChrome" />
    <main class="flex-1 overflow-x-clip">
      <div :class="showChrome && 'mx-auto max-w-384 px-4 pt-5 pb-8 sm:px-6 lg:px-12 lg:pt-9 lg:pb-12'">
        <RouterView />
      </div>
    </main>
    <AppBottomBar v-if="showChrome" />
  </div>
</template>
