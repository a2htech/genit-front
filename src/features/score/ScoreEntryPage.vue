<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronDownIcon, DownloadIcon, Trash2Icon, XIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { ConfirmDialog } from '@/design-system/ui/confirm-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/design-system/ui/dropdown-menu'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Input } from '@/design-system/ui/input'
import { TableRowsSkeleton } from '@/design-system/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system/ui/table'
import { useContextStore, useCurrentAcademicYearQuery } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { useTeachingUnitsQuery, type Subject } from '@/features/teaching-unit'
import { studentFullName, type Student } from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { registerUnsavedGuard } from '@/shared/lib/unsaved-changes'
import { formatScore, formatSubjectName, isFailingScore } from '@/shared/utils/format'
import RetakeStudentCombobox from './RetakeStudentCombobox.vue'
import ScoreEntryFilters from './ScoreEntryFilters.vue'
import ScoreTodoList from './ScoreTodoList.vue'
import { downloadScoreSheet } from './score.api'
import {
  useDeleteScoreMutation,
  useEligibleStudentsQuery,
  useSaveScoresMutation,
  useScoreProgressQuery,
} from './score.queries'
import { isDeliberated, progressState, sessionProgress, type ExamSession } from './score.types'

const route = useRoute()
const context = useContextStore()
const errorMessage = ref<string | null>(null)

const { data: currentYear } = useCurrentAcademicYearQuery()
const classYear = computed(() => currentYear.value?.year ?? null)

const { me, can } = usePermissions()
const canManageAllScores = computed(() => can('scores.manage-all'))
// Sinon, le back refuse les notes d'une matière qui n'est pas la sienne.
const managesScoresOf = (subject: Subject) => canManageAllScores.value || subject.user_id === me.value?.clerk_id

const { data: teachingUnits, isPending: unitsPending } = useTeachingUnitsQuery()
const { data: progress, isPending: progressPending } = useScoreProgressQuery()
const isPending = computed(() => unitsPending.value || progressPending.value)
/** Les UE portent les matières de toutes les années ; l'avancement, seulement celles à noter cette année. */
const isGradedThisYear = (subject: Subject) =>
  !progress.value || progress.value.some((p) => p.subject_id === subject.id)
const unitsWithSubjects = computed(() =>
  (teachingUnits.value ?? [])
    .map((u) => ({ ...u, subjects: u.subjects.filter((s) => managesScoresOf(s) && isGradedThisYear(s)) }))
    .filter((u) => u.subjects.length > 0),
)
const subjects = computed(() => unitsWithSubjects.value.flatMap((u) => u.subjects))
const hasNoSubject = computed(() => !isPending.value && subjects.value.length === 0)

/** Le tableau de bord ouvre une matière et une session précises ; sinon, la première matière du niveau. */
const selectedId = ref<number | null>(Number(route.query.subject) || null)
const session = ref<ExamSession>(route.query.session === 'rattrapage' ? 'rattrapage' : 'normale')
const currentSubject = computed(
  () => subjects.value.find((s) => s.id === selectedId.value) ?? subjects.value[0] ?? null,
)
const subjectId = computed(() => currentSubject.value?.id ?? null)
const isRattrapage = computed(() => session.value === 'rattrapage')

const { data: eligibleStudents, isPending: eligibleStudentsPending } = useEligibleStudentsQuery(subjectId)
const saveMutation = useSaveScoresMutation(subjectId)
const deleteMutation = useDeleteScoreMutation(subjectId)

const progressBySubject = computed(
  () => new Map((progress.value ?? []).map((p) => [p.subject_id, sessionProgress(p, session.value)])),
)
/** Les matières sans aucune note d'abord, puis les incomplètes, chacune dans l'ordre du programme. */
const todoSubjects = computed(() => {
  const inState = (state: string) =>
    subjects.value.filter((s) => {
      const counts = progressBySubject.value.get(s.id)
      return counts && progressState(counts) === state
    })
  return [...inState('none'), ...inState('partial')]
})
const nextSubject = computed(() => todoSubjects.value.find((s) => s.id !== subjectId.value) ?? null)

/** Étudiants ajoutés manuellement (rattrapage volontaire), en plus de la liste retournée par le back. */
const addedStudents = ref<Student[]>([])

/** Brouillon local des notes saisies ou corrigées, tant qu'elles n'ont pas été envoyées. */
const drafts = ref<Record<number, number | null>>({})

function discardChanges() {
  drafts.value = {}
  addedStudents.value = []
}
watch([subjectId, session], discardChanges)

