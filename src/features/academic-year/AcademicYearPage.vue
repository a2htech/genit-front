<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Alert } from '@/design-system/ui/alert'
import { type StatusVariant } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { Card } from '@/design-system/ui/card'
import { StackedBar } from '@/design-system/ui/chart'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/design-system/ui/dialog'
import { Field, FieldLabel } from '@/design-system/ui/field'
import { Input } from '@/design-system/ui/input'
import { Skeleton } from '@/design-system/ui/skeleton'
import {
  ACADEMIC_STATUS_CODES,
  ACADEMIC_STATUS_LABELS,
  ACADEMIC_STATUS_VARIANTS,
  type AcademicStatusCode,
} from '@/features/student'
import {
  isDecisionApplicable,
  useAnnualResultsSummaryQuery,
  useCalculateAllAnnualResultsMutation,
  useMissingAnnualResultsQuery,
} from '@/features/transcript'
import { apiErrorMessage } from '@/shared/api/errors'
import { useCurrentAcademicYearQuery, useRolloverAcademicYearMutation } from './academic-year.queries'
import { LEVELS, type Level } from './academic-year.types'
import { useContextStore } from './context.store'

const router = useRouter()
const context = useContextStore()

const { data: currentYear, isPending } = useCurrentAcademicYearQuery()
const rolloverMutation = useRolloverAcademicYearMutation()

const { data: missingResults, isPending: missingPending } = useMissingAnnualResultsQuery()
const missingCount = computed(() => (missingResults.value ?? []).length)
const hasMissingResults = computed(() => missingCount.value > 0)

const calculateMutation = useCalculateAllAnnualResultsMutation()
const calculateErrorMessage = ref<string | null>(null)

async function calculateResults() {
  calculateErrorMessage.value = null
  try {
    await calculateMutation.mutateAsync()
  } catch (e) {
    calculateErrorMessage.value = apiErrorMessage(e)
  }
}

const calculateButtonLabel = computed(() => {
  if (calculateMutation.isPending.value) return 'Calcul en cours…'
  return hasMissingResults.value ? 'Calculer les résultats' : 'Recalculer les résultats'
})

const { data: summary, isPending: summaryPending } = useAnnualResultsSummaryQuery()

type SummaryKey = AcademicStatusCode | 'expired'

// Même mot et même couleur que la liste de la page Résultats.
const SUMMARY_LABELS: Record<SummaryKey, string> = { ...ACADEMIC_STATUS_LABELS, expired: 'Non autorisé(e)' }
const SUMMARY_VARIANTS: Record<SummaryKey, StatusVariant> = { ...ACADEMIC_STATUS_VARIANTS, expired: 'alert' }

const summaryRows = computed(() =>
  LEVELS.map(({ value: level }) => {
    const counts = summary.value?.[level] ?? { P: 0, C: 0, R: 0, T: 0, expired: 0 }
    const total = counts.P + counts.C + counts.R + counts.T + counts.expired
    const keys: SummaryKey[] = [
      ...ACADEMIC_STATUS_CODES.filter((status) => isDecisionApplicable(status, level)),
      'expired',
    ]
    const segments = keys.map((key) => ({
      key,
      label: SUMMARY_LABELS[key],
      value: counts[key],
      variant: SUMMARY_VARIANTS[key],
    }))
    return { level, total, segments }
  }),
)

// Après une bascule, personne n'est inscrit : la liste des manquants est vide mais le back refuse (409).
const hasNoDecision = computed(() => summaryRows.value.every((row) => row.total === 0))

function openDecisions(level: Level) {
  context.setLevel(level)
  router.push({ name: 'decisions' })
}

const nextYear = computed(() => (currentYear.value ? currentYear.value.year + 1 : null))

const switchModalOpen = ref(false)
const switchConfirmText = ref('')
const switchErrorMessage = ref<string | null>(null)
const switchConfirmValid = computed(() => switchConfirmText.value === String(nextYear.value))

function openSwitchConfirm() {
  switchConfirmText.value = ''
  switchErrorMessage.value = null
  switchModalOpen.value = true
}

