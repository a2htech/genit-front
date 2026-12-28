import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Badge } from './Badge.vue'

/** Un statut se lit au texte ; sa couleur le rappelle, la même dans les barres et leurs légendes. */
export const STATUS_FILLS = {
  success: 'bg-success',
  warning: 'bg-warning',
  failure: 'bg-critical',
  neutral: 'bg-card',
  alert: 'bg-destructive',
} as const

export type StatusVariant = keyof typeof STATUS_FILLS

const status = 'gap-2 border-transparent px-0 text-base font-normal'

export const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden border-2 border-border px-2 py-0.5 text-sm font-semibold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3.5!',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground',
        accent: 'bg-accent text-accent-foreground',
        destructive: 'border-destructive bg-destructive/10 text-foreground',
        outline: 'bg-background text-foreground',
        success: status,
        warning: status,
        failure: status,
        neutral: status,
        alert: status,
      },
    },
    defaultVariants: {
      variant: 'outline',
    },
  },
)

export type BadgeVariants = VariantProps<typeof badgeVariants>