const rows = computed(() => {
  const sessionStudents = isRattrapage.value
    ? (eligibleStudents.value?.retakeSession ?? [])
    : (eligibleStudents.value?.regularSession ?? [])
  const base = sessionStudents.map((s) => ({
    studentId: Number(s.id),
    student: s,
    existing: s.score,
    isAdded: false,
    isOptional: s.acquired_before,
  }))
  if (!isRattrapage.value) return base
  const added = addedStudents.value.map((s) => ({
    studentId: s.id,
    student: s,
    existing: null,
    isAdded: true,
    isOptional: false,
  }))
  return [...base, ...added]
})
type ScoreRow = (typeof rows)['value'][number]

/** Les cumulants (niveau réel inférieur au niveau consulté) passent après les étudiants du niveau. */
const levelRows = computed(() => rows.value.filter((r) => r.student.class === context.level))
const orderedRows = computed(() => [...levelRows.value, ...rows.value.filter((r) => r.student.class !== context.level)])

function addStudent(student: Student) {
  addedStudents.value = [...addedStudents.value, student]
}

function removeAddedStudent(studentId: number) {
  addedStudents.value = addedStudents.value.filter((s) => s.id !== studentId)
  delete drafts.value[studentId]
}

/** Le brouillon dès que la ligne a été touchée, sinon la note déjà enregistrée. */
function currentValue(row: ScoreRow): number | null {
  return row.studentId in drafts.value ? (drafts.value[row.studentId] ?? null) : (row.existing?.score ?? null)
}

function isOutOfRange(row: ScoreRow): boolean {
  const value = currentValue(row)
  return value !== null && (!Number.isFinite(value) || value < 0 || value > 20)
}

// Une ligne ABS (note enregistrée à vide) compte comme saisie, au même titre qu'une note chiffrée.
const isFilled = (row: ScoreRow) => row.existing !== null || currentValue(row) !== null
const filledCount = computed(() => rows.value.filter(isFilled).length)
/** Une case vide attend une note, sauf si l'étudiant a déjà acquis la matière : il la repasse par choix. */
const missingRows = computed(() => rows.value.filter((r) => !isFilled(r) && !r.isOptional))
const absentCount = computed(() => rows.value.filter((r) => r.existing !== null && currentValue(r) === null).length)

/** Lignes touchées dont la valeur diffère de l'enregistré : création, correction ou effacement. */
const pendingChanges = computed(() =>
  rows.value
    .filter((row) => row.studentId in drafts.value)
    .map((row) => ({ row, value: drafts.value[row.studentId] ?? null }))
    .filter(({ row, value }) => (row.existing ? value !== row.existing.score : value !== null)),
)
const hasPendingChanges = computed(() => pendingChanges.value.length > 0)
const hasOutOfRange = computed(() => pendingChanges.value.some(({ row }) => isOutOfRange(row)))

function onScoreInput(studentId: number, raw: string | number) {
  drafts.value[studentId] = raw === '' ? null : Number(raw)
}

function focusNextInput(e: KeyboardEvent, index: number) {
  if (e.key !== 'Enter') return
  e.preventDefault()
  document.getElementById(`grade-input-${index + 1}`)?.focus()
}

interface Selection {
  subjectId: number | null
  session: ExamSession
}

/** Matière ou session demandée alors que des notes ne sont pas enregistrées : attend la confirmation. */
const pendingSelection = ref<Selection | null>(null)

function applySelection(selection: Selection) {
  selectedId.value = selection.subjectId
  session.value = selection.session
  pendingSelection.value = null
}

function select(change: Partial<Selection>) {
  const selection = { subjectId: subjectId.value, session: session.value, ...change }
  if (hasPendingChanges.value) pendingSelection.value = selection
  else applySelection(selection)
}

const unregisterGuard = registerUnsavedGuard(() => hasPendingChanges.value, discardChanges)
onUnmounted(unregisterGuard)

async function save() {
  if (!subjectId.value || classYear.value === null || !hasPendingChanges.value || hasOutOfRange.value) return
  // Une case vide attendue part aussi dans le lot : le back crée alors une note nulle, une absence.
  const created = rows.value.filter((row) => !row.existing && (currentValue(row) !== null || !row.isOptional))
  const updated = pendingChanges.value.filter(({ row }) => row.existing)
  errorMessage.value = null
  try {
    await saveMutation.mutateAsync({
      create:
        created.length > 0
          ? {
              subjectId: subjectId.value,
              session: session.value,
              classYear: classYear.value,
              scores: created.map((row) => ({ student_id: row.studentId, score: currentValue(row) })),
            }
          : null,
      update: updated.map(({ row, value }) => ({ id: row.existing!.id, score: value })),
    })
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
    return
  }
  discardChanges()
}

