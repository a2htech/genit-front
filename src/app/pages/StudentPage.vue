<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeftIcon, CalendarIcon, FileTextIcon, MapPinIcon, PencilIcon, PhoneIcon, Trash2Icon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge, type BadgeVariants } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { ConfirmDialog } from '@/design-system/ui/confirm-dialog'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Skeleton } from '@/design-system/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { LEVELS, useContextStore, useCurrentAcademicYearQuery, type Level } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import {
  ACADEMIC_STATUS_LABELS,
  ACADEMIC_STATUS_VARIANTS,
  SEX_LABELS,
  STUDENT_STATE_LABELS,
  StudentFormModal,
  studentFullName,
  useDeleteStudentMutation,
  useStudentQuery,
} from '@/features/student'
import { TranscriptGrades } from '@/features/transcript'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatAcademicYear, formatDate } from '@/shared/utils/format'

const route = useRoute()
const router = useRouter()
const context = useContextStore()
const { can } = usePermissions()
const { data: currentYear } = useCurrentAcademicYearQuery()

const studentId = computed(() => {
  const raw = route.params.studentId as string | undefined
  return raw ? Number(raw) : null
})

const { data: student, isPending, isError } = useStudentQuery(studentId)

// Édition, suppression et bulletins restent limités à l'année courante côté back (404 ailleurs).
const isCurrent = computed(
  () => !!student.value && !student.value.archived && student.value.class_year === currentYear.value?.year,
)

interface JourneyStep {
  year: number
  level: string
  label: string
  variant: BadgeVariants['variant']
  expired: boolean
}

/** Une carte par décision annuelle, plus l'année en cours tant qu'elle n'en a pas. */
const journey = computed<JourneyStep[]>(() => {
  const s = student.value
  if (!s) return []
  const steps: JourneyStep[] = [...s.annual_results]
    .sort((a, b) => a.class_year - b.class_year)
    .map((r) => ({
      year: r.class_year,
      level: r.class,
      label: ACADEMIC_STATUS_LABELS[r.status],
      variant: ACADEMIC_STATUS_VARIANTS[r.status],
      expired: r.expired,
    }))
  if (isCurrent.value && !steps.some((step) => step.year === s.class_year)) {
    steps.push({ year: s.class_year, level: s.class, label: 'En cours', variant: 'outline', expired: false })
  }
  return steps
})

/** Niveaux réellement passés, dans l'ordre du cursus ; le niveau courant est affiché d'abord. */
const gradeLevels = computed<Level[]>(() => {
  const s = student.value
  if (!s) return []
  const sat = new Set<string>([...s.annual_results.map((r) => r.class), s.class])
  return LEVELS.map((l) => l.value).filter((level) => sat.has(level))
})
const pickedLevel = ref<Level | null>(null)
const gradeLevel = computed(() => pickedLevel.value ?? student.value?.class ?? null)
watch(studentId, () => (pickedLevel.value = null))

const initials = computed(() => {
  const s = student.value
  return s ? `${s.first_name[0] ?? ''}${s.last_name?.[0] ?? ''}` : ''
})

interface InfoRow {
  label: string
  value: string
  icon?: Component
  variant?: BadgeVariants['variant']
}

function dash(value: string | null): string {
  return value ?? '—'
}

const sections = computed<{ title: string; rows: InfoRow[] }[]>(() => {
  const s = student.value
  if (!s) return []
  return [
    {
      title: 'Identité',
      rows: [
        { label: 'Sexe', value: SEX_LABELS[s.sex] },
        { label: 'Naissance', value: formatDate(s.birthday), icon: CalendarIcon },
        { label: 'Lieu de naissance', value: dash(s.birthplace), icon: MapPinIcon },
      ],
    },
    {
      title: 'Coordonnées',
      rows: [
        { label: 'Adresse', value: dash(s.address), icon: MapPinIcon },
        { label: 'Téléphone', value: dash(s.phone), icon: PhoneIcon },
      ],
    },
    {
      title: 'Scolarité',
      rows: [
        { label: 'Niveau', value: s.class },
        { label: 'Année universitaire', value: formatAcademicYear(s.class_year) },
        { label: 'Statut', value: STUDENT_STATE_LABELS[s.state], variant: ACADEMIC_STATUS_VARIANTS[s.state] },
      ],
    },
  ]
})

const formOpen = ref(false)

const deleteOpen = ref(false)
const deleteError = ref<string | null>(null)
const deleteMutation = useDeleteStudentMutation()

function askDelete() {
  deleteError.value = null
  deleteOpen.value = true
}

async function confirmDelete() {
  if (!student.value) return
  deleteError.value = null
  try {
    await deleteMutation.mutateAsync(student.value.id)
  } catch (e) {
    deleteError.value = apiErrorMessage(e)
    return
  }
  deleteOpen.value = false
  router.push({ name: 'students' })
}
</script>

