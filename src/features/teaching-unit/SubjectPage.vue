<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeftIcon } from '@lucide/vue'
import { Badge } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Skeleton } from '@/design-system/ui/skeleton'
import { useCurrentAcademicYearQuery } from '@/features/academic-year'
import { formatAcademicYear } from '@/shared/utils/format'
import { useSubjectQuery } from './teaching-unit.queries'
import { isRetiredIn, teacherLabel, type Subject } from './teaching-unit.types'

const route = useRoute()
const { data: currentYear } = useCurrentAcademicYearQuery()

const subjectId = computed(() => {
  const raw = route.params.subjectId as string | undefined
  return raw ? Number(raw) : null
})

const { data: subject, isPending, isError } = useSubjectQuery(subjectId)

function isRetired(s: Subject): boolean {
  return !!currentYear.value && isRetiredIn(s, currentYear.value.year)
}

function yearsLabel({ first_year: first, last_year: last }: Subject): string {
  if (first !== null && last !== null) return `${formatAcademicYear(first)} → ${formatAcademicYear(last)}`
  if (first !== null) return `Depuis ${formatAcademicYear(first)}`
  if (last !== null) return `Jusqu'en ${formatAcademicYear(last)}`
  return 'Toutes les années'
}

const facts = computed(() => {
  const s = subject.value
  if (!s) return []
  return [
    { label: 'Crédits', value: String(s.credit) },
    { label: 'Volume horaire', value: `${s.hourly_vol} h` },
    { label: 'Enseignant', value: teacherLabel(s) },
    { label: 'Enseignée', value: yearsLabel(s) },
  ]
})

const siblings = computed(() => {
  const s = subject.value
  return s ? s.teaching_unit.subjects.filter((other) => other.id !== s.id) : []
})
</script>

<template>
  <RouterLink :to="{ name: 'teaching-units' }" class="back-link">
    <ArrowLeftIcon class="size-4" /> Unités d'enseignement
  </RouterLink>

  <div v-if="isPending" class="surface p-5 lg:p-10">
    <Skeleton class="h-5 w-40" />
    <Skeleton class="mt-3 h-8 w-72" />
    <Skeleton class="mt-2 h-4 w-56" />
  </div>

  <Empty v-else-if="isError || !subject">
    <EmptyTitle>Matière introuvable</EmptyTitle>
    <EmptyDescription>Cette matière n'existe pas, ou a été supprimée.</EmptyDescription>
    <Button as-child class="mt-4">
      <RouterLink :to="{ name: 'teaching-units' }">Retour aux UE</RouterLink>
    </Button>
  </Empty>

  <template v-else>
    <div class="surface">
      <div class="border-b-2 border-border p-5 lg:p-10">
        <div class="flex flex-wrap items-center gap-2.5">
          <Badge variant="default">{{ subject.teaching_unit.class }}</Badge>
          <Badge>Semestre {{ subject.teaching_unit.semester }}</Badge>
          <Badge v-if="isRetired(subject)" variant="warning">Plus enseignée</Badge>
        </div>
        <h1 class="mt-4 page-title">{{ subject.name }}</h1>
        <div class="mt-3 text-muted-foreground">
          {{ subject.teaching_unit.code }} · {{ subject.teaching_unit.name }}
        </div>
      </div>

      <dl class="grid grid-cols-1 md:grid-cols-4">
        <div
          v-for="fact in facts"
          :key="fact.label"
          class="border-b-2 border-border px-6 py-5 last:border-b-0 md:border-r-2 md:border-b-0 md:last:border-r-0"
        >
          <dt class="text-muted-foreground">{{ fact.label }}</dt>
          <dd class="mt-1 font-bold">{{ fact.value }}</dd>
        </div>
      </dl>
    </div>

    <section class="mt-10">
      <h2 class="mb-4 section-title">Autres matières de l'UE</h2>
      <p v-if="siblings.length === 0" class="text-muted-foreground">C'est la seule matière de cette UE.</p>
      <ul v-else class="surface">
        <li v-for="s in siblings" :key="s.id" class="border-b border-border/15 last:border-b-0">
          <RouterLink
            :to="{ name: 'subject-detail', params: { subjectId: s.id } }"
            class="flex items-center justify-between gap-3 px-5 py-3 text-foreground no-underline hover:bg-muted"
          >
            <span class="font-semibold">{{ s.name }}</span>
            <span class="flex items-center gap-4">
              <Badge v-if="isRetired(s)" variant="warning">Plus enseignée</Badge>
              <span class="tabular-nums">{{ s.credit }} crédits</span>
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>
  </template>
</template>
