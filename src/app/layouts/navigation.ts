import { computed, type Component } from 'vue'
import { useRoute } from 'vue-router'
import {
  BadgeCheckIcon,
  CalendarIcon,
  ClipboardXIcon,
  HouseIcon,
  LayersIcon,
  PencilLineIcon,
  UsersIcon,
} from '@lucide/vue'
import { usePermissions, type Permission } from '@/features/auth'

interface NavItem {
  name: string
  label: string
  icon: Component
  description?: string
  /** Celle de la route : une entrée visible ne mène jamais à « Accès refusé ». */
  permission?: Permission
}

const PAGES: NavItem[] = [
  { name: 'dashboard', label: 'Accueil', icon: HouseIcon },
  { name: 'students', label: 'Étudiants', icon: UsersIcon, permission: 'students.view' },
  { name: 'teaching-units', label: 'UE', icon: LayersIcon, permission: 'curriculum.view' },
  { name: 'scores', label: 'Notes', icon: PencilLineIcon, permission: 'scores.manage-own' },
  { name: 'decisions', label: 'Résultats', icon: BadgeCheckIcon, permission: 'results.view' },
]

const ADMIN_PAGES: NavItem[] = [
  {
    name: 'academic-year',
    label: 'Année universitaire',
    description: 'Calcul des résultats, bascule',
    icon: CalendarIcon,
    permission: 'academic-years.manage',
  },
  {
    name: 'users',
    label: 'Utilisateurs',
    description: 'Comptes, matières des enseignants',
    icon: UsersIcon,
    permission: 'users.manage',
  },
  {
    name: 'forced-results',
    label: 'Résultats forcés',
    description: 'Dettes sans note retrouvée',
    icon: ClipboardXIcon,
    permission: 'results.force',
  },
]

export function useNavigation() {
  const route = useRoute()
  const { can } = usePermissions()
  const allowed = (items: NavItem[]) => items.filter(({ permission }) => !permission || can(permission))

  return {
    pages: computed(() => allowed(PAGES)),
    adminPages: computed(() => allowed(ADMIN_PAGES)),
    /** Une page de détail (ex. la fiche étudiant) garde l'onglet de sa liste actif via `meta.nav`. */
    activePage: computed(() => route.meta.nav ?? route.name),
  }
}