const deleteTarget = ref<ScoreRow | null>(null)

async function confirmDelete() {
  const row = deleteTarget.value
  if (!row?.existing) return
  errorMessage.value = null
  try {
    await deleteMutation.mutateAsync(row.existing.id)
    delete drafts.value[row.studentId]
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  }
  deleteTarget.value = null
}

const exporting = ref(false)

/** Sans matière, tout le niveau. Seules les notes enregistrées partent dans le fichier. */
async function exportScores(subjectId?: number) {
  errorMessage.value = null
  exporting.value = true
  try {
    await downloadScoreSheet(context.level!, subjectId)
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-295">
    <div class="mb-7 flex flex-wrap items-center justify-between gap-4">
      <h1 class="font-heading text-2xl font-extrabold">Saisie des notes — {{ context.level }}</h1>
      <DropdownMenu v-if="can('scores.view-all')">
        <DropdownMenuTrigger as-child>
          <Button variant="outline" emphasis="compact" class="h-10 bg-card px-4" :disabled="exporting">
            <DownloadIcon class="text-primary" />
            {{ exporting ? 'Export en cours…' : 'Exporter (Excel)' }}
            <ChevronDownIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-72">
          <DropdownMenuItem :disabled="!currentSubject" @select="exportScores(currentSubject?.id)">
            <span class="flex flex-col">
              <span class="font-bold">Cette matière</span>
              <span class="text-xs text-muted-foreground">
                {{ currentSubject ? formatSubjectName(currentSubject.name) : 'Aucune matière choisie' }}
              </span>
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem @select="exportScores()">
            <span class="flex flex-col">
              <span class="font-bold">Tout le niveau</span>
              <span class="text-xs text-muted-foreground">Toutes les matières de {{ context.level }}</span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>

    <Empty v-if="hasNoSubject">
      <EmptyTitle>Aucune matière à saisir en {{ context.level }}</EmptyTitle>
      <EmptyDescription v-if="!canManageAllScores">
        Seules les matières qui vous sont affectées apparaissent ici.
      </EmptyDescription>
    </Empty>

    <div v-else class="grid grid-cols-[minmax(0,1fr)] gap-x-11 lg:grid-cols-[260px_minmax(0,1fr)]">
      <ScoreTodoList
        :subjects="todoSubjects"
        :progress="progressBySubject"
        :current-id="subjectId"
        :pending="isPending"
        @select="(id) => select({ subjectId: id })"
      />

      <section>
        <ScoreEntryFilters
          :subject-id="subjectId"
          :session="session"
          :units="unitsWithSubjects"
          :progress="progressBySubject"
          :pending="isPending"
          @update:subject-id="(id) => select({ subjectId: id })"
          @update:session="(value) => select({ session: value })"
        />

        <Alert v-if="errorMessage" variant="destructive" class="mb-4">{{ errorMessage }}</Alert>

        <Alert v-if="hasOutOfRange" variant="warning" class="mb-4">
          Une note doit être comprise entre 0 et 20. Corrigez les valeurs signalées avant d'enregistrer.
        </Alert>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead class="px-3 sm:px-6">Étudiant</TableHead>
              <TableHead class="w-47 px-3 sm:w-53 sm:px-6"
                ><span class="block w-30 text-center">Note / 20</span></TableHead
              >
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRowsSkeleton
              v-if="isPending || eligibleStudentsPending"
              :rows="6"
              :columns="2"
              :cell-class="['h-4 w-40', 'h-11 w-30']"
            />
            <TableEmpty v-else-if="rows.length === 0" :colspan="2">
              {{ isRattrapage ? 'Personne au rattrapage dans cette matière.' : 'Aucun étudiant pour cette matière.' }}
            </TableEmpty>
            <template v-else>
              <template v-for="(row, index) in orderedRows" :key="row.studentId">
                <TableRow
                  v-if="index === levelRows.length"
                  class="border-b border-border/15 bg-warning/15 hover:bg-warning/15"
                >
                  <TableCell
                    colspan="2"
                    class="px-3 text-xs font-bold tracking-wide text-foreground/70 uppercase sm:px-6"
                  >
                    Étudiants en cumul
                  </TableCell>
                </TableRow>
                <TableRow class="border-b border-border/15">
                  <TableCell class="px-3 py-2 text-base font-medium wrap-anywhere whitespace-normal sm:px-6">
                    {{ studentFullName(row.student) }}
                    <Badge v-if="row.student.class !== context.level" variant="warning" class="ml-2">
                      {{ row.student.class }}
                    </Badge>
                    <Badge v-if="row.isAdded" variant="accent" class="ml-2">Ajouté</Badge>
                    <p v-if="row.isOptional" class="mt-0.5 text-xs font-normal text-muted-foreground">
                      Déjà acquise : la repasser est au choix.
                    </p>
                    <template v-if="row.existing && isDeliberated(row.existing)">
                      <Badge class="ml-2">Délibérée</Badge>
                      <p class="mt-0.5 text-xs font-normal text-muted-foreground">
                        Note obtenue : {{ formatScore(row.existing.original) }}. La corriger ici efface la délibération.
                      </p>
                    </template>
                  </TableCell>
                  <TableCell class="px-3 py-2 sm:px-6">
                    <div class="flex items-center gap-2">
                      <Input
                        :id="`grade-input-${index}`"
                        type="number"
                        :min="0"
                        :max="20"
                        :step="0.5"
                        :aria-label="`Note de ${studentFullName(row.student)}`"
                        :placeholder="row.existing ? 'ABS' : '—'"
                        class="h-11 w-30 text-center text-lg font-bold"
                        :class="[
                          isFailingScore(currentValue(row)) ? 'text-destructive' : '',
                          row.existing ? 'placeholder:text-destructive' : '',
                        ]"
                        :aria-invalid="isOutOfRange(row)"
                        :model-value="currentValue(row) ?? ''"
                        @update:model-value="(v) => onScoreInput(row.studentId, v ?? '')"
                        @keydown="(e: KeyboardEvent) => focusNextInput(e, index)"
                      />
                      <!-- Emplacement réservé sur chaque ligne pour que les champs restent alignés. -->
                      <div class="size-9 shrink-0">
                        <Button
                          v-if="row.isAdded"
                          type="button"
                          variant="ghost"
                          size="icon"
                          emphasis="compact"
                          aria-label="Retirer cet étudiant"
                          @click="removeAddedStudent(row.studentId)"
                        >
                          <XIcon />
                        </Button>
                        <Button
                          v-else-if="row.existing"
                          type="button"
                          variant="ghost"
                          size="icon"
                          emphasis="compact"
                          class="text-muted-foreground hover:text-foreground"
                          aria-label="Supprimer cette note"
                          @click="deleteTarget = row"
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              </template>
            </template>
          </TableBody>
          <TableFooter v-if="isRattrapage">
            <TableRow>
              <TableCell colspan="2" class="px-3 sm:px-6">
                <RetakeStudentCombobox
                  :subject-id="subjectId"
                  :excluded-ids="addedStudents.map((s) => s.id)"
                  @add="addStudent"
                />
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>

        <!-- Collée en bas de l'écran : une classe de L1 dépasse 180 lignes. -->
        <div
          v-if="rows.length > 0"
          class="sticky bottom-0 z-20 -mt-0.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-2 border-border bg-card px-3 py-4 shadow-brutal-md sm:px-6"
        >
          <div role="status">
            <p class="font-bold">
              {{ filledCount }} note{{ filledCount > 1 ? 's' : '' }} sur {{ filledCount + missingRows.length
              }}<template v-if="absentCount > 0">, dont {{ absentCount }} ABS</template>
            </p>
            <p v-if="hasPendingChanges && missingRows.length > 0" class="text-[13px] text-muted-foreground">
              {{
                missingRows.length > 1
                  ? `Les ${missingRows.length} cases vides seront enregistrées ABS.`
                  : 'La case vide sera enregistrée ABS.'
              }}
            </p>
          </div>
          <Button
            v-if="!hasPendingChanges && missingRows.length === 0 && nextSubject"
            variant="secondary"
            @click="select({ subjectId: nextSubject.id })"
          >
            Matière suivante à saisir
          </Button>
          <Button
            v-else
            variant="success"
            :disabled="!hasPendingChanges || hasOutOfRange || saveMutation.isPending.value"
            @click="save"
          >
            Enregistrer
          </Button>
        </div>
      </section>
    </div>

    <ConfirmDialog
      :open="deleteTarget !== null"
      title="Supprimer cette note ?"
      :description="`La note de ${deleteTarget ? studentFullName(deleteTarget.student) : ''} en ${currentSubject?.name ?? ''} ne sera plus affichée.`"
      confirm-label="Supprimer"
      destructive
      :pending="deleteMutation.isPending.value"
      @update:open="deleteTarget = null"
      @confirm="confirmDelete"
    />

    <ConfirmDialog
      :open="pendingSelection !== null"
      title="Notes non enregistrées"
      description="Changer de matière ou de session abandonnera les notes que vous venez de taper."
      confirm-label="Changer quand même"
      destructive
      @update:open="pendingSelection = null"
      @confirm="pendingSelection && applySelection(pendingSelection)"
    />
  </div>
</template>
