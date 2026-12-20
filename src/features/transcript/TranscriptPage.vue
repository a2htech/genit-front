<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router'
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, GavelIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
  ComboboxViewport,
} from '@/design-system/ui/combobox'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Skeleton } from '@/design-system/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { LEVELS, useContextStore, type Level } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { DeliberateScoreDialog, isDeliberated, type DeliberationTarget } from '@/features/score'
import {
  DEFAULT_STUDENT_SORT,
  STUDENT_STATE_LABELS,
  isStudentSortKey,
  studentFullName,
  useFilteredStudents,
  type Student,
  type StudentSort,
} from '@/features/student'
import { apiErrorMessage } from '@/shared/api/errors'
import { formatAverage, formatDate, isFailingScore } from '@/shared/utils/format'
import {
  downloadTranscript,
  downloadTranscriptForClass,
  downloadTranscriptsArchive,
  type TranscriptFileFormat,
} from './transcript.api'
import { useInvalidateStudentTranscripts, useTranscriptQuery } from './transcript.queries'
import {
  MENTION_LABEL_FR,
  STATUS_LABEL_FR,
  type AcademicStatusLabel,
  type Mention,
  type TranscriptScore,
  type TranscriptSubject,
} from './transcript.types'

const route = useRoute()
const router = useRouter()
const context = useContextStore()
const { can } = usePermissions()
const canDeliberate = computed(() => can('scores.deliberate'))

const studentId = computed(() => {
  const raw = route.params.studentId as string | undefined
  return raw ? Number(raw) : null
})

// Recherche transmise par la liste : précédent/suivant parcourent son tableau entier, pas sa seule page affichée.
const listSearch = computed(() => (typeof route.query.search === 'string' ? route.query.search : ''))
// Le tri vient de l'URL lui aussi : sans lui, précédent/suivant suivraient un ordre que la liste n'affiche plus.
const listSort = computed<StudentSort>(() => ({
  key: isStudentSortKey(route.query.sort) ? route.query.sort : DEFAULT_STUDENT_SORT.key,
  dir: route.query.dir === 'desc' ? 'desc' : 'asc',
}))
const { data: students, filtered: listStudents } = useFilteredStudents(listSearch, listSort)
const currentStudent = computed(() => students.value?.find((s) => s.id === studentId.value) ?? null)

const position = computed(() => listStudents.value.findIndex((s) => s.id === studentId.value))
const previousStudent = computed(() => (position.value > 0 ? listStudents.value[position.value - 1] : undefined))
const nextStudent = computed(() => (position.value >= 0 ? listStudents.value[position.value + 1] : undefined))

function siblingLabel(direction: string, s: Student | undefined) {
  return s ? `${direction} : ${studentFullName(s)}` : direction
}

/** Un étudiant choisi dans la recherche sort du parcours de la liste : `query` n'est gardée que par précédent/suivant. */
function openTranscript(s: Student | undefined, query: LocationQueryRaw = {}) {
  if (!s) return
  router.push({ name: 'transcript', params: { studentId: s.id }, query })
}

const levelView = ref<Level | null>(context.level)
watch(studentId, () => {
  levelView.value = context.level
})

const levelIndex = computed(() => LEVELS.findIndex((n) => n.value === context.level))
const levelOptions = computed(() => LEVELS.slice(0, levelIndex.value + 1))
const showLevelSwitcher = computed(() => levelOptions.value.length > 1)

const { data: transcript, isPending } = useTranscriptQuery(studentId, levelView)

// La situation (P/C/R) de la liste ne vaut que pour l'année en cours.
const studentState = computed(() => (levelView.value === context.level ? currentStudent.value?.state : undefined))

// Mot pour mot le PDF (vue pdf.transcript du back), comme l'ancienne fiche.
const CIVILITY: Record<string, string> = { M: 'Monsieur :', F: 'Mademoiselle :' }

const SESSIONS = [
  { key: 'regularSession', label: 'Session normale' },
  { key: 'retakeSession', label: 'Session rattrapage' },
] as const

// « Diplômé(e) » ne se coche qu'au dernier niveau, comme sur le PDF.
const statusChoices = computed<AcademicStatusLabel[]>(() =>
  transcript.value?.student.class === 'M2'
    ? ['PASSED', 'CONDITIONAL', 'FAILED', 'COMPLETED']
    : ['PASSED', 'CONDITIONAL', 'FAILED'],
)

const statusClass: Record<AcademicStatusLabel, string> = {
  PASSED: 'bg-success text-success-foreground',
  CONDITIONAL: 'bg-warning text-warning-foreground',
  FAILED: 'bg-destructive text-destructive-foreground',
  COMPLETED: 'bg-accent text-accent-foreground',
}

