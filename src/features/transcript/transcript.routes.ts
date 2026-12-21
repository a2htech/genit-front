import type { RouteRecordRaw } from 'vue-router'

export const transcriptRoutes: RouteRecordRaw[] = [
  {
    path: '/transcript/:studentId?',
    name: 'transcript',
    component: () => import('./TranscriptPage.vue'),
    meta: { title: 'Fiche de résultats', permission: 'transcripts.view' },
  },
  {
    path: '/decisions',
    name: 'decisions',
    component: () => import('./DecisionsPage.vue'),
    meta: { title: 'Résultats', permission: 'results.view' },
  },
]
