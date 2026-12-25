<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { DownloadIcon, RefreshCwIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge, type StatusVariant } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/design-system/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { PageAction, PageActionButton } from '@/design-system/ui/page-action'
import { SearchField } from '@/design-system/ui/search-field'
import { Skeleton, TableRowsSkeleton } from '@/design-system/ui/skeleton'
import {
  Table,
  TableArrowCell,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { useContextStore } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { matchesStudent, useStudentsQuery, type AnnualResult } from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatSubjectName } from '@/shared/utils/format'
import { downloadDecisionLists, downloadTranscriptsArchive, type DecisionListsFormat } from './transcript.api'
import { useAnnualResultsQuery, useCalculateAnnualResultsForClassMutation } from './transcript.queries'
import { decisionListLabel, decisionListOf, decisionListsFor, type DecisionList } from './transcript.types'

const router = useRouter()
const context = useContextStore()
const { can } = usePermissions()
const errorMessage = ref<string | null>(null)

const { data: annualResults, isPending: resultsPending } = useAnnualResultsQuery()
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

const exporting = ref(false)
const hasRegistered = computed(() => students.value?.some((s) => s.registered) ?? false)

async function runExport(format: DecisionListsFormat | 'zip') {
  errorMessage.value = null
  exporting.value = true
  try {
    await (format === 'zip'
      ? downloadTranscriptsArchive(context.level!)
      : downloadDecisionLists(context.level!, format))
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  } finally {
    exporting.value = false
  }
}

const studentsById = computed(() => new Map((students.value ?? []).map((s) => [s.id, s])))

const tabs = computed(() => {
  const results = annualResults.value ?? []
  return [
    { value: 'all', label: 'Tous', count: results.length },
    ...decisionListsFor(context.level!).map((list) => ({
      value: list,
      label: decisionListLabel(list, context.level!),
      count: results.filter((r) => decisionListOf(r) === list).length,
    })),
  ]
})

const LIST_VARIANTS: Record<DecisionList, StatusVariant> = {
  admitted: 'success',
  cumulants: 'warning',
  repeaters: 'failure',
  not_reenrolled: 'alert',
}

const selected = ref<DecisionList | 'all'>('all')
watch(tabs, (current) => {
  if (!current.some((tab) => tab.value === selected.value)) selected.value = 'all'
})

// Cliquer l'onglet actif le désélectionnerait : un filtre reste toujours actif.
function selectList(value: unknown) {
  if (value) selected.value = value as DecisionList | 'all'
}

const search = ref('')

// Le back trie par nom, comme dans le fichier exporté.
const rows = computed(() =>
  (annualResults.value ?? [])
    .map((result) => ({
      result,
      list: decisionListOf(result),
      student: studentsById.value.get(result.student_id) ?? null,
    }))
    .filter((row) => selected.value === 'all' || row.list === selected.value)
    .filter(({ student }) => (student ? matchesStudent(student, search.value) : !search.value.trim())),
)
const showsList = computed(() => selected.value === 'all')
const showsDebts = computed(() => selected.value !== 'admitted')
const columnCount = computed(() => 2 + Number(showsList.value) + Number(showsDebts.value))

const debtNames = (result: AnnualResult) =>
  result.failed_subjects.map((subject) => formatSubjectName(subject.name)).join(', ')

function openTranscript(studentId: number) {
  router.push({ name: 'transcript', params: { studentId: String(studentId) } })
}
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mb-7">
      <h1 class="page-title max-sm:w-full lg:mr-4">Résultats</h1>
      <SearchField
        v-if="annualResults?.length"
        v-model="search"
        label="Nom ou prénom"
        class="sm:max-w-64 lg:max-w-88"
      />
      <Button
        v-if="can('results.calculate')"
        variant="outline"
        emphasis="compact"
        class="sm:ml-auto"
        :disabled="calculateMutation.isPending.value"
        @click="recalculate"
      >
        <RefreshCwIcon /> {{ calculateMutation.isPending.value ? 'Calcul en cours…' : 'Recalculer' }}
      </Button>
    </div>

    <!-- Suit le défilement : le bouton d'export, dans la barre du bas, reste toujours à portée. -->
    <div v-if="errorMessage" class="sticky top-4 z-20 mb-4 bg-background">
      <Alert variant="destructive">{{ errorMessage }}</Alert>
    </div>

    <template v-if="isPending">
      <Skeleton class="h-15" />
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

    <template v-else>
      <Empty v-if="(annualResults ?? []).length === 0">
        <EmptyTitle>Aucun résultat calculé</EmptyTitle>
        <EmptyDescription v-if="can('results.calculate')">
          Cliquez sur « Recalculer » pour générer les décisions annuelles de cette classe.
        </EmptyDescription>
        <EmptyDescription v-else>
          Les décisions annuelles de cette classe n'ont pas encore été calculées.
        </EmptyDescription>
      </Empty>

      <template v-else>
        <ToggleGroup
          :model-value="selected"
          type="single"
          variant="outline"
          aria-label="Liste officielle"
          class="-mb-0.5 w-full flex-wrap"
          @update:model-value="selectList"
        >
          <ToggleGroupItem
            v-for="tab in tabs"
            :key="tab.value"
            :value="tab.value"
            class="grow justify-between gap-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground lg:h-15 lg:px-5"
          >
            {{ tab.label }}
            <span class="font-heading text-2xl font-medium tracking-tight lg:text-[1.9rem]">{{ tab.count }}</span>
          </ToggleGroupItem>
        </ToggleGroup>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Étudiant</TableHead>
              <TableHead v-if="showsList">Décision</TableHead>
              <TableHead v-if="showsDebts">Matières non acquises</TableHead>
              <TableHead class="max-sm:hidden" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableEmpty v-if="rows.length === 0" :colspan="columnCount">
              <div class="text-center text-muted-foreground">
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
                <template v-if="row.student">
                  <span class="font-bold">{{ row.student.last_name }}</span> {{ row.student.first_name }}
                </template>
                <template v-else>Étudiant #{{ row.result.student_id }}</template>
              </TableCell>
              <TableCell v-if="showsList">
                <Badge :variant="LIST_VARIANTS[row.list]">{{ decisionListLabel(row.list, context.level!) }}</Badge>
              </TableCell>
              <TableCell v-if="showsDebts" class="min-w-60 max-sm:min-w-100">
                <template v-if="row.result.failed_subjects.length > 0">
                  <span class="mr-2 font-bold">{{ row.result.failed_subjects.length }}</span>
                  <span class="text-muted-foreground">{{ debtNames(row.result) }}</span>
                </template>
                <span v-else class="text-muted-foreground">—</span>
              </TableCell>
              <TableArrowCell />
            </TableRow>
          </TableBody>
        </Table>
      </template>
    </template>

    <PageAction>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <PageActionButton :disabled="exporting">
            {{ exporting ? 'Export en cours…' : 'Exporter les résultats' }} <DownloadIcon />
          </PageActionButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" class="w-72">
          <DropdownMenuItem :disabled="!annualResults?.length" @select="runExport('xlsx')">
            Les listes en Excel
          </DropdownMenuItem>
          <DropdownMenuItem :disabled="!annualResults?.length" @select="runExport('pdf')">
            Les listes en PDF
          </DropdownMenuItem>
          <DropdownMenuItem v-if="can('transcripts.view')" :disabled="!hasRegistered" @select="runExport('zip')">
            Les fiches (ZIP)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </PageAction>
  </div>
</template>