async function confirmSwitch() {
  if (!switchConfirmValid.value) return
  switchErrorMessage.value = null
  try {
    await rolloverMutation.mutateAsync()
  } catch (e) {
    switchErrorMessage.value = apiErrorMessage(e)
    return
  }
  switchModalOpen.value = false
}
</script>

<template>
  <div>
    <h1 class="mb-6 page-title lg:mb-8">Année universitaire</h1>

    <Card class="mb-10 flex-row flex-wrap items-center justify-between gap-4 px-5">
      <div>
        <div class="text-muted-foreground">Année active</div>
        <Skeleton v-if="isPending" class="mt-1 h-8 w-20" />
        <div v-else class="font-heading text-4xl font-bold tracking-tight">{{ currentYear?.year }}</div>
      </div>
      <Skeleton v-if="missingPending || summaryPending" class="h-11 w-96" />
      <div v-else>
        <div class="flex flex-wrap items-center gap-3">
          <Button variant="secondary" :disabled="calculateMutation.isPending.value" @click="calculateResults">
            {{ calculateButtonLabel }}
          </Button>
          <Button
            variant="destructive"
            class="h-auto min-h-11 shrink whitespace-normal"
            :disabled="isPending || hasMissingResults || hasNoDecision"
            @click="openSwitchConfirm"
          >
            Basculer vers l'année suivante
          </Button>
        </div>
        <p v-if="hasMissingResults" class="mt-3 max-w-md text-muted-foreground">
          {{ missingCount }} étudiant{{ missingCount > 1 ? 's' : '' }} sans décision : la bascule reste bloquée tant que
          leurs résultats ne sont pas calculés.
        </p>
        <p v-else-if="hasNoDecision" class="mt-3 max-w-md text-muted-foreground">
          Aucune décision calculée cette année : la bascule reste bloquée.
        </p>
      </div>
    </Card>

    <Alert v-if="calculateErrorMessage" variant="destructive" class="mb-6">{{ calculateErrorMessage }}</Alert>
    <Alert v-else-if="calculateMutation.data.value === false" class="mb-6">
      Le calcul se poursuit en arrière-plan : rechargez la page dans un moment pour voir les décisions.
    </Alert>

    <h2 class="mb-4 section-title">Résumé des décisions</h2>
    <div class="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      <template v-if="summaryPending">
        <Skeleton v-for="n in 5" :key="n" class="h-64" />
      </template>
      <button
        v-for="row in summaryRows"
        v-else
        :key="row.level"
        type="button"
        class="flex flex-col items-stretch surface p-5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        @click="openDecisions(row.level)"
      >
        <div class="mb-3 flex items-baseline justify-between gap-2">
          <span class="font-heading text-3xl font-bold">{{ row.level }}</span>
          <span class="text-muted-foreground"> {{ row.total }} décision{{ row.total > 1 ? 's' : '' }} </span>
        </div>

        <StackedBar v-if="row.total > 0" :segments="row.segments" />
        <p v-else class="text-muted-foreground">Aucune décision calculée.</p>
      </button>
    </div>

    <Dialog v-model:open="switchModalOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Basculer vers {{ nextYear }} ?</DialogTitle>
          <DialogDescription class="sr-only">
            Confirmer la bascule vers l'année universitaire suivante.
          </DialogDescription>
        </DialogHeader>

        <div class="border-2 border-border bg-muted p-4 leading-relaxed">
          Cette action va faire passer chaque étudiant inscrit en <strong>{{ nextYear }}</strong> selon sa décision
          annuelle, archiver les non-inscrits et définir <strong>{{ nextYear }}</strong> comme année courante pour tout
          le monde. Les étudiants passés devront ensuite être réinscrits.
          <strong>Cette action est irréversible.</strong>
        </div>

        <Alert v-if="switchErrorMessage" variant="destructive">{{ switchErrorMessage }}</Alert>

        <Field>
          <FieldLabel>Tapez « {{ nextYear }} » pour confirmer</FieldLabel>
          <Input v-model="switchConfirmText" />
        </Field>

        <DialogFooter>
          <Button variant="secondary" emphasis="compact" @click="switchModalOpen = false">Annuler</Button>
          <Button
            variant="destructive"
            :disabled="!switchConfirmValid || rolloverMutation.isPending.value"
            @click="confirmSwitch"
          >
            Confirmer la bascule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
