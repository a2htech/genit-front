<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRightIcon, HexagonIcon, InfoIcon } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@/design-system/ui/alert'
import { BarChart, StackedBar } from '@/design-system/ui/chart'
import { PageAction, PageActionButton } from '@/design-system/ui/page-action'
import { Skeleton } from '@/design-system/ui/skeleton'
import { StatTile } from '@/design-system/ui/stat-tile'
import { LEVELS } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { isFullDashboard, useDashboardQuery } from '@/features/dashboard'
import { ScoreCubes, ScoreTaskList, SessionToggle, useScoreTasks, type ExamSession } from '@/features/score'
import { ACADEMIC_STATUS_CODES, ACADEMIC_STATUS_LABELS, ACADEMIC_STATUS_VARIANTS } from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatNumber } from '@/shared/utils/format'

const { data, isPending } = useDashboardQuery()
const { can, hasAccess } = usePermissions()

const full = computed(() => (data.value && isFullDashboard(data.value) ? data.value : null))

const canScoreAll = computed(() => can('scores.manage-all'))
const session = ref<ExamSession>('normale')
const { tasks, isPending: tasksPending, isLoadingError: tasksFailed, error: tasksError } = useScoreTasks(session)
const emptyCount = computed(() => tasks.value.filter((task) => task.state === 'none').length)
const partialCount = computed(() => tasks.value.length - emptyCount.value)

const title = computed(() => {
  if (!canScoreAll.value || tasksFailed.value) return 'Tableau de\u00a0bord'
  if (tasksPending.value) return 'Matières à noter'
  if (tasks.value.length === 0) return 'Tout est noté'
  return `${tasks.value.length}\u00a0matière${tasks.value.length > 1 ? 's' : ''} à noter`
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
    <!-- Sur toute la largeur de l'écran : le cadre de la page coupe ce qui dépasse. -->
    <section class="-mx-[50vw] -mt-5 mb-7 border-b-2 border-border px-[50vw] graph-paper lg:-mt-9 lg:mb-9">
      <div class="flex items-end justify-between gap-8 pt-7 pb-6 lg:pt-13 lg:pb-10">
        <div class="max-sm:w-full">
          <h1
            class="max-w-[9ch] font-heading text-[clamp(3.2rem,2.2rem+6.4vw,7.75rem)] leading-[0.9] font-medium tracking-[-0.038em]"
          >
            {{ title }}
          </h1>
          <div v-if="canScoreAll && !tasksFailed" class="mt-6 grid gap-4 lg:mt-9 lg:gap-5">
            <div
              v-if="tasksPending || tasks.length > 0"
              class="flex min-h-7 flex-wrap gap-x-7 gap-y-2 font-medium lg:text-lg"
            >
              <p v-if="emptyCount > 0" class="flex items-center gap-2.5">
                <HexagonIcon class="size-5 fill-destructive" aria-hidden="true" /> {{ emptyCount }} sans note
              </p>
              <p v-if="partialCount > 0" class="flex items-center gap-2.5">
                <HexagonIcon class="size-5 fill-warning" aria-hidden="true" /> {{ partialCount }} à terminer
              </p>
            </div>
            <SessionToggle v-model="session" class="justify-self-start" />
          </div>
        </div>
        <ScoreCubes v-if="tasks.length > 0" :tasks="tasks" />
      </div>
    </section>

    <Alert v-if="!hasAccess" class="mb-9">
      <InfoIcon aria-hidden="true" />
      <AlertTitle>Votre compte n'a pas encore d'accès</AlertTitle>
      <AlertDescription>
        Les compteurs ci-dessous sont publics. Pour saisir des notes ou consulter les dossiers, demandez à
        l'administration de vous attribuer un rôle.
      </AlertDescription>
    </Alert>

    <template v-if="canScoreAll">
      <Alert v-if="tasksFailed" variant="destructive" class="mb-9">
        Les matières à noter n'ont pas pu être chargées. {{ apiErrorMessage(tasksError) }}
      </Alert>
      <ScoreTaskList v-else :tasks="tasks" :pending="tasksPending" class="mb-9 lg:mb-13" />
    </template>

    <Skeleton v-if="isPending" class="h-72" />
    <template v-else-if="data">
      <dl
        class="grid divide-y-2 divide-border border-y-2 border-border *:py-5 xl:divide-x-2 xl:divide-y-0 xl:*:px-8 xl:*:first:pl-0 xl:*:last:pr-0"
        :class="full && 'xl:grid-cols-[1.1fr_0.8fr_1.5fr]'"
      >
        <StatTile label="Étudiants" :value="formatNumber(data.students.total)">
          <BarChart :data="studentsByClass" />
        </StatTile>
        <StatTile v-if="full" label="Moyenne générale" :value="averageScore ?? '—'" :unit="averageScore && '/20'" />
        <StatTile v-if="full" label="Décisions de fin d'année">
          <StackedBar :segments="statusSegments" />
        </StatTile>
      </dl>
      <dl class="mt-6 grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="counter in counters"
          :key="counter.label"
          class="flex justify-between gap-4 border-b border-border/25 py-3"
        >
          <dt class="text-muted-foreground">{{ counter.label }}</dt>
          <dd class="font-semibold tabular-nums">{{ counter.value }}</dd>
        </div>
      </dl>
    </template>

    <PageAction v-if="can('scores.manage-own')">
      <PageActionButton as-child>
        <RouterLink :to="{ name: 'scores' }" class="no-underline">Saisir des notes <ArrowRightIcon /></RouterLink>
      </PageActionButton>
    </PageAction>
  </div>
</template>
