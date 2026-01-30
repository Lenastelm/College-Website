'use client'

import Link from 'next/link'
import { MapPin, DollarSign, Users, GraduationCap, Bookmark, Scale, ExternalLink, ClipboardList, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScoreDisplay, ScoreBadge } from '@/components/ScoreDisplay'
import { formatCurrency, formatPercent, getClimateEmoji, cn } from '@/lib/utils'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'
import { useAppStore } from '@/store'
import type { VibeProfile } from '@/lib/validators'

// Type for quick vibe indicator
interface VibeIndicator {
  icon: string
  label: string
  status: 'match' | 'partial' | 'mismatch'
  shortNote: string
}

// Generate quick vibe summary for card display
function generateVibeIndicators(university: University, vibeProfile: VibeProfile | null): VibeIndicator[] {
  if (!vibeProfile) return []

  const indicators: VibeIndicator[] = []
  const campusType = university.campusType || 'unknown'
  const studentSize = university.undergradSize || 0
  const climate = university.climateTag || 'mild'
  
  // Location/City preference
  const prefersCityLife = vibeProfile.cityVibe > 0.7
  const prefersQuiet = vibeProfile.cityVibe < 0.3
  
  if (prefersCityLife) {
    if (campusType === 'urban') {
      indicators.push({ icon: '🏙️', label: 'Location', status: 'match', shortNote: 'Urban campus' })
    } else if (campusType === 'suburban') {
      indicators.push({ icon: '🏙️', label: 'Location', status: 'partial', shortNote: 'Suburban (not city)' })
    } else {
      indicators.push({ icon: '🏙️', label: 'Location', status: 'mismatch', shortNote: 'Rural area' })
    }
  } else if (prefersQuiet) {
    if (campusType === 'rural' || campusType === 'suburban') {
      indicators.push({ icon: '🌲', label: 'Location', status: 'match', shortNote: `${campusType} campus` })
    } else {
      indicators.push({ icon: '🌲', label: 'Location', status: 'mismatch', shortNote: 'Urban (busy)' })
    }
  }

  // Weather preference
  if (vibeProfile.weatherPref !== 'any') {
    const wantsWarm = vibeProfile.weatherPref === 'warm'
    if (wantsWarm) {
      if (climate === 'warm') {
        indicators.push({ icon: '☀️', label: 'Weather', status: 'match', shortNote: 'Warm climate' })
      } else if (climate === 'mild') {
        indicators.push({ icon: '☀️', label: 'Weather', status: 'partial', shortNote: 'Mild (some cold)' })
      } else {
        indicators.push({ icon: '☀️', label: 'Weather', status: 'mismatch', shortNote: 'Cold winters' })
      }
    } else {
      if (climate === 'cold') {
        indicators.push({ icon: '❄️', label: 'Weather', status: 'match', shortNote: 'Four seasons' })
      } else {
        indicators.push({ icon: '❄️', label: 'Weather', status: 'mismatch', shortNote: `${climate} climate` })
      }
    }
  }

  // Social preference
  const wantsActive = vibeProfile.socialLife > 0.7
  const wantsQuiet = vibeProfile.socialLife < 0.4
  
  if (wantsActive) {
    if (studentSize > 15000) {
      indicators.push({ icon: '🎉', label: 'Social', status: 'match', shortNote: 'Big party scene' })
    } else if (studentSize > 5000) {
      indicators.push({ icon: '🎉', label: 'Social', status: 'partial', shortNote: 'Medium social life' })
    } else {
      indicators.push({ icon: '🎉', label: 'Social', status: 'mismatch', shortNote: 'Small/quiet campus' })
    }
  } else if (wantsQuiet) {
    if (studentSize < 5000) {
      indicators.push({ icon: '🤝', label: 'Social', status: 'match', shortNote: 'Close community' })
    } else {
      indicators.push({ icon: '🤝', label: 'Social', status: 'partial', shortNote: 'Larger campus' })
    }
  }

  // Career focus
  if (vibeProfile.careerFocus === 'internships') {
    if (campusType === 'urban') {
      indicators.push({ icon: '💼', label: 'Career', status: 'match', shortNote: 'Great for internships' })
    } else {
      indicators.push({ icon: '💼', label: 'Career', status: 'partial', shortNote: 'Less city access' })
    }
  } else if (vibeProfile.careerFocus === 'research') {
    const isResearch = university.carnegieClass?.toLowerCase().includes('research') || 
                       university.carnegieClass?.toLowerCase().includes('doctoral')
    if (isResearch) {
      indicators.push({ icon: '🔬', label: 'Research', status: 'match', shortNote: 'Research university' })
    } else {
      indicators.push({ icon: '🔬', label: 'Research', status: 'partial', shortNote: 'Less research focus' })
    }
  }

  // Academic rigor
  if (vibeProfile.academicIntensity > 0.6) {
    const acceptRate = university.acceptanceRate || 0.5
    if (acceptRate < 0.3) {
      indicators.push({ icon: '📚', label: 'Academics', status: 'match', shortNote: 'Highly selective' })
    } else if (acceptRate < 0.5) {
      indicators.push({ icon: '📚', label: 'Academics', status: 'partial', shortNote: 'Moderately selective' })
    } else {
      indicators.push({ icon: '📚', label: 'Academics', status: 'partial', shortNote: 'Less competitive' })
    }
  }

  return indicators.slice(0, 5) // Limit for card space
}

