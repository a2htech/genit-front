import type { RouteRecordRaw } from 'vue-router'

export const scoreRoutes: RouteRecordRaw[] = [
  {
    path: '/scores',
    name: 'scores',
    component: () => import('./ScoreEntryPage.vue'),
    meta: { title: 'Saisie des notes', permission: 'scores.manage-own' },
  },
]