function mentionVariant(mention: Mention) {
  return mention === 'NV' ? 'destructive' : 'success'
}

function formatNote(note: TranscriptScore) {
  if (note.absent) return 'ABS'
  return note.score === null ? '' : note.score.toFixed(2)
}

function isFailingNote(note: TranscriptScore) {
  return note.absent || isFailingScore(note.score)
}

function wasRetaken(subject: TranscriptSubject) {
  return subject.retakeSession.absent || subject.retakeSession.score !== null
}

/** Sans rattrapage passé, la colonne rattrapage reporte la note de la normale. */
function retakeColumnNote(subject: TranscriptSubject) {
  return wasRetaken(subject) ? subject.retakeSession : subject.regularSession
}

// Règle métier : seul le rattrapage se délibère.
function canDeliberateSubject(subject: TranscriptSubject) {
  return canDeliberate.value && (isFailingScore(subject.retakeSession.score) || isDeliberated(subject.retakeSession))
}

const deliberationOpen = ref(false)
const deliberationTarget = ref<DeliberationTarget | null>(null)
const invalidateTranscripts = useInvalidateStudentTranscripts(studentId)
// Précédent/suivant du navigateur réutilise la page : la modale ne doit pas suivre sur un autre étudiant.
watch(studentId, () => (deliberationOpen.value = false))

function openDeliberation(subject: TranscriptSubject) {
  if (!studentId.value) return
  deliberationTarget.value = { studentId: studentId.value, subjectId: subject.id, subjectName: subject.name }
  deliberationOpen.value = true
}

const exporting = ref<TranscriptFileFormat | null>(null)
// Même choix de route que useTranscriptQuery : le fichier suit le niveau affiché.
async function exportTranscript(format: TranscriptFileFormat) {
  if (!studentId.value || !levelView.value) return
  exporting.value = format
  try {
    await (levelView.value === context.level
      ? downloadTranscript(studentId.value, format)
      : downloadTranscriptForClass(studentId.value, levelView.value, format))
  } finally {
    exporting.value = null
  }
}

const hasRegistered = computed(() => students.value?.some((s) => s.registered) ?? false)
const exportingAll = ref(false)
const exportAllError = ref<string | null>(null)

async function exportAllTranscripts() {
  exportAllError.value = null
  exportingAll.value = true
  try {
    await downloadTranscriptsArchive(context.level!)
  } catch (e) {
    exportAllError.value = apiErrorMessage(e)
  } finally {
    exportingAll.value = false
  }
}
</script>

