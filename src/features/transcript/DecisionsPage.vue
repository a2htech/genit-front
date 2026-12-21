<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { BanIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { Card } from '@/design-system/ui/card'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Input } from '@/design-system/ui/input'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/design-system/ui/select'
import { Skeleton, StatCardSkeleton, TableRowsSkeleton } from '@/design-system/ui/skeleton'
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '@/design-system/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { useContextStore, useCurrentAcademicYearQuery } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { studentFullName, useStudentsQuery } from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatAcademicYear } from '@/shared/utils/format'
import { downloadDecisionLists, downloadTranscriptsArchive, type DecisionListsFormat } from './transcript.api'
import { useAnnualResultsQuery, useCalculateAnnualResultsForClassMutation } from './transcript.queries'
import { decisionListLabel, decisionListOf, decisionListsFor, type DecisionList } from './transcript.types'

const router = useRouter()
const context = useContextStore()
const { can } = usePermissions()
const errorMessage = ref<string | null>(null)

// Aucun endpoint ne liste les années : on propose de l'année en cours jusqu'à la plus ancienne en base.
const FIRST_CLASS_YEAR = 2017
const { data: currentYear } = useCurrentAcademicYearQuery()
const yearOptions = computed(() => {
  const latest = currentYear.value?.year ?? FIRST_CLASS_YEAR
  return Array.from({ length: latest - FIRST_CLASS_YEAR + 1 }, (_, i) => latest - i)
})
const selectedYear = ref<number | null>(null)
const pastYear = computed(() =>
  selectedYear.value !== null && selectedYear.value !== currentYear.value?.year ? selectedYear.value : undefined,
)

const { data: annualResults, isPending: resultsPending, error: resultsError } = useAnnualResultsQuery(pastYear)
const { data: students, isPending: studentsPending } = useStudentsQuery()
const isPending = computed(() => resultsPending.value || studentsPending.value)

const calculateMutation = useCalculateAnnualResultsForClassMutation()

async function recalculate() {
  errorMessage.value = null
  try {
    await calculateMutation.mutateAsync()
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  }
}

const exporting = ref<DecisionListsFormat | 'zip' | null>(null)
const hasTranscripts = computed(() =>
  pastYear.value ? !!annualResults.value?.length : (students.value?.some((s) => s.registered) ?? false),
)

async function runExport(format: DecisionListsFormat | 'zip') {
  errorMessage.value = null
  exporting.value = format
  try {
    await (format === 'zip'
      ? downloadTranscriptsArchive(context.level!, pastYear.value)
      : downloadDecisionLists(context.level!, format, pastYear.value))
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  } finally {
    exporting.value = null
  }
}

const studentsById = computed(() => new Map((students.value ?? []).map((s) => [s.id, s])))

