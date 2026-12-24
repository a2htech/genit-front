<script setup lang="ts">
import { ref } from 'vue'
import { PlusIcon } from '@lucide/vue'
import { Alert } from '@/design-system/ui/alert'
import { Badge } from '@/design-system/ui/badge'
import { Button } from '@/design-system/ui/button'
import { BarChart, StackedBar } from '@/design-system/ui/chart'
import { Checkbox } from '@/design-system/ui/checkbox'
import { ConfirmDialog } from '@/design-system/ui/confirm-dialog'
import { Empty, EmptyDescription, EmptyTitle } from '@/design-system/ui/empty'
import { Field, FieldGroup, FieldLabel } from '@/design-system/ui/field'
import { FullPageLoader } from '@/design-system/ui/full-page-loader'
import { Input } from '@/design-system/ui/input'
import { PageActionButton } from '@/design-system/ui/page-action'
import { Pagination, PaginationContent, PaginationItem } from '@/design-system/ui/pagination'
import { SearchField } from '@/design-system/ui/search-field'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/design-system/ui/select'
import { Skeleton, TableRowsSkeleton } from '@/design-system/ui/skeleton'
import { Spinner } from '@/design-system/ui/spinner'
import { StatTile } from '@/design-system/ui/stat-tile'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/design-system/ui/toggle-group'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/design-system/ui/dialog'

const text = ref('')
const select = ref('a')
const toggle = ref('a')
const checked = ref(true)
const page = ref(1)
const confirmOpen = ref(false)

const bars = [
  { label: 'L1', value: 196 },
  { label: 'L2', value: 71 },
]
const segments = [
  { key: 'a', label: 'Success', value: 5, variant: 'success' as const },
  { key: 'b', label: 'Warning', value: 3, variant: 'warning' as const },
  { key: 'c', label: 'Failure', value: 2, variant: 'failure' as const },
]
</script>

<template>
  <div class="p-6 pb-16">
    <h1 class="mb-8 page-title">Design system</h1>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Button</h2>
      <div class="mb-2.5 flex flex-wrap items-center gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div class="mb-2.5 flex flex-wrap items-center gap-3">
        <Button emphasis="compact" size="sm">Compact</Button>
        <Button emphasis="compact" size="sm" variant="destructive">Compact danger</Button>
      </div>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">PageActionButton</h2>
      <div class="grid gap-3 *:flex *:min-h-18 *:bg-foreground lg:grid-cols-2">
        <div>
          <PageActionButton>Nouvel étudiant <PlusIcon /></PageActionButton>
        </div>
        <div class="justify-end"><PageActionButton filled>Enregistrer</PageActionButton></div>
      </div>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Input / Select / Field</h2>
      <FieldGroup class="max-w-2xl flex-row flex-wrap gap-4">
        <Field class="max-w-xs"><FieldLabel>Texte</FieldLabel><Input v-model="text" placeholder="Saisir…" /></Field>
        <Field class="max-w-xs">
          <FieldLabel>Nombre (échec)</FieldLabel>
          <Input type="number" model-value="8" class="border-destructive bg-destructive/10 text-center" />
        </Field>
        <Field class="max-w-xs">
          <FieldLabel>Recherche</FieldLabel>
          <SearchField v-model="text" label="Nom ou prénom" />
        </Field>
        <Field class="max-w-xs">
          <FieldLabel>Sélection</FieldLabel>
          <Select v-model="select">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="a">Option A</SelectItem>
                <SelectItem value="b">Option B</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Badge</h2>
      <div class="flex flex-wrap gap-2">
        <Badge>Default</Badge>
        <Badge variant="destructive">Destructive</Badge>
        <Badge variant="accent">Accent</Badge>
      </div>
      <div class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="failure">Failure</Badge>
        <Badge variant="neutral">Neutral</Badge>
        <Badge variant="alert">Alert</Badge>
      </div>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Alert</h2>
      <div class="flex max-w-2xl flex-col gap-3">
        <Alert>Information neutre.</Alert>
        <Alert variant="destructive">Le serveur a refusé la requête.</Alert>
        <Alert variant="warning">Une note doit être comprise entre 0 et 20.</Alert>
      </div>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">ToggleGroup</h2>
      <ToggleGroup v-model="toggle" type="single" variant="outline">
        <ToggleGroupItem value="a">Normale</ToggleGroupItem>
        <ToggleGroupItem value="b">Rattrapage</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup v-model="toggle" type="single" variant="segmented" size="sm" class="mt-3">
        <ToggleGroupItem value="a">Normale</ToggleGroupItem>
        <ToggleGroupItem value="b">Rattrapage</ToggleGroupItem>
      </ToggleGroup>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Checkbox</h2>
      <div class="flex items-center gap-6">
        <label class="flex items-center gap-2"><Checkbox v-model="checked" /> Cochée / décochée</label>
        <label class="flex items-center gap-2"><Checkbox disabled /> Désactivée</label>
      </div>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Spinner</h2>
      <Spinner class="size-6" />
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Skeleton</h2>
      <div class="mb-4 flex flex-col gap-2">
        <Skeleton class="h-9 w-16" />
        <Skeleton class="h-4 w-40" />
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Colonne A</TableHead><TableHead>Colonne B</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          <TableRowsSkeleton :rows="3" :columns="2" />
        </TableBody>
      </Table>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">StatTile, BarChart, StackedBar</h2>
      <dl class="grid max-w-3xl gap-10 sm:grid-cols-2">
        <StatTile label="Étudiants" value="412"><BarChart :data="bars" /></StatTile>
        <StatTile label="Décisions"><StackedBar :segments="segments" /></StatTile>
      </dl>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">FullPageLoader</h2>
      <FullPageLoader class="min-h-48 border-2 border-border" />
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Empty</h2>
      <Empty>
        <EmptyTitle>Aucun résultat</EmptyTitle>
        <EmptyDescription>Description optionnelle.</EmptyDescription>
      </Empty>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Pagination</h2>
      <Pagination v-model:page="page" :total="30" :items-per-page="10">
        <PaginationContent>
          <PaginationItem v-for="p in 3" :key="p" :value="p" :is-active="p === page">{{ p }}</PaginationItem>
        </PaginationContent>
      </Pagination>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Table</h2>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Colonne A</TableHead><TableHead>Colonne B</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          <TableRow><TableCell>Valeur 1</TableCell><TableCell>Valeur 2</TableCell></TableRow>
        </TableBody>
      </Table>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">Dialog</h2>
      <Dialog>
        <DialogTrigger as-child>
          <Button emphasis="compact" size="sm">Ouvrir une modale</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Exemple de modale</DialogTitle>
            <DialogDescription>Contenu de la modale.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose as-child>
              <Button emphasis="compact">Fermer</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>

    <section class="mb-8">
      <h2 class="mb-3 section-title">ConfirmDialog</h2>
      <Button variant="destructive" emphasis="compact" size="sm" @click="confirmOpen = true">Supprimer…</Button>
      <ConfirmDialog
        v-model:open="confirmOpen"
        title="Supprimer cet élément ?"
        description="Cette action est irréversible."
        confirm-label="Supprimer"
        destructive
        @confirm="confirmOpen = false"
      />
    </section>
  </div>
</template>
