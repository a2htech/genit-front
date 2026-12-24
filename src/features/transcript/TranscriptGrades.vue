<script setup lang="ts">
import { computed, toRef } from 'vue'
import { Alert } from '@/design-system/ui/alert'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Skeleton } from '@/design-system/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/ui/table'
import type { Level } from '@/features/academic-year'
import { apiErrorMessage } from '@/shared/api/errors'
import { useTranscriptQuery } from './transcript.queries'
import { formatNote, isFailingNote } from './transcript.types'

const props = defineProps<{ studentId: number; level: Level; currentLevel: Level }>()

const {
  data: transcript,
  isPending,
  isError,
  error,
} = useTranscriptQuery(toRef(props, 'studentId'), toRef(props, 'level'), toRef(props, 'currentLevel'))

const semesters = computed(() =>
  (transcript.value?.semesters ?? []).map((semester) => ({
    number: semester.number,
    rows: semester.teachingUnits.flatMap((unit) => unit.subjects.map((subject) => ({ unit, subject }))),
  })),
)
</script>

<template>
  <Skeleton v-if="isPending" class="h-48 w-full" />

  <Alert v-else-if="isError" variant="destructive">{{ apiErrorMessage(error) }}</Alert>

  <Empty v-else-if="!transcript">
    <EmptyTitle>Pas de notes en {{ level }}</EmptyTitle>
    <EmptyDescription>Trop peu de notes saisies à ce niveau pour en faire un bulletin.</EmptyDescription>
  </Empty>

  <Table v-else>
    <TableHeader>
      <TableRow>
        <TableHead>Matière</TableHead>
        <TableHead>UE</TableHead>
        <TableHead class="text-center">Crédits</TableHead>
        <TableHead class="text-center">Normale</TableHead>
        <TableHead class="text-center">Rattrapage</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <template v-for="semester in semesters" :key="semester.number">
        <TableRow class="bg-muted hover:bg-muted">
          <TableCell colspan="5" class="font-heading font-extrabold">Semestre {{ semester.number }}</TableCell>
        </TableRow>
        <TableRow v-for="{ unit, subject } in semester.rows" :key="subject.id">
          <TableCell class="whitespace-normal">
            <RouterLink
              :to="{ name: 'subject-detail', params: { subjectId: subject.id } }"
              class="font-semibold text-foreground no-underline hover:underline"
            >
              {{ subject.name }}
            </RouterLink>
          </TableCell>
          <TableCell class="text-muted-foreground" :title="unit.name">{{ unit.code }}</TableCell>
          <TableCell class="text-center tabular-nums">{{ subject.credits }}</TableCell>
          <TableCell
            class="text-center tabular-nums"
            :class="isFailingNote(subject.regularSession) && 'text-destructive'"
          >
            {{ formatNote(subject.regularSession) }}
          </TableCell>
          <TableCell
            class="text-center tabular-nums"
            :class="isFailingNote(subject.retakeSession) && 'text-destructive'"
          >
            {{ formatNote(subject.retakeSession) }}
          </TableCell>
        </TableRow>
      </template>
    </TableBody>
  </Table>
</template>