const listCards = computed(() =>
  decisionListsFor(context.level!).map((list) => ({
    list,
    label: decisionListLabel(list, context.level!),
    count: (annualResults.value ?? []).filter((r) => decisionListOf(r) === list).length,
  })),
)
const statsGridClass = computed(() => (listCards.value.length >= 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'))

const LIST_VARIANTS: Record<DecisionList, 'success' | 'warning' | 'destructive' | 'critical'> = {
  admitted: 'success',
  cumulants: 'warning',
  repeaters: 'destructive',
  not_reenrolled: 'critical',
}

const selected = ref<DecisionList | 'all'>('all')
watch(listCards, (cards) => {
  if (selected.value !== 'all' && !cards.some((c) => c.list === selected.value)) selected.value = 'all'
})

// Cliquer l'onglet actif le désélectionnerait : un filtre reste toujours actif.
function selectList(value: unknown) {
  if (value) selected.value = value as DecisionList | 'all'
}

const search = ref('')

// Le back trie par nom, comme dans le fichier exporté.
const rows = computed(() => {
  const term = search.value.toLowerCase().trim()
  return (annualResults.value ?? [])
    .map((result) => ({
      result,
      list: decisionListOf(result),
      student: studentsById.value.get(result.student_id) ?? null,
    }))
    .filter((row) => selected.value === 'all' || row.list === selected.value)
    .filter((row) => !term || (row.student ? studentFullName(row.student) : '').toLowerCase().includes(term))
})
const showsList = computed(() => selected.value === 'all')
const showsDebts = computed(() => selected.value !== 'admitted')
const columnCount = computed(() => 1 + Number(showsList.value) + Number(showsDebts.value))

function openTranscript(studentId: number) {
  router.push({ name: 'transcript', params: { studentId: String(studentId) } })
}
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="font-heading text-2xl font-extrabold">Résultats — {{ context.level }}</h1>
        <Select
          :model-value="String(selectedYear ?? currentYear?.year ?? '')"
          @update:model-value="selectedYear = Number($event)"
        >
          <SelectTrigger class="w-36" aria-label="Année universitaire"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem v-for="year in yearOptions" :key="year" :value="String(year)">
                {{ formatAcademicYear(year) }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div class="flex flex-wrap gap-3">
        <Button variant="secondary" :disabled="!!exporting || !annualResults?.length" @click="runExport('xlsx')">
          {{ exporting === 'xlsx' ? 'Export en cours…' : 'Exporter en Excel' }}
        </Button>
        <Button variant="secondary" :disabled="!!exporting || !annualResults?.length" @click="runExport('pdf')">
          {{ exporting === 'pdf' ? 'Export en cours…' : 'Exporter en PDF' }}
        </Button>
        <Button
          v-if="can('transcripts.view')"
          variant="secondary"
          :disabled="!!exporting || !hasTranscripts"
          @click="runExport('zip')"
        >
          {{ exporting === 'zip' ? 'Export en cours…' : 'Exporter les fiches (ZIP)' }}
        </Button>
        <Button
          v-if="can('results.calculate') && !pastYear"
          variant="secondary"
          :disabled="calculateMutation.isPending.value"
          @click="recalculate"
        >
          {{ calculateMutation.isPending.value ? 'Calcul en cours…' : 'Recalculer les résultats' }}
        </Button>
      </div>
    </div>

    <Alert v-if="errorMessage" variant="destructive" class="mb-4">{{ errorMessage }}</Alert>
    <Alert v-else-if="resultsError" variant="destructive" class="mb-4">{{ apiErrorMessage(resultsError) }}</Alert>

    <template v-if="isPending">
      <div class="mb-5.5 grid grid-cols-2 gap-4" :class="statsGridClass">
        <StatCardSkeleton
          v-for="card in listCards"
          :key="card.list"
          :label="card.label"
          class="px-4 py-3"
          value-class="h-8 w-14"
        />
      </div>
      <Skeleton class="mb-4 h-9 w-72" />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Étudiant</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRowsSkeleton :rows="5" :columns="1" />
        </TableBody>
      </Table>
    </template>

    <template v-else-if="!resultsError">
      <Empty v-if="pastYear && (annualResults ?? []).length === 0">
        <EmptyTitle>Aucune décision en {{ formatAcademicYear(pastYear) }}</EmptyTitle>
        <EmptyDescription>Aucun étudiant n'a eu de décision à ce niveau cette année-là.</EmptyDescription>
      </Empty>

      <Empty v-else-if="(annualResults ?? []).length === 0">
        <EmptyTitle>Aucun résultat calculé</EmptyTitle>
        <EmptyDescription v-if="can('results.calculate')">
          Cliquez sur « Recalculer les résultats » pour générer les décisions annuelles de cette classe.
        </EmptyDescription>
        <EmptyDescription v-else>
          Les décisions annuelles de cette classe n'ont pas encore été calculées.
        </EmptyDescription>
      </Empty>

      <template v-else>
        <div class="mb-5.5 grid grid-cols-2 gap-4" :class="statsGridClass">
          <Card v-for="card in listCards" :key="card.list" class="px-4 py-3">
            <div class="text-xs font-extrabold text-muted-foreground uppercase">{{ card.label }}</div>
            <div class="font-heading text-3xl font-extrabold">{{ card.count }}</div>
          </Card>
        </div>

        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <ToggleGroup :model-value="selected" type="single" variant="outline" @update:model-value="selectList">
            <ToggleGroupItem value="all" size="sm">Tous</ToggleGroupItem>
            <ToggleGroupItem v-for="card in listCards" :key="card.list" :value="card.list" size="sm">
              {{ card.label }}
            </ToggleGroupItem>
          </ToggleGroup>
          <Input
            v-model="search"
            type="search"
            placeholder="Rechercher par nom ou prénom…"
            aria-label="Nom ou prénom"
            class="w-72"
          />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Étudiant</TableHead>
              <TableHead v-if="showsList" class="w-56">Liste</TableHead>
              <TableHead v-if="showsDebts">Matières non acquises</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableEmpty v-if="rows.length === 0" :colspan="columnCount">
              <div class="text-center text-sm font-semibold text-muted-foreground">
                {{
                  search.trim() ? 'Aucun étudiant ne correspond à cette recherche.' : 'Aucun étudiant dans cette liste.'
                }}
              </div>
            </TableEmpty>
            <TableRow
              v-for="row in rows"
              :key="row.result.id"
              interactive
              @click="openTranscript(row.result.student_id)"
            >
              <TableCell>
                {{ row.student ? studentFullName(row.student) : `Étudiant #${row.result.student_id}` }}
              </TableCell>
              <TableCell v-if="showsList">
                <Badge :variant="LIST_VARIANTS[row.list]">
                  <BanIcon v-if="row.list === 'not_reenrolled'" aria-hidden="true" class="size-3" />
                  {{ decisionListLabel(row.list, context.level!) }}
                </Badge>
              </TableCell>
              <TableCell v-if="showsDebts">
                <div class="flex flex-wrap gap-1.5">
                  <Badge v-for="subj in row.result.failed_subjects" :key="subj.id" variant="destructive">
                    {{ subj.name }}
                  </Badge>
                  <span v-if="row.result.failed_subjects.length === 0" class="text-xs opacity-50">—</span>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </template>
    </template>
  </div>
</template>
