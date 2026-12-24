<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, PlusIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Button } from '@/design-system/ui/button'
import {
  Combobox,
  ComboboxAnchor,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
  ComboboxViewport,
} from '@/design-system/ui/combobox'
import { ConfirmDialog } from '@/design-system/ui/confirm-dialog'
import { PageAction, PageActionButton } from '@/design-system/ui/page-action'
import { Skeleton } from '@/design-system/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import { useContextStore } from '@/features/academic-year'
import { usePermissions } from '@/features/auth'
import { apiErrorMessage } from '@/shared/api/errors'
import { useDeleteSubjectMutation, useTeachingUnitsQuery, useUpdateSubjectMutation } from './teaching-unit.queries'
import SubjectFormModal from './SubjectFormModal.vue'
import { semestersForLevel, teacherLabel, type Subject } from './teaching-unit.types'

const context = useContextStore()
const { can } = usePermissions()
const canManageSubjects = computed(() => can('subjects.manage'))
// Le contexte (niveau) est garanti par le router guard avant d'atteindre cette page.
const semesterOptions = computed(() => semestersForLevel(context.level!))
const semester = ref<number>(semesterOptions.value[0])
const errorMessage = ref<string | null>(null)

// Les semestres valides changent avec le niveau ; sans ça, `semester` garde une valeur qui n'existe plus.
watch(
  () => context.level,
  () => (semester.value = semesterOptions.value[0]),
)

const { data: teachingUnits, isPending } = useTeachingUnitsQuery()
const updateMutation = useUpdateSubjectMutation()
const deleteMutation = useDeleteSubjectMutation()

const unitsForSemester = computed(() => (teachingUnits.value ?? []).filter((u) => u.semester === semester.value))
const allSubjects = computed(() => (teachingUnits.value ?? []).flatMap((u) => u.subjects))

const collapsedUnit = reactive<Record<number, boolean>>({})

function availableFor(unitId: number): Subject[] {
  return allSubjects.value.filter((s) => s.teaching_unit_id !== unitId)
}

function attach(unitId: number, subject: Subject | null) {
  if (!subject) return
  errorMessage.value = null
  updateMutation.mutate(
    { id: subject.id, payload: { teaching_unit_id: unitId } },
    { onError: (e) => (errorMessage.value = apiErrorMessage(e)) },
  )
}

const formOpen = ref(false)
const formSubject = ref<Subject | null>(null)
const formUnitId = ref(0)

function openSubjectForm(unitId: number, subject: Subject | null) {
  formUnitId.value = unitId
  formSubject.value = subject
  formOpen.value = true
}

const deleteTarget = ref<Subject | null>(null)

