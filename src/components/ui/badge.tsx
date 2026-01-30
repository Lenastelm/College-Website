import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-violet-600 text-white hover:bg-violet-700',
        secondary: 'border-transparent bg-gray-100 text-gray-700 hover:bg-gray-200',
        destructive: 'border-transparent bg-red-500 text-white hover:bg-red-600',
        outline: 'border-gray-200 text-gray-600 bg-white hover:bg-gray-50',
        reach: 'border-orange-200 bg-orange-50 text-orange-700',
        match: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        safety: 'border-blue-200 bg-blue-50 text-blue-700',
        warm: 'border-orange-200 bg-orange-50 text-orange-600',
        mild: 'border-amber-200 bg-amber-50 text-amber-600',
        cold: 'border-sky-200 bg-sky-50 text-sky-600',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
