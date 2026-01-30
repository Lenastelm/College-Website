'use client'

import { useState } from 'react'
import { 
  Trophy, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Medal,
  Star,
  Users,
  Briefcase,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

// Types for program ranking data
export interface ProgramRankingData {
  id: string
  majorName: string
  nationalRank: number | null
  rankingTier: string | null
  rankingSource: string | null
  rankingYear: number | null
  rankingScore: number | null
  rankChange: number | null
  peerPrograms: string[]
  categoryRanks: {
    research?: number
    employment?: number
    diversity?: number
    teaching?: number
    value?: number
  } | null
  strengthScore: number | null
  majorMedianSalary: number | null
  majorEmployRate: number | null
  facultyCount: number | null
  studentFacultyRatio: number | null
  notableFaculty: string[]
  topEmployers: string[]
}

interface ProgramRankingsProps {
  programs: ProgramRankingData[]
  universityName: string
  className?: string
}

// Tier badge colors
const TIER_CONFIG: Record<string, { label: string; color: string; icon: typeof Trophy }> = {
  top10: { label: 'Top 10', color: 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white', icon: Trophy },
  top25: { label: 'Top 25', color: 'bg-gradient-to-r from-slate-400 to-slate-500 text-white', icon: Medal },
  top50: { label: 'Top 50', color: 'bg-gradient-to-r from-amber-600 to-amber-700 text-white', icon: Star },
  top100: { label: 'Top 100', color: 'bg-blue-100 text-blue-800', icon: Star },
  unranked: { label: 'Emerging', color: 'bg-gray-100 text-gray-600', icon: Star },
}

// Get ordinal suffix
function getOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

// Format salary
function formatSalary(salary: number | null): string {
  if (!salary) return 'N/A'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(salary)
}

// Single program ranking card
function ProgramRankingCard({ program }: { program: ProgramRankingData }) {
  const [isExpanded, setIsExpanded] = useState(false)
  
  const tierConfig = TIER_CONFIG[program.rankingTier || 'unranked'] || TIER_CONFIG.unranked
  const TierIcon = tierConfig.icon

  return (
    <Card className={cn(
      'overflow-hidden transition-all duration-300',
      isExpanded ? 'ring-2 ring-primary/20' : 'hover:shadow-md'
    )}>
      <CardHeader 
        className="cursor-pointer py-4"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between gap-4">
          {/* Left: Rank & Name */}
          <div className="flex items-center gap-4 min-w-0 flex-1">
            {/* Rank Circle */}
            {program.nationalRank ? (
              <div className={cn(
                'flex flex-col items-center justify-center w-16 h-16 rounded-xl shrink-0',
                program.nationalRank <= 10 
                  ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-lg shadow-amber-200' 
                  : program.nationalRank <= 25 
                  ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white shadow-md' 
                  : program.nationalRank <= 50 
                  ? 'bg-gradient-to-br from-amber-600 to-amber-700 text-white' 
                  : 'bg-slate-100 text-slate-700'
              )}>
                <span className="text-2xl font-bold leading-none">
                  #{program.nationalRank}
                </span>
                <span className="text-[10px] opacity-80 font-medium">in US</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-slate-100 text-slate-500 shrink-0">
                <Star className="w-6 h-6" />
                <span className="text-[10px]">Unranked</span>
              </div>
            )}

            {/* Program Info */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <Badge className={tierConfig.color}>
                  <TierIcon className="w-3 h-3 mr-1" />
                  {tierConfig.label}
                </Badge>
                {program.rankChange !== null && program.rankChange !== 0 && (
                  <Badge variant="outline" className={cn(
                    'text-xs',
                    program.rankChange > 0 ? 'text-green-600 border-green-200' : 'text-red-600 border-red-200'
                  )}>
                    {program.rankChange > 0 ? (
                      <TrendingUp className="w-3 h-3 mr-1" />
                    ) : (
                      <TrendingDown className="w-3 h-3 mr-1" />
                    )}
                    {program.rankChange > 0 ? '+' : ''}{program.rankChange}
                  </Badge>
                )}
              </div>
              <h3 className="font-semibold text-lg truncate">{program.majorName}</h3>
              {program.rankingSource && program.rankingYear && (
                <p className="text-xs text-muted-foreground">
                  Source: {program.rankingSource} ({program.rankingYear})
                </p>
              )}
            </div>
          </div>

          {/* Right: Quick Stats */}
          <div className="hidden sm:flex items-center gap-6 shrink-0">
            {program.majorMedianSalary && (
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Median Salary</p>
                <p className="font-semibold text-green-600">{formatSalary(program.majorMedianSalary)}</p>
              </div>
            )}
            {program.majorEmployRate && (
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Employment</p>
                <p className="font-semibold">{Math.round(program.majorEmployRate * 100)}%</p>
              </div>
            )}
            <Button variant="ghost" size="icon">
              {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0 pb-5 space-y-6 border-t animate-in slide-in-from-top-2 duration-200">
          {/* Category Rankings */}
          {program.categoryRanks && Object.keys(program.categoryRanks).length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-3 flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                Category Rankings
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(program.categoryRanks).map(([category, rank]) => (
                  <div 
                    key={category}
                    className="p-3 rounded-lg bg-muted/50 text-center"
                  >
                    <p className="text-lg font-bold">#{rank}</p>
                    <p className="text-xs text-muted-foreground capitalize">{category}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border bg-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Briefcase className="w-4 h-4" />
                <span className="text-xs">Median Salary</span>
              </div>
              <p className="text-xl font-bold text-green-600">
                {formatSalary(program.majorMedianSalary)}
              </p>
            </div>
            <div className="p-4 rounded-lg border bg-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs">Employment Rate</span>
              </div>
              <p className="text-xl font-bold">
                {program.majorEmployRate ? `${Math.round(program.majorEmployRate * 100)}%` : 'N/A'}
              </p>
            </div>
            <div className="p-4 rounded-lg border bg-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <Users className="w-4 h-4" />
                <span className="text-xs">Faculty</span>
              </div>
              <p className="text-xl font-bold">
                {program.facultyCount || 'N/A'}
              </p>
            </div>
            <div className="p-4 rounded-lg border bg-card">
              <div className="flex items-center gap-2 text-muted-foreground mb-1">
                <GraduationCap className="w-4 h-4" />
                <span className="text-xs">Student:Faculty</span>
              </div>
              <p className="text-xl font-bold">
                {program.studentFacultyRatio ? `${program.studentFacultyRatio}:1` : 'N/A'}
              </p>
            </div>
          </div>

          {/* Peer Programs */}
          {program.peerPrograms && program.peerPrograms.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <Medal className="w-4 h-4" />
                Similar Ranked Programs
              </h4>
              <div className="flex flex-wrap gap-2">
                {program.peerPrograms.map((peer, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">
                    {peer}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Top Employers */}
          {program.topEmployers && program.topEmployers.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <Briefcase className="w-4 h-4" />
                Top Employers
              </h4>
              <div className="flex flex-wrap gap-2">
                {program.topEmployers.map((employer, i) => (
                  <Badge key={i} variant="outline" className="text-xs">
                    {employer}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Notable Faculty */}
          {program.notableFaculty && program.notableFaculty.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2 flex items-center gap-2">
                <Star className="w-4 h-4" />
                Notable Faculty
              </h4>
              <div className="flex flex-wrap gap-2">
                {program.notableFaculty.map((faculty, i) => (
                  <Badge key={i} variant="secondary" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                    {faculty}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}

// Main component showing all program rankings for a university
export function ProgramRankings({ programs, universityName, className }: ProgramRankingsProps) {
  const [showAll, setShowAll] = useState(false)
  
  // Sort by rank (ranked first, then unranked)
  const sortedPrograms = [...programs].sort((a, b) => {
    if (a.nationalRank && b.nationalRank) return a.nationalRank - b.nationalRank
    if (a.nationalRank) return -1
    if (b.nationalRank) return 1
    return (b.strengthScore || 0) - (a.strengthScore || 0)
  })

  const displayedPrograms = showAll ? sortedPrograms : sortedPrograms.slice(0, 5)
  
  // Stats
  const rankedCount = programs.filter(p => p.nationalRank).length
  const topPrograms = programs.filter(p => p.nationalRank && p.nationalRank <= 25).length

  if (programs.length === 0) {
    return (
      <Card className={cn('border-dashed', className)}>
        <CardContent className="py-12 text-center">
          <Trophy className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="font-semibold text-lg mb-2">No Program Rankings Available</h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Ranking data for specific programs at this university is not yet available.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header with Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            Program Rankings
          </h2>
          <p className="text-muted-foreground text-sm">
            How {universityName}&apos;s programs rank nationally
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
                  <Trophy className="w-4 h-4 text-amber-600" />
                  <span className="font-semibold text-amber-700">{topPrograms}</span>
                  <span className="text-xs text-amber-600">Top 25 Programs</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Programs ranked in the top 25 nationally</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted">
            <span className="font-semibold">{rankedCount}/{programs.length}</span>
            <span className="text-xs text-muted-foreground">Ranked</span>
          </div>
        </div>
      </div>

      {/* Program List */}
      <div className="space-y-4">
        {displayedPrograms.map((program) => (
          <ProgramRankingCard key={program.id} program={program} />
        ))}
      </div>

      {/* Show More Button */}
      {sortedPrograms.length > 5 && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? (
              <>
                <ChevronUp className="w-4 h-4 mr-2" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4 mr-2" />
                Show All {sortedPrograms.length} Programs
              </>
            )}
          </Button>
        </div>
      )}

      {/* Disclaimer */}
      <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
        <Info className="w-3 h-3" />
        Rankings aggregated from US News, QS, CSRankings, and other public sources.
      </p>
    </div>
  )
}

// Compact version for cards/lists
export function ProgramRankingBadge({ 
  majorName, 
  rank, 
  tier,
  className 
}: { 
  majorName: string
  rank: number | null
  tier: string | null
  className?: string
}) {
  const tierConfig = TIER_CONFIG[tier || 'unranked'] || TIER_CONFIG.unranked

  if (!rank) return null

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge className={cn(tierConfig.color, 'gap-1', className)}>
            #{rank}
            <span className="opacity-80">{majorName}</span>
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>{getOrdinal(rank)} nationally in {majorName}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