async function confirmDelete() {
  if (!deleteTarget.value) return
  errorMessage.value = null
  try {
    await deleteMutation.mutateAsync(deleteTarget.value.id)
  } catch (e) {
    errorMessage.value = apiErrorMessage(e)
  }
  deleteTarget.value = null
}
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-4 lg:mb-7">
      <h1 class="page-title">Unités d'enseignement</h1>
      <ToggleGroup v-model="semester" type="single" variant="outline" aria-label="Semestre">
        <ToggleGroupItem v-for="s in semesterOptions" :key="s" :value="s">Semestre {{ s }}</ToggleGroupItem>
      </ToggleGroup>
    </div>

    <Alert v-if="errorMessage" variant="destructive" class="mb-4">{{ errorMessage }}</Alert>

    <div v-if="isPending" class="grid gap-6 border-y-2 border-border py-5">
      <Skeleton v-for="i in 3" :key="i" class="h-12" />
    </div>

    <div v-else-if="unitsForSemester.length > 0" class="border-y-2 border-border">
      <section
        v-for="unit in unitsForSemester"
        :key="unit.id"
        class="border-b-2 border-border last:border-b-0 lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]"
      >
        <h2>
          <button
            type="button"
            class="flex w-full gap-3 py-4 pr-6 text-left ring-ring outline-none ring-inset hover:bg-muted focus-visible:ring-3"
            :aria-expanded="!collapsedUnit[unit.id]"
            @click="collapsedUnit[unit.id] = !collapsedUnit[unit.id]"
          >
            <component
              :is="collapsedUnit[unit.id] ? ChevronRightIcon : ChevronDownIcon"
              class="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <span class="grid gap-1.5">
              <span class="text-muted-foreground">
                {{ unit.code }} · {{ unit.subjects.length }} matière{{ unit.subjects.length > 1 ? 's' : '' }}
              </span>
              <span class="section-title">{{ unit.name }}</span>
            </span>
          </button>
        </h2>

        <div v-if="!collapsedUnit[unit.id]">
          <div
            v-for="subject in unit.subjects"
            :key="subject.id"
            class="flex min-h-13 flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-border/25 py-2 max-lg:pl-8 lg:first:border-t-0"
          >
            <RouterLink
              :to="{ name: 'subject-detail', params: { subjectId: subject.id } }"
              class="basis-full font-semibold text-foreground no-underline hover:underline xl:flex-1 xl:basis-0"
            >
              {{ subject.name }}
            </RouterLink>
            <span
              class="min-w-0 flex-1 basis-32 truncate text-muted-foreground xl:flex-none xl:basis-52"
              :title="teacherLabel(subject)"
            >
              {{ teacherLabel(subject) }}
            </span>
            <span class="w-20 text-right tabular-nums">{{ subject.credit }} crédits</span>
            <span class="w-14 text-right tabular-nums">{{ subject.hourly_vol }} h</span>
            <div v-if="canManageSubjects" class="flex gap-2">
              <Button variant="outline" emphasis="compact" size="sm" @click="openSubjectForm(unit.id, subject)">
                Éditer
              </Button>
              <Button variant="outline" emphasis="compact" size="sm" @click="deleteTarget = subject">Suppr.</Button>
            </div>
          </div>
          <p v-if="unit.subjects.length === 0" class="py-4 text-muted-foreground max-lg:pl-8">
            Aucune matière rattachée.
          </p>

          <div
            v-if="canManageSubjects"
            class="flex flex-wrap items-center gap-2.5 border-t border-border/25 py-3 max-lg:pl-8"
          >
            <Combobox
              v-if="availableFor(unit.id).length > 0"
              class="min-w-0"
              :model-value="null"
              by="id"
              @update:model-value="(v) => attach(unit.id, v as Subject | null)"
            >
              <ComboboxAnchor as-child>
                <ComboboxTrigger as-child>
                  <Button variant="outline" emphasis="compact" size="sm" role="combobox" class="max-w-full gap-2">
                    <span class="truncate">+ Rattacher une matière existante…</span>
                    <ChevronDownIcon class="size-4 shrink-0 opacity-50" />
                  </Button>
                </ComboboxTrigger>
              </ComboboxAnchor>
              <ComboboxList align="start" class="w-72">
                <ComboboxInput placeholder="Rechercher une matière…" />
                <ComboboxViewport>
                  <ComboboxEmpty>Aucune matière trouvée.</ComboboxEmpty>
                  <ComboboxGroup>
                    <ComboboxItem v-for="subject in availableFor(unit.id)" :key="subject.id" :value="subject">
                      {{ subject.name }}
                      <ComboboxItemIndicator><CheckIcon /></ComboboxItemIndicator>
                    </ComboboxItem>
                  </ComboboxGroup>
                </ComboboxViewport>
              </ComboboxList>
            </Combobox>
            <Button variant="outline" emphasis="compact" size="sm" @click="openSubjectForm(unit.id, null)">
              + Nouvelle matière
            </Button>
          </div>
        </div>
      </section>
    </div>

    <PageAction v-if="canManageSubjects && unitsForSemester[0]">
      <PageActionButton @click="openSubjectForm(unitsForSemester[0].id, null)">
        Nouvelle matière <PlusIcon />
      </PageActionButton>
    </PageAction>

    <SubjectFormModal
      v-model:open="formOpen"
      :subject="formSubject"
      :teaching-unit-id="formUnitId"
      :units="unitsForSemester"
    />

    <ConfirmDialog
      :open="deleteTarget !== null"
      title="Supprimer cette matière ?"
      :description="`${deleteTarget?.name ?? ''} sera définitivement supprimée.`"
      confirm-label="Supprimer"
      destructive
      :pending="deleteMutation.isPending.value"
      @update:open="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