<template>
  <div class="mb-5 flex flex-wrap items-center justify-between gap-4">
    <h1 class="font-heading text-2xl font-extrabold">Fiche individuelle de résultats</h1>
    <Button variant="secondary" :disabled="exportingAll || !hasRegistered" @click="exportAllTranscripts">
      {{ exportingAll ? 'Export en cours…' : `Exporter toutes les fiches ${context.level} (ZIP)` }}
    </Button>
  </div>

  <Alert v-if="exportAllError" variant="destructive" class="mb-4">{{ exportAllError }}</Alert>

  <div class="mb-6.5 flex flex-wrap items-center gap-3">
    <Combobox
      :model-value="currentStudent"
      by="id"
      @update:model-value="(s) => openTranscript(s as Student | undefined)"
    >
      <ComboboxAnchor as-child>
        <ComboboxTrigger as-child>
          <Button variant="outline" emphasis="compact" role="combobox" class="min-w-65 justify-between gap-2 bg-card">
            {{ currentStudent ? studentFullName(currentStudent) : 'Rechercher un étudiant…' }}
            <ChevronDownIcon class="size-4 shrink-0 opacity-50" />
          </Button>
        </ComboboxTrigger>
      </ComboboxAnchor>
      <ComboboxList align="start" class="w-75">
        <ComboboxInput placeholder="Nom de l'étudiant…" />
        <ComboboxViewport>
          <ComboboxEmpty>Aucun étudiant trouvé.</ComboboxEmpty>
          <ComboboxItem v-for="s in students ?? []" :key="s.id" :value="s">
            {{ studentFullName(s) }} — #{{ s.id }}
            <ComboboxItemIndicator><CheckIcon /></ComboboxItemIndicator>
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxList>
    </Combobox>

    <ToggleGroup
      v-if="studentId && showLevelSwitcher"
      :model-value="levelView ?? undefined"
      type="single"
      variant="segmented"
      size="sm"
      aria-label="Niveau de la fiche"
      @update:model-value="(v) => v && (levelView = v as Level)"
    >
      <ToggleGroupItem v-for="n in levelOptions" :key="n.value" :value="n.value">{{ n.value }}</ToggleGroupItem>
    </ToggleGroup>

    <nav v-if="position >= 0" aria-label="Navigation entre étudiants" class="ml-auto flex items-center gap-2">
      <Button
        variant="outline"
        emphasis="compact"
        size="sm"
        :disabled="!previousStudent"
        :aria-label="siblingLabel('Précédent', previousStudent)"
        :title="siblingLabel('Précédent', previousStudent)"
        @click="openTranscript(previousStudent, route.query)"
      >
        <ChevronLeftIcon aria-hidden="true" />
        <span class="max-w-40 truncate">{{ previousStudent ? studentFullName(previousStudent) : 'Précédent' }}</span>
      </Button>
      <span class="text-xs font-bold text-muted-foreground tabular-nums">
        {{ position + 1 }} / {{ listStudents.length }}
      </span>
      <Button
        variant="outline"
        emphasis="compact"
        size="sm"
        :disabled="!nextStudent"
        :aria-label="siblingLabel('Suivant', nextStudent)"
        :title="siblingLabel('Suivant', nextStudent)"
        @click="openTranscript(nextStudent, route.query)"
      >
        <span class="max-w-40 truncate">{{ nextStudent ? studentFullName(nextStudent) : 'Suivant' }}</span>
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </nav>
  </div>

  <Empty v-if="!studentId">
    <EmptyTitle>Aucun étudiant sélectionné</EmptyTitle>
    <EmptyDescription>Choisissez un étudiant ci-dessus pour afficher sa fiche.</EmptyDescription>
  </Empty>

  <div v-else-if="isPending" class="border-2 border-border bg-card shadow-brutal-lg">
    <div class="flex items-center justify-between gap-6 border-b-2 border-border px-6 py-5">
      <Skeleton class="h-8 w-64" />
      <Skeleton class="size-14" />
      <Skeleton class="h-8 w-64" />
    </div>
    <Skeleton class="h-12 w-full" />
    <div class="flex flex-col items-center gap-2 border-y-2 border-border px-6 py-5">
      <Skeleton class="h-6 w-80" />
      <Skeleton class="h-4 w-64" />
      <Skeleton class="h-4 w-48" />
    </div>
    <div class="flex flex-col gap-3 p-6">
      <Skeleton class="mx-auto h-6 w-40" />
      <Skeleton class="h-80 w-full" />
    </div>
  </div>

  <Empty v-else-if="!transcript">
    <EmptyTitle>Pas assez de notes à ce niveau</EmptyTitle>
    <EmptyDescription>Ce niveau ne compte pas encore assez de notes saisies pour générer une fiche.</EmptyDescription>
  </Empty>

  <article v-else class="border-2 border-border bg-card shadow-brutal-lg">
    <header
      class="grid grid-cols-[1fr_auto_1fr] items-center gap-6 border-b-2 border-border px-6 py-5 text-xs leading-relaxed font-bold uppercase"
    >
      <div>
        {{ transcript.institution.name }}<br />
        {{ transcript.institution.domain }}
      </div>
      <div class="font-heading text-5xl font-extrabold">{{ transcript.student.class }}</div>
    </header>

    <h2
      class="border-b-2 border-border bg-primary py-3 text-center font-heading text-xl font-extrabold tracking-wide text-primary-foreground uppercase"
    >
      Fiche individuelle de résultats
    </h2>

    <section class="border-b-2 border-border px-6 py-5 text-center">
      <p class="font-heading text-xl font-extrabold">
        {{ CIVILITY[transcript.student.sex ?? ''] }}
        <span class="uppercase">{{ transcript.student.lastName }}</span>
        {{ transcript.student.firstName }}
      </p>
      <p class="mt-1 text-sm">
        Né(e) le : {{ transcript.student.birthday ? formatDate(transcript.student.birthday) : '—' }}
        <template v-if="transcript.student.birthplace">à {{ transcript.student.birthplace }}</template>
      </p>
      <p class="mt-1 text-sm">
        NINE : <span class="font-bold">{{ transcript.student.nine ?? '—' }}</span>
        <abbr v-if="studentState" :title="STUDENT_STATE_LABELS[studentState]" class="no-underline">
          ({{ studentState }})
        </abbr>
      </p>
    </section>

    <div class="p-6">
      <p class="text-xs text-muted-foreground">
        <template v-for="(label, code) in MENTION_LABEL_FR" :key="code">
          <span class="font-bold text-foreground">{{ code }}</span> : {{ label }}.&nbsp;
        </template>
      </p>

      <section v-for="sem in transcript.semesters" :key="sem.number" class="mt-8">
        <h3
          class="mb-4 text-center font-heading text-lg font-extrabold uppercase underline decoration-2 underline-offset-4"
        >
          Semestre {{ sem.number }}
        </h3>

        <Table class="min-w-240 table-fixed border-collapse">
          <colgroup>
            <col class="w-[24%]" />
            <col class="w-[6%]" />
            <col class="w-[6%]" />
            <col class="w-[4%]" />
            <template v-for="session in SESSIONS" :key="session.key">
              <col :class="session.key === 'retakeSession' ? 'w-[10%]' : 'w-[8%]'" />
              <col class="w-[7%]" />
              <col class="w-[7%]" />
              <col class="w-[7%]" />
            </template>
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHead rowspan="2" class="h-auto py-2">Enseignements</TableHead>
              <TableHead rowspan="2" class="h-auto border-l border-border px-1 py-2 text-center whitespace-normal">
                Vol. hor.
              </TableHead>
              <TableHead rowspan="2" class="h-auto border-l border-border px-1 py-2 text-center">Crédits</TableHead>
              <TableHead rowspan="2" class="h-auto border-l border-border px-1 py-2 text-center">Coef</TableHead>
              <TableHead
                v-for="session in SESSIONS"
                :key="session.key"
                colspan="4"
                class="h-auto border-l-2 border-border py-2 text-center"
              >
                {{ session.label }}
              </TableHead>
            </TableRow>
            <TableRow class="border-t border-border">
              <template v-for="session in SESSIONS" :key="session.key">
                <TableHead class="h-auto border-l-2 border-border px-1 py-2 text-center">Notes</TableHead>
                <TableHead class="h-auto border-l border-border px-1 py-2 text-center whitespace-normal">
                  Moyenne UE
                </TableHead>
                <TableHead class="h-auto border-l border-border px-1 py-2 text-center whitespace-normal">
                  Crédits acquis
                </TableHead>
                <TableHead class="h-auto border-l border-border px-1 py-2 text-center">Mention</TableHead>
              </template>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-for="ue in sem.teachingUnits" :key="ue.code">
              <TableRow class="border-t-2 border-b border-border hover:bg-transparent">
                <TableCell class="px-2 py-1.5 font-bold whitespace-normal uppercase">
                  {{ ue.code }} : {{ ue.name }}
                </TableCell>
                <TableCell class="border-l border-border" />
                <TableCell class="border-l border-border px-1 py-1.5 text-center font-bold">{{ ue.credits }}</TableCell>
                <TableCell class="border-l border-border" />
                <template v-for="session in SESSIONS" :key="session.key">
                  <TableCell class="border-l-2 border-border" />
                  <TableCell
                    :rowspan="ue.subjects.length + 1"
                    class="border-l border-border text-center font-bold tabular-nums"
                  >
                    {{ formatAverage(ue[session.key].unitAverage) }}
                  </TableCell>
                  <TableCell :rowspan="ue.subjects.length + 1" class="border-l border-border text-center tabular-nums">
                    {{ ue[session.key].creditsEarned }}
                  </TableCell>
                  <TableCell :rowspan="ue.subjects.length + 1" class="border-l border-border text-center">
                    <Badge
                      :variant="mentionVariant(ue[session.key].mention)"
                      :title="MENTION_LABEL_FR[ue[session.key].mention]"
                    >
                      {{ ue[session.key].mention }}
                    </Badge>
                  </TableCell>
                </template>
              </TableRow>

              <TableRow v-for="subj in ue.subjects" :key="subj.id" class="border-b border-border">
                <TableCell class="px-2 py-1.5 whitespace-normal">{{ subj.name }}</TableCell>
                <TableCell class="border-l border-border px-1 py-1.5 text-center tabular-nums">
                  {{ subj.hourlyVolume }}h
                </TableCell>
                <TableCell class="border-l border-border px-1 py-1.5 text-center tabular-nums">
                  {{ subj.credits }}
                </TableCell>
                <TableCell class="border-l border-border" />
                <TableCell
                  class="border-l-2 border-border px-1 py-1.5 text-center tabular-nums"
                  :class="isFailingNote(subj.regularSession) && 'text-destructive'"
                >
                  {{ formatNote(subj.regularSession) }}
                </TableCell>
                <TableCell class="border-l-2 border-border px-1 py-1 tabular-nums">
                  <div class="flex items-center justify-center gap-1">
                    <template v-if="isDeliberated(subj.retakeSession)">
                      <span class="sr-only">délibérée, note obtenue</span>
                      <s class="text-xs text-muted-foreground">{{ subj.retakeSession.original?.toFixed(2) }}</s>
                    </template>
                    <span
                      :class="[
                        wasRetaken(subj) && 'font-bold',
                        isFailingNote(retakeColumnNote(subj)) ? 'text-destructive' : wasRetaken(subj) && 'text-primary',
                      ]"
                      :title="wasRetaken(subj) ? 'Note de rattrapage' : 'Note de la normale reportée'"
                    >
                      {{ formatNote(retakeColumnNote(subj)) }}
                    </span>
                    <Button
                      v-if="canDeliberateSubject(subj)"
                      variant="ghost"
                      size="icon"
                      emphasis="compact"
                      class="size-6"
                      :aria-label="`Délibérer le rattrapage de ${subj.name}`"
                      :title="`Délibérer le rattrapage de ${subj.name}`"
                      @click="openDeliberation(subj)"
                    >
                      <GavelIcon aria-hidden="true" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
          </TableBody>
        </Table>

        <h4 class="mt-6 mb-3 text-center font-heading text-base font-extrabold uppercase">
          Résultats semestre {{ sem.number }}
        </h4>

        <Table class="table-fixed border-collapse">
          <TableHeader>
            <TableRow>
              <TableHead
                v-for="(session, i) in SESSIONS"
                :key="session.key"
                class="text-center"
                :class="i > 0 && 'border-l-2 border-border'"
              >
                {{ session.label }}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow class="border-b border-border hover:bg-transparent">
              <TableCell
                v-for="(session, i) in SESSIONS"
                :key="session.key"
                class="py-2"
                :class="i > 0 && 'border-l-2 border-border'"
              >
                Crédits validés :
                <span class="font-bold tabular-nums">{{ sem.result[session.key].creditsValidated }}</span>
              </TableCell>
            </TableRow>
            <TableRow class="border-b border-border hover:bg-transparent">
              <TableCell
                v-for="(session, i) in SESSIONS"
                :key="session.key"
                class="py-2 whitespace-normal"
                :class="i > 0 && 'border-l-2 border-border'"
              >
                <span class="sr-only">Résultat : {{ STATUS_LABEL_FR[sem.result[session.key].status] }}</span>
                <span aria-hidden="true" class="flex flex-wrap items-center gap-x-4 gap-y-1">
                  Résultat :
                  <span
                    v-for="choice in statusChoices"
                    :key="choice"
                    class="inline-flex items-center gap-1.5"
                    :class="choice === sem.result[session.key].status ? 'font-bold' : 'text-muted-foreground'"
                  >
                    {{ STATUS_LABEL_FR[choice] }}
                    <span
                      class="flex size-4 items-center justify-center border-2 border-border"
                      :class="choice === sem.result[session.key].status && statusClass[choice]"
                    >
                      <CheckIcon v-if="choice === sem.result[session.key].status" class="size-3" />
                    </span>
                  </span>
                </span>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </section>

      <section class="mt-10 border-2 border-border shadow-brutal-md">
        <div
          class="border-b-2 border-border px-4 py-3 font-heading text-lg font-extrabold uppercase"
          :class="statusClass[transcript.annualResult]"
        >
          Résultat annuel : {{ STATUS_LABEL_FR[transcript.annualResult] }}
          <span v-if="transcript.cumulExpired" class="ml-2 text-sm font-semibold normal-case">
            (dette non rattrapée)
          </span>
        </div>
        <div class="grid grid-cols-2 px-4 py-3 text-xs text-muted-foreground">
          <span>Les membres du Jury,</span>
          <span>Le Président du Jury,</span>
        </div>
      </section>

      <p class="mx-auto mt-10 max-w-56 text-center text-sm">Le Doyen de la {{ transcript.institution.faculty }}</p>
    </div>

    <footer class="flex justify-end gap-3 border-t-2 border-border p-6">
      <Button variant="secondary" :disabled="!!exporting" @click="exportTranscript('docx')">
        {{ exporting === 'docx' ? 'Export en cours…' : 'Exporter en Word' }}
      </Button>
      <Button variant="secondary" :disabled="!!exporting" @click="exportTranscript('pdf')">
        {{ exporting === 'pdf' ? 'Export en cours…' : 'Exporter en PDF' }}
      </Button>
    </footer>
  </article>

  <DeliberateScoreDialog
    v-if="canDeliberate"
    v-model:open="deliberationOpen"
    :target="deliberationTarget"
    @deliberated="invalidateTranscripts"
  />
</template>
