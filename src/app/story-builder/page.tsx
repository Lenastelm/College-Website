'use client'

import { useState, useEffect } from 'react'
import { useAppStore, useCoreStory, useHasCoreStory, useEvidenceItems, useEssays, useResume } from '@/store'
import { Header } from '@/components/Header'
import { CoreStoryWizard } from '@/components/CoreStoryWizard'
import { EvidenceManager } from '@/components/EvidenceManager'
import { StoryConsistencyMap } from '@/components/StoryConsistencyMap'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function StoryBuilderPage() {
  const coreStory = useCoreStory()
  const hasCoreStory = useHasCoreStory()
  const evidenceItems = useEvidenceItems()
  const essays = useEssays()
  const resume = useResume()
  const { showCoreStoryWizard, setShowCoreStoryWizard, setCoreStory, themeLockEnabled, setThemeLockEnabled } = useAppStore()
  
  const [activeTab, setActiveTab] = useState('story')
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
    // Auto-show wizard if no core story
    if (!hasCoreStory) {
      setShowCoreStoryWizard(true)
    }
  }, [hasCoreStory, setShowCoreStoryWizard])
  
  // Calculate overall progress
  const getProgress = () => {
    let completed = 0
    let total = 5
    
    if (hasCoreStory) completed++
    if (evidenceItems.length >= 5) completed++
    if (essays.some(e => e.type === 'personal_statement' && e.status === 'final')) completed++
    if (essays.some(e => e.type === 'why_major' && e.status === 'final')) completed++
    if (resume) completed++
    
    return (completed / total) * 100
  }
  
  // Get pillar coverage
  const getPillarCoverage = () => {
    if (!coreStory) return []
    
    return coreStory.pillars.map(pillar => {
      const evidenceCount = evidenceItems.filter(e => e.pillarTags.includes(pillar.id)).length
      const essayCount = essays.filter(e => e.pillarsUsed.includes(pillar.id)).length
      return {
        ...pillar,
        evidenceCount,
        essayCount,
        coverage: evidenceCount > 0 ? 'good' : 'missing'
      }
    })
  }
  
  // Get consistency issues
  const getConsistencyIssues = () => {
    const issues: { type: string; message: string; severity: 'error' | 'warning' }[] = []
    
    if (!coreStory) return issues
    
    // Check for pillars without evidence
    coreStory.pillars.forEach(pillar => {
      const hasEvidence = evidenceItems.some(e => e.pillarTags.includes(pillar.id))
      if (!hasEvidence) {
        issues.push({
          type: 'missing_evidence',
          message: `"${pillar.name}" pillar has no supporting evidence`,
          severity: 'error'
        })
      }
    })
    
    // Check for evidence without metrics
    evidenceItems.forEach(e => {
      const hasMetrics = e.metrics && Object.keys(e.metrics).length > 0
      if (!hasMetrics && e.metricPlaceholders?.length) {
        issues.push({
          type: 'no_metric',
          message: `"${e.title}" needs metrics: ${e.metricPlaceholders[0]}`,
          severity: 'warning'
        })
      }
    })
    
    return issues
  }
  
  if (!mounted) {
    return null
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-slate-50 to-white">
      <Header />
      
      {showCoreStoryWizard && <CoreStoryWizard />}
      
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <span className="text-4xl">🎯</span>
              Story Builder
            </h1>
            <p className="text-gray-500 mt-1">
              Build your Core Story and align everything to your theme
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Theme Lock Toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={themeLockEnabled}
                onChange={(e) => setThemeLockEnabled(e.target.checked)}
                className="rounded border-gray-300"
              />
              <span className="text-sm">🔒 Theme Lock</span>
            </label>
            
            {hasCoreStory && (
              <Button 
                variant="outline"
                onClick={() => setShowCoreStoryWizard(true)}
              >
                ✏️ Edit Core Story
              </Button>
            )}
          </div>
        </div>
        
        {/* Progress Overview */}
        <Card className="mb-8 bg-gradient-to-r from-violet-50 to-purple-50 border-violet-200">
          <CardContent className="py-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold">Application Progress</h3>
                <p className="text-sm text-gray-500">
                  {Math.round(getProgress())}% complete
                </p>
              </div>
              <div className="flex gap-2">
                <Badge variant={hasCoreStory ? 'default' : 'outline'}>Core Story</Badge>
                <Badge variant={evidenceItems.length >= 5 ? 'default' : 'outline'}>Activities</Badge>
                <Badge variant={essays.some(e => e.status === 'final') ? 'default' : 'outline'}>Essays</Badge>
                <Badge variant={resume ? 'default' : 'outline'}>Resume</Badge>
              </div>
            </div>
            <Progress value={getProgress()} className="h-3" />
          </CardContent>
        </Card>
        
        {/* Core Story Card (if exists) */}
        {coreStory && (
          <Card className="mb-8 relative overflow-hidden bg-gradient-to-br from-white via-violet-50 to-white border-violet-200 shadow-sm">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/5 to-purple-500/5" />
            
            <CardContent className="relative py-6">
              <div className="grid grid-cols-12 gap-8">
                {/* Theme & North Star */}
                <div className="col-span-5">
                  <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">Your Core Theme</p>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-4">
                    {coreStory.theme}
                  </h2>
                  
                  <p className="text-xs uppercase tracking-wider text-gray-500 mb-1">North Star</p>
                  <p className="text-gray-600 text-sm italic">
                    &quot;{coreStory.northStar}&quot;
                  </p>
                </div>
                
                {/* 3 Pillars */}
                <div className="col-span-4">
                  <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">Your 3 Pillars</p>
                  <div className="space-y-2">
                    {getPillarCoverage().map((pillar, idx) => (
                      <div 
                        key={pillar.id}
                        className="flex items-center gap-3 p-2 rounded-lg"
                        style={{ backgroundColor: `${pillar.color}15` }}
                      >
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: pillar.color }}
                        />
                        <span className="text-sm font-medium flex-1">{pillar.name}</span>
                        <Badge 
                          variant={pillar.coverage === 'good' ? 'default' : 'destructive'}
                          className="text-xs"
                        >
                          {pillar.evidenceCount} items
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Keywords */}
                <div className="col-span-3">
                  <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">Keywords</p>
                  <div className="flex flex-wrap gap-1">
                    {coreStory.keywords.map(kw => (
                      <Badge key={kw} variant="outline" className="text-xs">
                        {kw}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Story Consistency Map */}
        {hasCoreStory && evidenceItems.length > 0 && (
          <div className="mb-8">
            <StoryConsistencyMap />
          </div>
        )}
        
        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 mb-8">
            <TabsTrigger value="story" className="flex items-center gap-2">
              🎯 Core Story
            </TabsTrigger>
            <TabsTrigger value="evidence" className="flex items-center gap-2">
              📋 Activities
              {evidenceItems.length > 0 && (
                <Badge variant="secondary" className="ml-1">{evidenceItems.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="essays" className="flex items-center gap-2">
              ✍️ Essays
              {essays.length > 0 && (
                <Badge variant="secondary" className="ml-1">{essays.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="resume" className="flex items-center gap-2">
              📄 Resume
            </TabsTrigger>
          </TabsList>
          
          {/* Story Tab */}
          <TabsContent value="story">
            {!hasCoreStory ? (
              <Card className="border-dashed border-gray-300 bg-white">
                <CardContent className="py-16 text-center">
                  <span className="text-6xl mb-4 block">🎯</span>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Start Your Core Story</h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto">
                    Take 7-10 minutes to build your Core Theme, North Star, and 3 Pillars. 
                    This becomes the foundation for everything else.
                  </p>
                  <Button 
                    size="lg"
                    onClick={() => setShowCoreStoryWizard(true)}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                  >
                    🚀 Start Wizard
                  </Button>
                </CardContent>
              </Card>
            ) : coreStory && (
              <div className="grid grid-cols-2 gap-8">
                {/* Story Details */}
                <Card className="bg-white border-gray-200 shadow-sm">
                  <CardHeader>
                    <CardTitle>Your Story Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Majors</h4>
                      <div className="flex flex-wrap gap-2">
                        {coreStory.majors.map(m => (
                          <Badge key={m} variant="outline">{m}</Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Values</h4>
                      <div className="flex flex-wrap gap-2">
                        {coreStory.values.map(v => (
                          <Badge key={v} className="bg-purple-600">{v}</Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Strengths</h4>
                      <div className="flex flex-wrap gap-2">
                        {coreStory.strengths.map(s => (
                          <Badge key={s} className="bg-blue-600">{s}</Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Problems You Care About</h4>
                      <ul className="space-y-1">
                        {coreStory.problems.map((p, i) => (
                          <li key={i} className="text-sm text-gray-600 flex gap-2">
                            <span className="text-orange-400">•</span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 mb-2">Impact Goal</h4>
                      <p className="text-sm text-gray-600">{coreStory.impactGoal}</p>
                    </div>
                  </CardContent>
                </Card>
                
                {/* Life Events */}
                <Card className="bg-white border-gray-200 shadow-sm">
                  <CardHeader>
                    <CardTitle>Life Events & Experiences</CardTitle>
                    <CardDescription>
                      These form the foundation of your personal statement
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {coreStory.lifeEvents.map((event, idx) => (
                        <div 
                          key={idx}
                          className="p-3 bg-gray-50 rounded-lg border border-gray-200 border-l-4 border-l-emerald-500"
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-emerald-500 font-bold">{idx + 1}</span>
                            <p className="text-sm text-gray-600">{event}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
          
          {/* Activities Tab */}
          <TabsContent value="evidence">
            <EvidenceManager />
          </TabsContent>
          
          {/* Essays Tab */}
          <TabsContent value="essays">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Your Essays</CardTitle>
                    <CardDescription>
                      {essays.filter(e => e.status === 'final').length} of {essays.length} completed
                    </CardDescription>
                  </div>
                  <Button onClick={() => window.location.href = '/essay-editor'}>
                    Open Essay Editor →
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {essays.length === 0 ? (
                  <div className="text-center py-12">
                    <span className="text-4xl mb-4 block">✍️</span>
                    <p className="text-gray-500 mb-4">No essays yet. Start with your Personal Statement.</p>
                    <Button onClick={() => window.location.href = '/essay-editor'}>
                      Go to Essay Editor
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {essays.map(essay => (
                      <Card 
                        key={essay.id}
                        className="bg-gray-50 border-gray-200 cursor-pointer hover:border-violet-400 hover:bg-violet-50 transition-colors"
                        onClick={() => window.location.href = '/essay-editor'}
                      >
                        <CardContent className="py-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">
                              {essay.type === 'personal_statement' && '✍️ Personal Statement'}
                              {essay.type === 'why_major' && '🎓 Why Major'}
                              {essay.type === 'why_school' && `🏫 Why ${essay.universityName || 'School'}`}
                              {essay.type === 'supplement' && '📝 Supplement'}
                            </span>
                            <Badge 
                              variant={
                                essay.status === 'final' ? 'default' :
                                essay.status === 'draft' ? 'secondary' : 'outline'
                              }
                            >
                              {essay.status}
                            </Badge>
                          </div>
                          {essay.themeAlignmentScore !== undefined && (
                            <div>
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>Theme Alignment</span>
                                <span>{essay.themeAlignmentScore}%</span>
                              </div>
                              <Progress value={essay.themeAlignmentScore} className="h-1" />
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Resume Tab */}
          <TabsContent value="resume">
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Your Resume</CardTitle>
                    <CardDescription>
                      1-page resume aligned to your Core Theme
                    </CardDescription>
                  </div>
                  <Button onClick={() => window.location.href = '/resume-builder'}>
                    Open Resume Builder →
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <span className="text-4xl mb-4 block">📄</span>
                  <p className="text-gray-500 mb-4">
                    Build your resume from your Activities with AI-generated bullets.
                  </p>
                  <Button onClick={() => window.location.href = '/resume-builder'}>
                    Go to Resume Builder
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        {/* Quick Actions */}
        <div className="fixed bottom-8 right-8 flex flex-col gap-2">
          <Button
            size="lg"
            className="rounded-full shadow-lg bg-gradient-to-r from-purple-600 to-indigo-600"
            onClick={() => window.location.href = '/essay-editor'}
          >
            ✍️ Essays
          </Button>
          <Button
            size="lg"
            className="rounded-full shadow-lg bg-gradient-to-r from-emerald-600 to-teal-600"
            onClick={() => window.location.href = '/resume-builder'}
          >
            📄 Resume
          </Button>
        </div>
      </main>
    </div>
  )
}
