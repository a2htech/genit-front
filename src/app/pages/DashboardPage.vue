<script setup lang="ts">
import { computed, ref } from 'vue'
import { InfoIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/design-system/ui/alert'
import { Button } from '@/design-system/ui/button'
import { BarChart, StackedBar } from '@/design-system/ui/chart'
import { Skeleton } from '@/design-system/ui/skeleton'
import { StatTile } from '@/design-system/ui/stat-tile'
import { LEVELS } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { isFullDashboard, useDashboardQuery } from '@/features/dashboard'
import { ScoreTaskList, useScoreTasks, type ExamSession } from '@/features/score'
import { ACADEMIC_STATUS_CODES, ACADEMIC_STATUS_LABELS, ACADEMIC_STATUS_VARIANTS } from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatNumber } from '@/shared/utils/format'

const { data, isPending } = useDashboardQuery()
const { can, hasAccess } = usePermissions()

const full = computed(() => (data.value && isFullDashboard(data.value) ? data.value : null))

const canScoreAll = computed(() => can('scores.manage-all'))
const session = ref<ExamSession>('normale')
const {
  subjects,
  tasks,
  isPending: tasksPending,
  isLoadingError: tasksFailed,
  error: tasksError,
} = useScoreTasks(session)
const completeCount = computed(() => subjects.value.filter((subject) => subject.state === 'complete').length)

const title = computed(() => {
  if (!canScoreAll.value || tasksFailed.value) return 'Tableau de bord'
  if (tasksPending.value) return 'Matières à noter'
  if (tasks.value.length === 0) return 'Tout est noté'
  return `${tasks.value.length} matière${tasks.value.length > 1 ? 's' : ''} à noter`
})

const studentsByClass = computed(() =>
  LEVELS.map((level) => ({ label: level.value, value: data.value?.students.byClass[level.value] ?? 0 })),
)

const averageScore = computed(() =>
  full.value?.scores.averageScore?.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
)

const statusSegments = computed(() => {
  const byStatus = full.value?.annualResults.byStatus
  if (!byStatus) return []
  return ACADEMIC_STATUS_CODES.map((code) => ({
    key: code,
    label: ACADEMIC_STATUS_LABELS[code],
    value: byStatus[code] ?? 0,
    variant: ACADEMIC_STATUS_VARIANTS[code],
  }))
})

const counters = computed(() => {
  if (!data.value) return []
  const { teachingUnits, subjects: subjectCount } = data.value.catalog
  const catalog = [
    { label: "Unités d'enseignement", value: formatNumber(teachingUnits) },
    { label: 'Matières', value: formatNumber(subjectCount) },
  ]
  if (!full.value) return catalog
  const { scores, annualResults } = full.value
  return [
    ...catalog,
    { label: 'Notes saisies', value: formatNumber(scores.totalEntered) },
    { label: 'Redoublement', value: `${Math.round(scores.retakeRate * 100)} %` },
    { label: 'Résultats calculés', value: formatNumber(annualResults.calculated) },
    { label: 'Résultats à calculer', value: formatNumber(annualResults.pending) },
    {
      label: annualResults.expiredCumul > 0 ? 'Cumuls expirés à régulariser' : 'Cumuls expirés',
      value: formatNumber(annualResults.expiredCumul),
    },
  ]
})
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-center justify-between gap-4 lg:mb-8">
      <h1 class="page-title">{{ title }}</h1>
      <Button v-if="!canScoreAll && can('scores.manage-own')" as-child>
        <RouterLink :to="{ name: 'scores' }">Saisir des notes</RouterLink>
      </Button>
    </div>

    <Alert v-if="!hasAccess" class="mb-8">
      <InfoIcon aria-hidden="true" />
      <AlertTitle>Votre compte n'a pas encore d'accès</AlertTitle>
      <AlertDescription>
        Les compteurs ci-dessous sont publics. Pour saisir des notes ou consulter les dossiers, demandez à
        l'administration de vous attribuer un rôle.
      </AlertDescription>
    </Alert>

    <div class="grid items-start gap-x-14 gap-y-10" :class="canScoreAll && 'xl:grid-cols-[minmax(0,1fr)_19rem]'">
      <template v-if="canScoreAll">
        <Alert v-if="tasksFailed" variant="destructive">
          Les matières à noter n'ont pas pu être chargées. {{ apiErrorMessage(tasksError) }}
        </Alert>
        <ScoreTaskList
          v-else
          v-model:session="session"
          :tasks="tasks"
          :complete-count="completeCount"
          :pending="tasksPending"
        />
      </template>

      <div v-if="isPending" class="grid gap-4">
        <Skeleton v-for="i in 3" :key="i" class="h-28" />
      </div>
      <div
        v-else-if="data"
        class="grid items-start gap-x-14 gap-y-8 md:grid-cols-2"
        :class="canScoreAll && 'xl:grid-cols-1'"
      >
        <StatTile label="Étudiants" :value="formatNumber(data.students.total)">
          <BarChart :data="studentsByClass" />
        </StatTile>
        <StatTile v-if="full" label="Moyenne générale" :value="averageScore ?? '—'" :unit="averageScore && '/20'" />
        <StatTile v-if="full" label="Décisions de fin d'année">
          <StackedBar :segments="statusSegments" />
        </StatTile>
        <dl>
          <div
            v-for="counter in counters"
            :key="counter.label"
            class="flex justify-between gap-4 border-t border-border/15 py-2.5 first:border-t-0 first:pt-0"
          >
            <dt class="text-muted-foreground">{{ counter.label }}</dt>
            <dd class="font-bold tabular-nums">{{ counter.value }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </div>
</template>
