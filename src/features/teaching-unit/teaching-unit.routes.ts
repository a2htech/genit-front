import type { RouteRecordRaw } from 'vue-router'

export const teachingUnitRoutes: RouteRecordRaw[] = [
  {
    path: '/teaching-units',
    name: 'teaching-units',
    component: () => import('./TeachingUnitListPage.vue'),
    meta: { title: "Unités d'enseignement", permission: 'curriculum.view' },
  },
  {
    path: '/subjects/:subjectId',
    name: 'subject-detail',
    component: () => import('./SubjectPage.vue'),
    meta: { title: 'Fiche matière', nav: 'teaching-units', permission: 'curriculum.view' },
  },
]