interface UniversityCardProps {
  university: University
  score?: ScoreBreakdown
  showScore?: boolean
  compact?: boolean
  className?: string
}

export function UniversityCard({
  university,
  score,
  showScore = true,
  compact = false,
  className,
}: UniversityCardProps) {
  const { 
    compareList, 
    addToCompare, 
    removeFromCompare,
    savedUniversities,
    saveUniversity,
    unsaveUniversity,
    applications,
    addApplication,
    removeApplication,
    vibeProfile,
    hasCompletedVibeQuiz,
  } = useAppStore()
  
  const isInCompare = compareList.includes(university.id)
  const isSaved = savedUniversities.includes(university.id)
  const isTracked = applications.some(a => a.universityId === university.id)
  const canAddToCompare = compareList.length < 5
  
  // Get personalized vibe indicators for quick summary
  const vibeIndicators = generateVibeIndicators(university, vibeProfile)

  const handleCompareToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isInCompare) {
      removeFromCompare(university.id)
    } else if (canAddToCompare) {
      addToCompare(university.id)
    }
  }

  const handleSaveToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isSaved) {
      unsaveUniversity(university.id)
    } else {
      saveUniversity(university.id)
    }
  }

  const handleTrackToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isTracked) {
      removeApplication(university.id)
    } else {
      // Determine priority based on acceptance rate
      let priority: 'reach' | 'match' | 'safety' = 'match'
      if (university.acceptanceRate) {
        if (university.acceptanceRate < 0.2) priority = 'reach'
        else if (university.acceptanceRate > 0.5) priority = 'safety'
      }
      addApplication(university.id, university.name, priority)
    }
  }

  if (compact) {
    return (
      <Link href={`/university/${university.id}`}>
        <Card className={cn('card-hover cursor-pointer', className)}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{university.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {university.city}, {university.state}
                </p>
              </div>
              {score && <ScoreBadge score={score.total} />}
            </div>
          </CardContent>
        </Card>
      </Link>
    )
  }

  return (
    <Card className={cn('card-hover overflow-hidden', className)}>
      <CardContent className="p-0">
        <Link href={`/university/${university.id}`} className="block">
          {/* Header */}
          <div className="p-5 pb-3">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {score && score.total >= 80 && (
                    <Badge variant="match" className="text-xs">
                      Best Match
                    </Badge>
                  )}
                  {university.institutionType && (
                    <Badge variant="outline" className="text-xs capitalize">
                      {university.institutionType.replace('_', ' ')}
                    </Badge>
                  )}
                </div>
                <h3 className="font-semibold text-lg leading-tight mb-1">
                  {university.name}
                </h3>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {university.city}, {university.state}
                  {university.climateTag && (
                    <span className="ml-2">
                      {getClimateEmoji(university.climateTag)}
                      {university.currentTemp && (
                        <span className="text-xs ml-1">
                          {Math.round(university.currentTemp)}°F
                        </span>
                      )}
                    </span>
                  )}
                </p>
              </div>
              
              {/* Score */}
              {showScore && score && (
                <ScoreDisplay score={score} size="sm" />
              )}
            </div>
          </div>

          {/* Metrics */}
          <div className="px-5 pb-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              {/* Cost */}
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground leading-none mb-1">Cost</p>
                  <p className="font-semibold leading-none">
                    {formatCurrency(university.avgNetPrice ?? university.tuitionOutState)}
                  </p>
                </div>
              </div>
              
              {/* Acceptance */}
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground leading-none mb-1">Acceptance</p>
                  <p className="font-semibold leading-none">
                    {formatPercent(university.acceptanceRate)}
                  </p>
                </div>
              </div>
              
              {/* Students */}
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground leading-none mb-1">Students</p>
                  <p className="font-semibold leading-none">
                    {university.undergradSize?.toLocaleString() ?? 'N/A'}
                  </p>
                </div>
              </div>
              
              {/* SAT Range */}
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 text-[9px] font-bold text-muted-foreground flex-shrink-0 flex items-center justify-center">
                  SAT
                </span>
                <div>
                  <p className="text-xs text-muted-foreground leading-none mb-1">Range</p>
                  <p className="font-semibold leading-none">
                    {university.satMath25 && university.satMath75
                      ? `${university.satMath25 + (university.satReading25 ?? 0)}-${university.satMath75 + (university.satReading75 ?? 0)}`
                      : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            {/* Programs */}
            {university.programs && university.programs.length > 0 && (
              <div className="mt-3 h-7 overflow-hidden">
                <div className="flex flex-wrap gap-1.5">
                  {university.programs.slice(0, 3).map((program) => (
                    <Badge key={program} variant="secondary" className="text-xs">
                      {program}
                    </Badge>
                  ))}
                  {university.programs.length > 3 && (
                    <Badge variant="outline" className="text-xs">
                      +{university.programs.length - 3}
                    </Badge>
                  )}
                </div>
              </div>
            )}

            {/* Personalized Vibe Indicators - quick summary */}
            {hasCompletedVibeQuiz && vibeIndicators.length > 0 && (
              <div className="mt-4 p-3 rounded-xl bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-violet-500" />
                    <span className="text-xs font-semibold text-violet-700">Your Vibe Match</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {vibeIndicators.filter(i => i.status === 'match').length > 0 && (
                      <Badge className="text-[10px] px-1.5 py-0 bg-emerald-500 hover:bg-emerald-600">
                        {vibeIndicators.filter(i => i.status === 'match').length}✓
                      </Badge>
                    )}
                    {vibeIndicators.filter(i => i.status === 'mismatch').length > 0 && (
                      <Badge className="text-[10px] px-1.5 py-0 bg-rose-500 hover:bg-rose-600">
                        {vibeIndicators.filter(i => i.status === 'mismatch').length}✗
                      </Badge>
                    )}
                  </div>
                </div>
                
                {/* Quick indicator pills */}
                <div className="flex flex-wrap gap-1.5">
                  {vibeIndicators.map((indicator, idx) => (
                    <div 
                      key={idx} 
                      className={cn(
                        'flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium',
                        indicator.status === 'match' && 'bg-emerald-100 text-emerald-700 border border-emerald-200',
                        indicator.status === 'partial' && 'bg-amber-100 text-amber-700 border border-amber-200',
                        indicator.status === 'mismatch' && 'bg-rose-100 text-rose-700 border border-rose-200',
                      )}
                    >
                      <span>{indicator.icon}</span>
                      <span>{indicator.shortNote}</span>
                      {indicator.status === 'match' && <CheckCircle2 className="w-3 h-3" />}
                    </div>
                  ))}
                </div>
                
                {/* CTA to see full analysis */}
                <p className="mt-2 pt-2 border-t border-violet-100 text-xs text-violet-500 flex items-center gap-1">
                  Click to see full personalized analysis
                  <ArrowRight className="w-3 h-3" />
                </p>
              </div>
            )}

            {/* Summary explanation - show only if no vibe indicators */}
            {score && (!hasCompletedVibeQuiz || vibeIndicators.length === 0) && (
              <p className="mt-3 text-xs text-muted-foreground line-clamp-2">
                {score.explanation}
              </p>
            )}
          </div>
        </Link>

        {/* Actions */}
        <div className="px-5 py-3 border-t bg-muted/30 flex items-center justify-between">
          <div className="flex items-center gap-1 flex-wrap">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleTrackToggle}
              className={cn(isTracked && 'text-violet-600')}
            >
              <ClipboardList className={cn('w-4 h-4 mr-1', isTracked && 'fill-violet-100')} />
              {isTracked ? 'Tracking' : 'Track'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSaveToggle}
              className={cn(isSaved && 'text-primary')}
            >
              <Bookmark className={cn('w-4 h-4 mr-1', isSaved && 'fill-current')} />
              {isSaved ? 'Saved' : 'Save'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCompareToggle}
              disabled={!isInCompare && !canAddToCompare}
              className={cn(isInCompare && 'text-primary')}
            >
              <Scale className="w-4 h-4 mr-1" />
              {isInCompare ? 'Compare' : 'Compare'}
            </Button>
          </div>
          
          {university.website && (
            <Button
              variant="ghost"
              size="sm"
              asChild
              onClick={(e) => e.stopPropagation()}
            >
              <a href={university.website} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-1" />
                Website
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export function UniversityCardSkeleton() {
  return (
    <Card className="overflow-hidden animate-pulse">
      <CardContent className="p-0">
        <div className="p-5 pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="h-4 w-20 bg-muted rounded" />
              <div className="h-6 w-3/4 bg-muted rounded" />
              <div className="h-4 w-1/2 bg-muted rounded" />
            </div>
            <div className="w-14 h-14 bg-muted rounded-full" />
          </div>
        </div>
        <div className="px-5 pb-4">
          <div className="grid grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-1">
                <div className="h-3 w-12 bg-muted rounded" />
                <div className="h-5 w-16 bg-muted rounded" />
              </div>
            ))}
          </div>
        </div>
        <div className="px-5 py-3 border-t bg-muted/30">
          <div className="flex gap-2">
            <div className="h-8 w-20 bg-muted rounded" />
            <div className="h-8 w-24 bg-muted rounded" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
