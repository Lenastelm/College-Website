'use client'

import { useState } from 'react'
import { Sparkles, Loader2, AlertTriangle, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { UniversityCard } from '@/components/UniversityCard'
import { cn } from '@/lib/utils'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'
import type { SearchFilters } from '@/lib/validators'

interface AIResultsProps {
  filters: SearchFilters
  onGetRecommendations: () => Promise<AIResponse | null>
  className?: string
}

interface AIResponse {
  universities: {
    reach: Array<{ university: University; score: ScoreBreakdown }>
    match: Array<{ university: University; score: ScoreBreakdown }>
    safety: Array<{ university: University; score: ScoreBreakdown }>
  }
  explanation: string
  advice: string[]
  disclaimer: string
}

export function AIResults({
  filters,
  onGetRecommendations,
  className,
}: AIResultsProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<AIResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showAllReach, setShowAllReach] = useState(false)
  const [showAllMatch, setShowAllMatch] = useState(false)
  const [showAllSafety, setShowAllSafety] = useState(false)

  const handleGetRecommendations = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await onGetRecommendations()
      setResult(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get recommendations')
    } finally {
      setIsLoading(false)
    }
  }

  if (!result) {
    return (
      <Card className={cn('overflow-hidden', className)}>
        <CardContent className="p-8">
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-purple-100 to-blue-100">
              <Sparkles className="w-8 h-8 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-2">AI University Matcher</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Get personalized university recommendations based on your criteria.
                Our AI will analyze your preferences and suggest reach, match, and
                safety schools with detailed explanations.
              </p>
            </div>
            <Button
              onClick={handleGetRecommendations}
              disabled={isLoading}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Get AI Recommendations
                </>
              )}
            </Button>
            {error && (
              <p className="text-sm text-destructive flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {error}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    )
  }

  const { universities, explanation, advice, disclaimer } = result

  const renderSection = (
    title: string,
    items: Array<{ university: University; score: ScoreBreakdown }>,
    variant: 'reach' | 'match' | 'safety',
    showAll: boolean,
    setShowAll: (v: boolean) => void
  ) => {
    if (items.length === 0) return null
    const displayItems = showAll ? items : items.slice(0, 3)

    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant={variant} className="capitalize">
            {variant}
          </Badge>
          <span className="text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? 'school' : 'schools'}
          </span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayItems.map(({ university, score }) => (
            <UniversityCard
              key={university.id}
              university={university}
              score={score}
              showScore
            />
          ))}
        </div>
        {items.length > 3 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAll(!showAll)}
            className="w-full"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-4 h-4 mr-1" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-1" />
                Show {items.length - 3} More
              </>
            )}
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* AI Explanation */}
      <Card className="bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-600" />
            AI Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-foreground/80">{explanation}</p>
          
          {advice.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-yellow-600" />
                Advice for Your Application
              </h4>
              <ul className="space-y-1">
                {advice.map((tip, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-muted-foreground flex items-start gap-2"
                  >
                    <span className="text-purple-600 font-medium">•</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-muted-foreground italic border-t pt-3 mt-3">
            {disclaimer}
          </p>
        </CardContent>
      </Card>

      {/* University Sections */}
      <div className="space-y-8">
        {renderSection(
          'Reach Schools',
          universities.reach,
          'reach',
          showAllReach,
          setShowAllReach
        )}
        {renderSection(
          'Match Schools',
          universities.match,
          'match',
          showAllMatch,
          setShowAllMatch
        )}
        {renderSection(
          'Safety Schools',
          universities.safety,
          'safety',
          showAllSafety,
          setShowAllSafety
        )}
      </div>

      {/* Regenerate button */}
      <div className="flex justify-center pt-4">
        <Button
          variant="outline"
          onClick={handleGetRecommendations}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Regenerating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Get New Recommendations
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

// Simplified AI Results for embedding in search results
export function AIResultsSummary({
  isLoading,
  explanation,
  advice,
}: {
  isLoading: boolean
  explanation?: string
  advice?: string[]
}) {
  if (isLoading) {
    return (
      <Card className="bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200">
        <CardContent className="p-6 flex items-center justify-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
          <span className="text-sm text-muted-foreground">
            AI is analyzing your matches...
          </span>
        </CardContent>
      </Card>
    )
  }

  if (!explanation) return null

  return (
    <Card className="bg-gradient-to-br from-purple-50 to-blue-50 border-purple-200">
      <CardContent className="p-6 space-y-3">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 mt-0.5" />
          <div className="space-y-2">
            <p className="text-sm">{explanation}</p>
            {advice && advice.length > 0 && (
              <div className="text-xs text-muted-foreground">
                <span className="font-medium">Quick tip:</span> {advice[0]}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
