'use client'

import { cn } from '@/lib/utils'
import type { ScoreBreakdown } from '@/lib/scoring'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'

interface ScoreDisplayProps {
  score: ScoreBreakdown
  showBreakdown?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function ScoreDisplay({
  score,
  showBreakdown = false,
  size = 'md',
  className,
}: ScoreDisplayProps) {
  const sizeClasses = {
    sm: 'w-10 h-10 text-sm',
    md: 'w-14 h-14 text-lg',
    lg: 'w-20 h-20 text-2xl',
  }

  const getScoreColor = (value: number) => {
    if (value >= 80) return 'text-green-600 border-green-500'
    if (value >= 60) return 'text-yellow-600 border-yellow-500'
    if (value >= 40) return 'text-orange-600 border-orange-500'
    return 'text-red-600 border-red-500'
  }

  const getProgressColor = (value: number) => {
    if (value >= 80) return 'bg-green-500'
    if (value >= 60) return 'bg-yellow-500'
    if (value >= 40) return 'bg-orange-500'
    return 'bg-red-500'
  }

  return (
    <div className={cn('flex flex-col', className)}>
      <div className="flex items-center gap-3">
        {/* Score circle */}
        <div
          className={cn(
            'relative flex items-center justify-center rounded-full border-4 font-bold',
            sizeClasses[size],
            getScoreColor(score.total)
          )}
        >
          {score.total}
        </div>

        {/* Match category badge - only show if user has entered stats */}
        <div className="flex flex-col gap-1">
          {score.matchCategory && (
            <Badge
              variant={score.matchCategory}
              className="w-fit capitalize"
            >
              {score.matchCategory}
            </Badge>
          )}
          {size !== 'sm' && (
            <p className="text-xs text-muted-foreground max-w-[200px] line-clamp-2">
              {score.matchCategory ? score.explanation : 'Add your stats to see Reach/Match/Safety'}
            </p>
          )}
        </div>
      </div>

      {/* Score breakdown */}
      {showBreakdown && (
        <Accordion type="single" collapsible className="mt-4">
          <AccordionItem value="breakdown" className="border-none">
            <AccordionTrigger className="text-sm py-2 hover:no-underline">
              Why this score?
            </AccordionTrigger>
            <AccordionContent>
              <div className="space-y-3 pt-2">
                {score.components.map((component) => (
                  <div key={component.name} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {component.name}
                      </span>
                      <span className="font-medium">
                        {Math.round(component.score)}/100
                        <span className="text-xs text-muted-foreground ml-1">
                          (×{(component.weight * 100).toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          getProgressColor(component.score)
                        )}
                        style={{ width: `${component.score}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {component.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      )}
    </div>
  )
}

export function ScoreBadge({
  score,
  className,
}: {
  score: number
  className?: string
}) {
  const getColor = (value: number) => {
    if (value >= 80) return 'bg-green-100 text-green-800 border-green-200'
    if (value >= 60) return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    if (value >= 40) return 'bg-orange-100 text-orange-800 border-orange-200'
    return 'bg-red-100 text-red-800 border-red-200'
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-full border text-xs font-bold',
        getColor(score),
        className
      )}
    >
      {score}
    </span>
  )
}
