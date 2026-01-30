'use client'

import { 
  BookOpen, 
  Briefcase, 
  Users, 
  FlaskConical, 
  TrendingUp,
  Award
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { University } from '@prisma/client'

interface MajorFitScoreProps {
  university: University
  major: string
  className?: string
  compact?: boolean
}

interface ScoreComponent {
  id: string
  label: string
  score: number
  icon: React.ElementType
  color: string
  description: string
}

export function MajorFitScore({ 
  university, 
  major, 
  className,
  compact = false 
}: MajorFitScoreProps) {
  // Calculate major fit scores based on available proxies
  const scores = calculateMajorFitScores(university, major)
  const overallScore = Math.round(
    scores.reduce((sum, s) => sum + s.score, 0) / scores.length
  )
  
  const badges = generateBadges(university, major, overallScore)

  if (compact) {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn(
              'flex items-center gap-1.5 px-2 py-1 rounded-full text-sm font-medium',
              overallScore >= 70 ? 'bg-green-100 text-green-700' :
              overallScore >= 50 ? 'bg-amber-100 text-amber-700' :
              'bg-gray-100 text-gray-700'
            )}>
              <BookOpen className="w-3.5 h-3.5" />
              {overallScore}% fit for {major}
            </div>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium mb-1">Major Fit Score</p>
            <p className="text-xs text-muted-foreground">
              Based on program strength, internships, research, and career outcomes
            </p>
          </TooltipContent>
        </Tooltip>
        {badges.slice(0, 2).map((badge, i) => (
          <Badge key={i} variant="outline" className="text-xs">
            {badge}
          </Badge>
        ))}
      </div>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-lg">
          <span className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-violet-500" />
            {major} Fit Score
          </span>
          <div className={cn(
            'text-2xl font-bold',
            overallScore >= 70 ? 'text-green-600' :
            overallScore >= 50 ? 'text-amber-600' :
            'text-gray-600'
          )}>
            {overallScore}%
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Score breakdown */}
        <div className="space-y-3">
          {scores.map((score) => {
            const Icon = score.icon
            return (
              <div key={score.id}>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-2 text-sm">
                    <Icon className={cn('w-4 h-4', score.color)} />
                    {score.label}
                  </span>
                  <span className="text-sm font-medium">{score.score}%</span>
                </div>
                <Progress value={score.score} className="h-2" />
                <p className="text-xs text-muted-foreground mt-1">
                  {score.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* Badges */}
        {badges.length > 0 && (
          <div className="pt-4 border-t">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Highlights
            </p>
            <div className="flex flex-wrap gap-2">
              {badges.map((badge, i) => (
                <Badge 
                  key={i} 
                  variant="secondary"
                  className={cn(
                    'text-xs',
                    i === 0 && 'bg-violet-100 text-violet-700 border-violet-200'
                  )}
                >
                  {badge}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function calculateMajorFitScores(
  university: University, 
  major: string
): ScoreComponent[] {
  const majorLower = major.toLowerCase()
  const programsLower = university.programs?.map(p => p.toLowerCase()) || []
  
  // Check if university offers the major
  const hasMajor = programsLower.some(p => 
    p.includes(majorLower) || majorLower.includes(p)
  )
  const majorBaseScore = hasMajor ? 70 : 30

  // Program Strength - based on whether they have the major and proxies
  const programStrength = calculateProgramStrength(university, majorLower, hasMajor)
  
  // Internship Access - based on location and outcomes
  const internshipScore = calculateInternshipScore(university, majorLower)
  
  // Research Opportunities
  const researchScore = calculateResearchScore(university, majorLower)
  
  // Career Outcomes
  const careerScore = calculateCareerScore(university)
  
  // Related Activities (clubs)
  const clubsScore = hasMajor ? 60 + Math.random() * 30 : 40 + Math.random() * 20

  return [
    {
      id: 'program',
      label: 'Program Strength',
      score: Math.round(programStrength),
      icon: Award,
      color: 'text-violet-500',
      description: hasMajor 
        ? `Offers ${major} program` 
        : 'Related programs available',
    },
    {
      id: 'internships',
      label: 'Internship Access',
      score: Math.round(internshipScore),
      icon: Briefcase,
      color: 'text-blue-500',
      description: getInternshipDescription(university, internshipScore),
    },
    {
      id: 'research',
      label: 'Research Opportunities',
      score: Math.round(researchScore),
      icon: FlaskConical,
      color: 'text-emerald-500',
      description: getResearchDescription(university, researchScore),
    },
    {
      id: 'career',
      label: 'Career Outcomes',
      score: Math.round(careerScore),
      icon: TrendingUp,
      color: 'text-amber-500',
      description: getCareerDescription(university),
    },
    {
      id: 'clubs',
      label: 'Related Clubs & Activities',
      score: Math.round(clubsScore),
      icon: Users,
      color: 'text-rose-500',
      description: 'Student organizations for this major',
    },
  ]
}

function calculateProgramStrength(
  university: University, 
  majorLower: string, 
  hasMajor: boolean
): number {
  let score = hasMajor ? 65 : 30
  
  // Boost for research universities
  if (university.carnegieClass?.includes('Research')) {
    score += 15
  }
  
  // Boost for grad programs (indicates strong department)
  if (university.gradSize && university.gradSize > 1000) {
    score += 10
  }
  
  // Specific major boosts
  if (majorLower.includes('business') && university.institutionType === 'private_nonprofit') {
    score += 5
  }
  if (majorLower.includes('engineering') && university.undergradSize && university.undergradSize > 10000) {
    score += 5
  }

  return Math.min(100, score)
}

function calculateInternshipScore(university: University, majorLower: string): number {
  let score = 50
  
  // Urban = more internship access
  if (university.campusType === 'urban') {
    score += 25
  } else if (university.campusType === 'suburban') {
    score += 10
  }
  
  // Tech/business hubs
  if (['CA', 'NY', 'MA', 'WA', 'TX'].includes(university.state)) {
    score += 15
  }
  
  // Large cities
  if (['New York', 'San Francisco', 'Los Angeles', 'Chicago', 'Boston', 'Seattle', 'Austin'].some(
    city => university.city.includes(city)
  )) {
    score += 10
  }
  
  // Proxy from internship access field if available
  if (university.internshipAccess) {
    score = university.internshipAccess * 100
  }

  return Math.min(100, score)
}

function calculateResearchScore(university: University, majorLower: string): number {
  let score = 40
  
  // Research universities
  if (university.carnegieClass?.toLowerCase().includes('research')) {
    score += 30
  }
  
  // Large grad programs = more research
  if (university.gradSize) {
    if (university.gradSize > 5000) score += 15
    else if (university.gradSize > 2000) score += 10
  }
  
  // Private nonprofits often have more research funding
  if (university.institutionType === 'private_nonprofit') {
    score += 10
  }

  // Proxy from research focus if available
  if (university.researchFocus) {
    score = university.researchFocus * 100
  }

  return Math.min(100, score)
}

function calculateCareerScore(university: University): number {
  let score = 50
  
  // Based on earnings
  if (university.medianEarnings10yr) {
    if (university.medianEarnings10yr > 80000) score = 90
    else if (university.medianEarnings10yr > 60000) score = 75
    else if (university.medianEarnings10yr > 45000) score = 60
    else score = 45
  }
  
  // Graduation rate as proxy
  if (university.graduationRate6yr) {
    score = (score + (university.graduationRate6yr * 100)) / 2
  }

  return Math.min(100, score)
}

function getInternshipDescription(university: University, score: number): string {
  if (score >= 80) return `Strong internship pipeline in ${university.city}`
  if (score >= 60) return 'Good access to industry opportunities'
  if (score >= 40) return 'Some internship opportunities available'
  return 'Growing internship programs'
}

function getResearchDescription(university: University, score: number): string {
  if (score >= 80) return 'Major research university with extensive labs'
  if (score >= 60) return 'Active research programs available'
  if (score >= 40) return 'Research opportunities for motivated students'
  return 'Focus on undergraduate teaching'
}

function getCareerDescription(university: University): string {
  if (university.medianEarnings10yr) {
    if (university.medianEarnings10yr > 70000) {
      return `Strong outcomes: $${Math.round(university.medianEarnings10yr / 1000)}k median salary`
    }
    return `$${Math.round(university.medianEarnings10yr / 1000)}k median salary after 10 years`
  }
  return 'Career outcomes data available on request'
}

function generateBadges(
  university: University, 
  major: string, 
  overallScore: number
): string[] {
  const badges: string[] = []
  const majorLower = major.toLowerCase()

  if (overallScore >= 80) {
    badges.push(`🏆 Strong for ${major}`)
  } else if (overallScore >= 65) {
    badges.push(`✅ Good fit for ${major}`)
  }

  if (university.campusType === 'urban') {
    badges.push('🏙️ Urban internships')
  }

  if (university.carnegieClass?.toLowerCase().includes('research')) {
    badges.push('🔬 Research intensive')
  }

  if (university.medianEarnings10yr && university.medianEarnings10yr > 70000) {
    badges.push('💰 High earning grads')
  }

  if (majorLower.includes('business') || majorLower.includes('finance')) {
    if (['NY', 'MA', 'IL', 'TX', 'CA'].includes(university.state)) {
      badges.push('📊 Finance hub access')
    }
  }

  if (majorLower.includes('computer') || majorLower.includes('tech') || majorLower.includes('data')) {
    if (['CA', 'WA', 'NY', 'MA', 'TX'].includes(university.state)) {
      badges.push('💻 Tech hub access')
    }
  }

  return badges.slice(0, 4)
}

export default MajorFitScore
