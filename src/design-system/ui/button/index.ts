import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Button } from './Button.vue'

export const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-1.5 border-2 border-border whitespace-nowrap transition-all duration-100 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-muted',
        destructive: 'bg-destructive text-destructive-foreground',
        outline: 'bg-background text-foreground hover:bg-muted',
        ghost: 'border-transparent bg-transparent text-foreground hover:bg-muted',
        link: 'border-transparent bg-transparent p-0! text-foreground underline decoration-2 underline-offset-5 hover:decoration-4',
      },
      emphasis: {
        cta: 'text-base font-bold shadow-brutal-md hover:translate-0.5 hover:shadow-brutal-sm active:translate-1 active:shadow-none',
        compact: 'text-base font-semibold',
      },
      size: {
        default: 'h-11 px-5 [&_svg:not([class*=size-])]:size-5',
        sm: 'h-9 px-3 text-sm',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      emphasis: 'cta',
      size: 'default',
    },
  },
)
export type ButtonVariants = VariantProps<typeof buttonVariants>
