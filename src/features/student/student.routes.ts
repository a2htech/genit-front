import type { RouteRecordRaw } from 'vue-router'

export const studentRoutes: RouteRecordRaw[] = [
  {
    path: '/students',
    name: 'students',
    component: () => import('./StudentListPage.vue'),
    meta: { title: 'Étudiants', permission: 'students.view' },
  },
  {
    path: '/students/archived',
    name: 'archived-students',
    component: () => import('./ArchivedStudentListPage.vue'),
    meta: { title: 'Étudiants archivés', nav: 'students', permission: 'students.view' },
  },
  {
    path: '/students/:studentId',
    name: 'student-detail',
    component: () => import('./StudentDetailPage.vue'),
    meta: { title: 'Fiche étudiant', nav: 'students', permission: 'students.view' },
  },
]
