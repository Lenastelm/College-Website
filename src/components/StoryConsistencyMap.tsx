'use client'

import { useMemo } from 'react'
import { useCoreStory, useEvidenceItems, useEssays, useResume } from '@/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import type { ConsistencyIssue } from '@/types'

export function StoryConsistencyMap() {
  const coreStory = useCoreStory()
  const evidenceItems = useEvidenceItems()
  const essays = useEssays()
  const resume = useResume()
  
  // Calculate pillar coverage across all artifacts
  const pillarCoverage = useMemo(() => {
    if (!coreStory) return []
    
    return coreStory.pillars.map(pillar => {
      const evidenceCount = evidenceItems.filter(e => 
        e.pillarTags.includes(pillar.id)
      ).length
      
      const essayCount = essays.filter(e => 
        e.pillarsUsed.includes(pillar.id)
      ).length
      
      const resumeCount = resume?.sections?.reduce((acc, section) => {
        return acc + section.items.filter(item => 
          item.pillarTags.includes(pillar.id)
        ).length
      }, 0) || 0
      
      const total = evidenceCount + essayCount + resumeCount
      const coverage = Math.min(100, (total / 3) * 100) // At least 3 uses = 100%
      
      return {
        pillar,
        evidenceCount,
        essayCount,
        resumeCount,
        total,
        coverage,
        status: total === 0 ? 'missing' : total < 2 ? 'weak' : 'good'
      }
    })
  }, [coreStory, evidenceItems, essays, resume])
  
  // Get consistency issues
  const issues = useMemo((): ConsistencyIssue[] => {
    const issues: ConsistencyIssue[] = []
    
    if (!coreStory) return issues
    
    // Check pillars without evidence
    pillarCoverage.forEach(pc => {
      if (pc.evidenceCount === 0) {
        issues.push({
          type: 'missing_evidence',
          message: `"${pc.pillar.name}" pillar has no supporting evidence`,
          severity: 'error',
          pillar: pc.pillar.id,
          suggestion: 'Add activities that demonstrate this pillar'
        })
      } else if (pc.total < 2) {
        issues.push({
          type: 'pillar_imbalance',
          message: `"${pc.pillar.name}" is underrepresented (only ${pc.total} uses)`,
          severity: 'warning',
          pillar: pc.pillar.id,
          suggestion: 'Reference this pillar in more essays or resume bullets'
        })
      }
    })
    
    // Check evidence without metrics
    evidenceItems.forEach(e => {
      const hasMetrics = e.metrics && Object.keys(e.metrics).length > 0
      if (!hasMetrics && e.type !== 'honor') {
        issues.push({
          type: 'no_metric',
          message: `"${e.title}" lacks quantifiable metrics`,
          severity: 'warning',
          evidenceId: e.id,
          suggestion: e.metricPlaceholders?.[0] || 'Add specific numbers (people, dollars, hours)'
        })
      }
    })
    
    // Check for unused evidence
    evidenceItems.forEach(e => {
      const usedInResume = resume?.sections?.some(s => 
        s.items.some(i => i.evidenceId === e.id)
      )
      const usedInEssays = essays.some(essay => 
        essay.evidenceUsed.includes(e.id)
      )
      
      if (!usedInResume && !usedInEssays) {
        issues.push({
          type: 'unused_pillar',
          message: `"${e.title}" isn't used in resume or essays`,
          severity: 'info',
          evidenceId: e.id,
          suggestion: 'Consider adding this to your resume or an essay'
        })
      }
    })
    
    // Check for pillar balance in personal statement
    const personalStatement = essays.find(e => e.type === 'personal_statement')
    if (personalStatement && personalStatement.pillarsUsed.length < 2) {
      issues.push({
        type: 'pillar_imbalance',
        message: 'Personal Statement only touches 1 pillar - add more breadth',
        severity: 'warning',
        suggestion: 'Weave in examples from your other pillars'
      })
    }
    
    return issues
  }, [coreStory, pillarCoverage, evidenceItems, essays, resume])
  
  // Calculate overall consistency score
  const overallScore = useMemo(() => {
    if (!coreStory || pillarCoverage.length === 0) return 0
    
    // Base score from pillar coverage
    const coverageScore = pillarCoverage.reduce((acc, pc) => acc + pc.coverage, 0) / pillarCoverage.length
    
    // Penalty for issues
    const errorPenalty = issues.filter(i => i.severity === 'error').length * 15
    const warningPenalty = issues.filter(i => i.severity === 'warning').length * 5
    
    return Math.max(0, Math.round(coverageScore - errorPenalty - warningPenalty))
  }, [coreStory, pillarCoverage, issues])
  
  if (!coreStory) {
    return null
  }
  
  return (
    <Card className="bg-white border-gray-200 shadow-sm">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center gap-2">
              🗺️ Story Consistency Map
            </CardTitle>
            <CardDescription>
              How well your pillars flow through your application
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold" style={{
              color: overallScore >= 80 ? '#10b981' : overallScore >= 50 ? '#f59e0b' : '#ef4444'
            }}>
              {overallScore}%
            </div>
            <div className="text-xs text-gray-500">Consistency Score</div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Pillar Coverage Table */}
        <div className="space-y-3">
          <div className="grid grid-cols-5 gap-2 text-xs text-gray-500 font-medium px-2">
            <div className="col-span-2">Pillar</div>
            <div className="text-center">Evidence</div>
            <div className="text-center">Essays</div>
            <div className="text-center">Resume</div>
          </div>
          
          {pillarCoverage.map(pc => (
            <div 
              key={pc.pillar.id}
              className="grid grid-cols-5 gap-2 items-center p-2 rounded-lg bg-gray-50"
            >
              <div className="col-span-2 flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: pc.pillar.color }}
                />
                <span className="font-medium text-sm">{pc.pillar.name}</span>
                {pc.status === 'missing' && (
                  <Badge variant="destructive" className="text-xs">Missing</Badge>
                )}
                {pc.status === 'weak' && (
                  <Badge variant="outline" className="text-xs text-amber-400 border-amber-500">Weak</Badge>
                )}
              </div>
              <div className="text-center">
                <Badge 
                  variant={pc.evidenceCount > 0 ? 'default' : 'outline'}
                  className={`text-xs ${pc.evidenceCount === 0 ? 'text-gray-500' : ''}`}
                >
                  {pc.evidenceCount}
                </Badge>
              </div>
              <div className="text-center">
                <Badge 
                  variant={pc.essayCount > 0 ? 'default' : 'outline'}
                  className={`text-xs ${pc.essayCount === 0 ? 'text-gray-500' : ''}`}
                >
                  {pc.essayCount}
                </Badge>
              </div>
              <div className="text-center">
                <Badge 
                  variant={pc.resumeCount > 0 ? 'default' : 'outline'}
                  className={`text-xs ${pc.resumeCount === 0 ? 'text-gray-500' : ''}`}
                >
                  {pc.resumeCount}
                </Badge>
              </div>
            </div>
          ))}
        </div>
        
        {/* Issues */}
        {issues.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm flex items-center gap-2">
              ⚠️ Issues to Fix ({issues.length})
            </h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {issues.map((issue, idx) => (
                <div 
                  key={idx}
                  className={`p-3 rounded-lg border text-sm ${
                    issue.severity === 'error' 
                      ? 'border-red-500/50 bg-red-900/10' 
                      : issue.severity === 'warning'
                      ? 'border-amber-500/50 bg-amber-900/10'
                      : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span>
                      {issue.severity === 'error' ? '❌' : issue.severity === 'warning' ? '⚠️' : 'ℹ️'}
                    </span>
                    <div className="flex-1">
                      <p className={
                        issue.severity === 'error' ? 'text-red-400' : 
                        issue.severity === 'warning' ? 'text-amber-600' : 'text-gray-500'
                      }>
                        {issue.message}
                      </p>
                      {issue.suggestion && (
                        <p className="text-xs text-gray-500 mt-1">
                          💡 {issue.suggestion}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Success state */}
        {issues.length === 0 && (
          <div className="p-4 rounded-lg bg-emerald-900/20 border border-emerald-500/30 text-center">
            <span className="text-2xl">✨</span>
            <p className="text-emerald-600 font-medium mt-1">All pillars are well-represented!</p>
            <p className="text-xs text-gray-500 mt-1">Your application tells a consistent story</p>
          </div>
        )}
        
        {/* Evidence Usage Detail */}
        <div className="pt-4 border-t border-gray-200">
          <h4 className="font-medium text-sm mb-3">Evidence Usage</h4>
          <div className="space-y-1">
            {evidenceItems.slice(0, 6).map(e => {
              const usedCount = (e.usedIn?.resume ? 1 : 0) + 
                               (e.usedIn?.personalStatement ? 1 : 0) + 
                               (e.usedIn?.whyMajor ? 1 : 0) +
                               (e.usedIn?.whySchool?.length || 0)
              
              return (
                <div key={e.id} className="flex items-center gap-2 text-xs">
                  <span className="truncate flex-1 text-gray-500">{e.title}</span>
                  <div className="flex gap-1">
                    {e.pillarTags.map(tag => {
                      const pillar = coreStory.pillars.find(p => p.id === tag)
                      return (
                        <div 
                          key={tag}
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: pillar?.color || '#666' }}
                        />
                      )
                    })}
                  </div>
                  <Badge variant={usedCount > 0 ? 'secondary' : 'outline'} className="text-xs">
                    {usedCount} uses
                  </Badge>
                </div>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
