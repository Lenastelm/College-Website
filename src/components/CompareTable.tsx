'use client'

import { X, Trophy, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScoreBadge } from '@/components/ScoreDisplay'
import { formatCurrency, formatPercent, getClimateEmoji, cn } from '@/lib/utils'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'
import { useAppStore } from '@/store'

interface CompareTableProps {
  universities: Array<{
    university: University
    score?: ScoreBreakdown
  }>
  className?: string
}

interface CompareField {
  key: string
  label: string
  getValue: (uni: University) => string | number | null
  format?: (value: string | number | null) => string
  isBetter?: 'higher' | 'lower' | null
}

const compareFields: CompareField[] = [
  {
    key: 'score',
    label: 'Match Score',
    getValue: () => null, // Handled separately
    isBetter: 'higher',
  },
  {
    key: 'avgNetPrice',
    label: 'Net Price',
    getValue: (uni) => uni.avgNetPrice ?? uni.tuitionOutState,
    format: (v) => (v ? formatCurrency(v as number) : 'N/A'),
    isBetter: 'lower',
  },
  {
    key: 'acceptanceRate',
    label: 'Acceptance Rate',
    getValue: (uni) => uni.acceptanceRate,
    format: (v) => (v !== null ? formatPercent(v as number) : 'N/A'),
    isBetter: 'higher',
  },
  {
    key: 'graduationRate6yr',
    label: 'Graduation Rate',
    getValue: (uni) => uni.graduationRate6yr,
    format: (v) => (v !== null ? formatPercent(v as number) : 'N/A'),
    isBetter: 'higher',
  },
  {
    key: 'medianEarnings10yr',
    label: 'Median Salary (10yr)',
    getValue: (uni) => uni.medianEarnings10yr,
    format: (v) => (v ? formatCurrency(v as number) : 'N/A'),
    isBetter: 'higher',
  },
  {
    key: 'undergradSize',
    label: 'Student Size',
    getValue: (uni) => uni.undergradSize,
    format: (v) => (v ? (v as number).toLocaleString() : 'N/A'),
    isBetter: null,
  },
  {
    key: 'satRange',
    label: 'SAT Range',
    getValue: (uni) =>
      uni.satMath25 && uni.satMath75
        ? `${uni.satMath25 + (uni.satReading25 ?? 0)}-${uni.satMath75 + (uni.satReading75 ?? 0)}`
        : null,
    format: (v) => v?.toString() ?? 'N/A',
    isBetter: null,
  },
  {
    key: 'actRange',
    label: 'ACT Range',
    getValue: (uni) =>
      uni.actComposite25 && uni.actComposite75
        ? `${uni.actComposite25}-${uni.actComposite75}`
        : null,
    format: (v) => v?.toString() ?? 'N/A',
    isBetter: null,
  },
  {
    key: 'climate',
    label: 'Climate',
    getValue: (uni) => uni.climateTag,
    format: (v) =>
      v ? `${getClimateEmoji(v as string)} ${(v as string).charAt(0).toUpperCase() + (v as string).slice(1)}` : 'N/A',
    isBetter: null,
  },
  {
    key: 'campusType',
    label: 'Campus Type',
    getValue: (uni) => uni.campusType,
    format: (v) =>
      v
        ? (v as string)
            .replace('_', ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : 'N/A',
    isBetter: null,
  },
  {
    key: 'institutionType',
    label: 'Type',
    getValue: (uni) => uni.institutionType,
    format: (v) =>
      v
        ? (v as string)
            .replace('_', ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : 'N/A',
    isBetter: null,
  },
  {
    key: 'retentionRate',
    label: 'Retention Rate',
    getValue: (uni) => uni.retentionRate,
    format: (v) => (v !== null ? formatPercent(v as number) : 'N/A'),
    isBetter: 'higher',
  },
]

function findWinner(
  values: (string | number | null)[],
  isBetter: 'higher' | 'lower' | null
): number | null {
  if (!isBetter) return null

  const numericValues = values.map((v) =>
    typeof v === 'number' ? v : parseFloat(String(v)) || null
  )

  const validIndices = numericValues
    .map((v, i) => (v !== null ? i : -1))
    .filter((i) => i !== -1)

  if (validIndices.length < 2) return null

  let winnerIdx = validIndices[0]
  for (const idx of validIndices) {
    const current = numericValues[idx]!
    const best = numericValues[winnerIdx]!
    if (isBetter === 'higher' && current > best) {
      winnerIdx = idx
    } else if (isBetter === 'lower' && current < best) {
      winnerIdx = idx
    }
  }

  return winnerIdx
}

export function CompareTable({ universities, className }: CompareTableProps) {
  const { removeFromCompare, clearCompare } = useAppStore()

  if (universities.length === 0) {
    return (
      <Card className={className}>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Add universities to compare by clicking the "Compare" button on
            university cards.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="flex flex-row items-center justify-between py-4">
        <CardTitle className="text-lg">Compare Universities</CardTitle>
        <Button variant="ghost" size="sm" onClick={clearCompare}>
          Clear All
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="p-4 text-left text-sm font-medium text-muted-foreground w-40">
                  
                </th>
                {universities.map(({ university }) => (
                  <th key={university.id} className="p-4 text-left min-w-[180px]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/university/${university.id}`}
                          className="font-semibold hover:text-primary line-clamp-2"
                        >
                          {university.name}
                        </Link>
                        <p className="text-xs text-muted-foreground mt-1">
                          {university.city}, {university.state}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0"
                        onClick={() => removeFromCompare(university.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compareFields.map((field) => {
                let values: (string | number | null)[]
                let winner: number | null = null

                if (field.key === 'score') {
                  values = universities.map(
                    ({ score }) => score?.total ?? null
                  )
                  winner = findWinner(values, 'higher')
                } else {
                  values = universities.map(({ university }) =>
                    field.getValue(university)
                  )
                  winner = findWinner(values, field.isBetter ?? null)
                }

                return (
                  <tr key={field.key} className="border-b last:border-0">
                    <td className="p-4 text-sm font-medium text-muted-foreground">
                      {field.label}
                    </td>
                    {universities.map(({ university, score }, idx) => {
                      let displayValue: React.ReactNode

                      if (field.key === 'score' && score) {
                        displayValue = (
                          <div className="flex items-center gap-2">
                            <ScoreBadge score={score.total} />
                            <Badge
                              variant={score.matchCategory}
                              className="capitalize text-xs"
                            >
                              {score.matchCategory}
                            </Badge>
                          </div>
                        )
                      } else {
                        const value = values[idx]
                        displayValue = field.format
                          ? field.format(value)
                          : value?.toString() ?? 'N/A'
                      }

                      return (
                        <td
                          key={university.id}
                          className={cn(
                            'p-4 text-sm',
                            winner === idx &&
                              'bg-green-50 font-medium text-green-700'
                          )}
                        >
                          <div className="flex items-center gap-2">
                            {winner === idx && (
                              <Trophy className="w-4 h-4 text-green-600" />
                            )}
                            {displayValue}
                          </div>
                        </td>
                      )
                    })}
                  </tr>
                )
              })}

              {/* Programs row */}
              <tr className="border-b">
                <td className="p-4 text-sm font-medium text-muted-foreground">
                  Programs
                </td>
                {universities.map(({ university }) => (
                  <td key={university.id} className="p-4">
                    <div className="flex flex-wrap gap-1">
                      {university.programs?.slice(0, 5).map((program) => (
                        <Badge
                          key={program}
                          variant="secondary"
                          className="text-xs"
                        >
                          {program}
                        </Badge>
                      ))}
                      {(university.programs?.length ?? 0) > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{university.programs!.length - 5}
                        </Badge>
                      )}
                    </div>
                  </td>
                ))}
              </tr>

              {/* Website row */}
              <tr>
                <td className="p-4 text-sm font-medium text-muted-foreground">
                  Website
                </td>
                {universities.map(({ university }) => (
                  <td key={university.id} className="p-4">
                    {university.website ? (
                      <a
                        href={university.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline inline-flex items-center gap-1 text-sm"
                      >
                        Visit Site
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground text-sm">N/A</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