<template>
  <RouterLink
    :to="{ name: 'students' }"
    class="mb-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-muted-foreground no-underline hover:text-foreground"
  >
    <ArrowLeftIcon class="size-3.5" /> Étudiants
  </RouterLink>

  <div v-if="isPending" class="border-2 border-border bg-card p-10 shadow-brutal-lg">
    <div class="flex flex-wrap items-center gap-8">
      <div class="flex-1">
        <Skeleton class="h-5 w-40" />
        <Skeleton class="mt-3 h-8 w-64" />
        <Skeleton class="mt-2 h-4 w-72" />
      </div>
      <Skeleton class="size-44 shrink-0" />
    </div>
  </div>

  <Empty v-else-if="isError || !student">
    <EmptyTitle>Étudiant introuvable</EmptyTitle>
    <EmptyDescription>Cet étudiant n'existe pas, ou a été supprimé.</EmptyDescription>
    <Button as-child class="mt-4">
      <RouterLink :to="{ name: 'students' }">Retour à la liste</RouterLink>
    </Button>
  </Empty>

  <div v-else class="border-2 border-border bg-card shadow-brutal-lg">
    <div class="flex flex-wrap items-center justify-between gap-8 border-b-2 border-border p-10">
      <div class="min-w-70 flex-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <Badge v-if="student.archived">Archivé(e)</Badge>
          <Badge :variant="ACADEMIC_STATUS_VARIANTS[student.state]">{{ STUDENT_STATE_LABELS[student.state] }}</Badge>
          <Badge v-if="isCurrent" :variant="student.registered ? 'success' : 'warning'">
            {{ student.registered ? 'Inscrit' : 'Non inscrit' }}
          </Badge>
        </div>

        <h1 class="mt-3 font-heading text-[32px] leading-tight font-extrabold">
          {{ student.first_name }} {{ student.last_name }}
        </h1>
        <div class="mt-2 text-sm font-semibold text-muted-foreground">
          #{{ student.id }} · Né(e) le {{ formatDate(student.birthday) }} · {{ student.class }} — année
          {{ formatAcademicYear(student.class_year) }}
        </div>

        <div class="mt-6 flex flex-wrap gap-2">
          <Button v-if="isCurrent && can('students.manage')" variant="secondary" @click="formOpen = true">
            <PencilIcon /> Éditer
          </Button>
          <!-- Le bulletin suit le niveau du contexte : ailleurs, il afficherait le mauvais niveau. -->
          <Button
            v-if="isCurrent && can('transcripts.view') && student.class === context.level"
            variant="secondary"
            as-child
          >
            <RouterLink :to="{ name: 'transcript', params: { studentId: student.id } }">
              <FileTextIcon /> Voir le bulletin
            </RouterLink>
          </Button>
          <Button v-if="isCurrent && can('students.manage')" variant="destructive" @click="askDelete">
            <Trash2Icon /> Supprimer
          </Button>
        </div>
      </div>

      <div
        class="flex size-44 shrink-0 items-center justify-center border-2 border-border bg-muted font-heading text-5xl font-extrabold"
      >
        {{ initials }}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3">
      <div
        v-for="section in sections"
        :key="section.title"
        class="border-b-2 border-border px-6 py-5 last:border-b-0 md:border-r-2 md:border-b-0 md:last:border-r-0"
      >
        <div class="mb-3 font-heading text-[15px] font-extrabold">{{ section.title }}</div>

        <div
          v-for="row in section.rows"
          :key="row.label"
          class="flex items-center justify-between gap-3 border-b border-border/15 py-2.5 last:border-b-0"
        >
          <span
            class="flex shrink-0 items-center gap-1.5 text-[11px] font-bold tracking-wide text-muted-foreground uppercase"
          >
            <component :is="row.icon" v-if="row.icon" class="size-3" />
            {{ row.label }}
          </span>
          <Badge v-if="row.variant" :variant="row.variant">{{ row.value }}</Badge>
          <span v-else class="text-right text-[13px] font-semibold">{{ row.value }}</span>
        </div>
      </div>
    </div>
  </div>

  <template v-if="student">
    <section class="mt-10">
      <h2 class="mb-4 font-heading text-lg font-extrabold">Parcours</h2>
      <p v-if="journey.length === 0" class="text-sm text-muted-foreground">Aucune année enregistrée.</p>
      <ol v-else class="flex flex-wrap gap-3">
        <li
          v-for="step in journey"
          :key="step.year"
          class="min-w-44 border-2 border-border bg-card px-5 py-4 shadow-brutal-sm"
        >
          <div class="text-xs font-bold text-muted-foreground">{{ formatAcademicYear(step.year) }}</div>
          <div class="mt-1 font-heading text-2xl font-extrabold">{{ step.level }}</div>
          <div class="mt-2 flex flex-wrap gap-1.5">
            <Badge :variant="step.variant">{{ step.label }}</Badge>
            <Badge v-if="step.expired" variant="critical">Dette non rattrapée</Badge>
          </div>
        </li>
      </ol>
    </section>

    <section v-if="can('transcripts.view')" class="mt-10">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="font-heading text-lg font-extrabold">Notes</h2>
        <ToggleGroup
          v-if="isCurrent && gradeLevels.length > 1"
          :model-value="gradeLevel ?? undefined"
          type="single"
          variant="segmented"
          size="sm"
          aria-label="Niveau des notes"
          @update:model-value="(v) => v && (pickedLevel = v as Level)"
        >
          <ToggleGroupItem v-for="level in gradeLevels" :key="level" :value="level">{{ level }}</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <TranscriptGrades
        v-if="isCurrent && gradeLevel"
        :student-id="student.id"
        :level="gradeLevel"
        :current-level="student.class"
      />
      <Empty v-else>
        <EmptyTitle>Notes indisponibles</EmptyTitle>
        <EmptyDescription>Les notes ne s'affichent que pour un étudiant de l'année en cours.</EmptyDescription>
      </Empty>
    </section>
  </template>

  <StudentFormModal v-model:open="formOpen" :student="student ?? null" />
  <ConfirmDialog
    v-if="student"
    v-model:open="deleteOpen"
    title="Supprimer cet étudiant ?"
    :description="`${studentFullName(student)} sera définitivement supprimé(e). Cette action est irréversible.`"
    confirm-label="Supprimer"
    destructive
    :pending="deleteMutation.isPending.value"
    @confirm="confirmDelete"
  >
    <Alert v-if="deleteError" variant="destructive">{{ deleteError }}</Alert>
  </ConfirmDialog>
</template>
