'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft, 
  Sparkles, 
  Plus,
  X,
  Lightbulb,
  FileText,
  AlertTriangle,
  Activity,
  Loader2,
  RefreshCw,
  ChevronRight,
  Trash2
} from 'lucide-react'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import { PROGRAM_TAGS } from '@/lib/validators'
import type { University } from '@prisma/client'

interface PersonalStatementIdea {
  narrative: string
  angle: string
  hook: string
}

interface SupplementalIdea {
  universityName: string
  essays: {
    prompt: string
    idea: string
    keyPoints: string[]
  }[]
}

interface ActivityRewrite {
  original: string
  improved: string
  tips: string[]
}

interface EssayBuilderOutput {
  personalStatementIdeas: PersonalStatementIdea[]
  supplementalIdeas: SupplementalIdea[]
  activitiesRewrite: ActivityRewrite[]
  redFlags: string[]
}

export default function EssayBuilderPage() {
  const { 
    personalFacts, 
    setPersonalFacts, 
    addPersonalFact, 
    removePersonalFact,
    intendedMajor,
    setIntendedMajor,
    activities,
    setActivities,
    savedUniversities,
    sessionId
  } = useAppStore()

  const [newFact, setNewFact] = useState('')
  const [newActivity, setNewActivity] = useState('')
  const [major, setMajor] = useState(intendedMajor || '')
  const [selectedUniversities, setSelectedUniversities] = useState<string[]>([])
  const [availableUniversities, setAvailableUniversities] = useState<University[]>([])
  const [results, setResults] = useState<EssayBuilderOutput | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch saved universities
  useEffect(() => {
    async function fetchUniversities() {
      if (savedUniversities.length === 0) return
      
      try {
        const response = await fetch('/api/universities/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ universityIds: savedUniversities }),
        })
        
        if (response.ok) {
          const data = await response.json()
          setAvailableUniversities(data.universities)
        }
      } catch (err) {
        console.error('Failed to fetch universities:', err)
      }
    }
    
    fetchUniversities()
  }, [savedUniversities])

  const handleAddFact = () => {
    if (newFact.trim() && personalFacts.length < 10) {
      addPersonalFact(newFact.trim())
      setNewFact('')
    }
  }

  const handleAddActivity = () => {
    if (newActivity.trim()) {
      setActivities([...activities, newActivity.trim()])
      setNewActivity('')
    }
  }

  const handleRemoveActivity = (index: number) => {
    setActivities(activities.filter((_, i) => i !== index))
  }

  const toggleUniversity = (id: string) => {
    setSelectedUniversities(prev => {
      if (prev.includes(id)) {
        return prev.filter(u => u !== id)
      }
      if (prev.length >= 5) return prev
      return [...prev, id]
    })
  }

  const handleGenerate = async () => {
    if (personalFacts.length === 0) {
      setError('Please add at least one fact about yourself')
      return
    }
    if (!major) {
      setError('Please select your intended major')
      return
    }
    if (selectedUniversities.length === 0) {
      setError('Please select at least one university')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/ai/essay', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId,
        },
        body: JSON.stringify({
          facts: personalFacts,
          major,
          universityIds: selectedUniversities,
          activities: activities.length > 0 ? activities : undefined,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Failed to generate essay ideas (${response.status})`)
      }

      const data = await response.json()
      setResults(data)
      setIntendedMajor(major)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-amber-50/50 to-background">
      <Header />

      <main className="flex-1 container py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Search
            </Button>
          </Link>
          
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white">
              <FileText className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold">Essay & Activities Builder</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Share facts about yourself and get personalized essay ideas, activity descriptions, 
            and writing tips. We only use what you tell us — no made-up content.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Input Panel */}
          <div className="lg:col-span-1 space-y-6">
            {/* Facts About You */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  Facts About You
                </CardTitle>
                <CardDescription>
                  Share 5 key things that define you (max 10)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., 'Started a robotics club at my school'"
                    value={newFact}
                    onChange={(e) => setNewFact(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddFact()}
                    maxLength={200}
                  />
                  <Button 
                    size="icon" 
                    onClick={handleAddFact}
                    disabled={!newFact.trim() || personalFacts.length >= 10}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {personalFacts.map((fact, i) => (
                    <div 
                      key={i} 
                      className="flex items-start gap-2 p-2 bg-muted/50 rounded-lg group"
                    >
                      <span className="text-sm flex-1">{fact}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => removePersonalFact(i)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                  {personalFacts.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Add facts about your interests, experiences, achievements, challenges, or goals
                    </p>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  {personalFacts.length}/10 facts added
                </p>
              </CardContent>
            </Card>

            {/* Activities */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-green-500" />
                  Your Activities
                </CardTitle>
                <CardDescription>
                  Add activities to get polished descriptions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., 'Debate team captain, won 3 tournaments'"
                    value={newActivity}
                    onChange={(e) => setNewActivity(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddActivity()}
                  />
                  <Button 
                    size="icon" 
                    onClick={handleAddActivity}
                    disabled={!newActivity.trim()}
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {activities.map((activity, i) => (
                    <div 
                      key={i} 
                      className="flex items-start gap-2 p-2 bg-green-50 rounded-lg group"
                    >
                      <span className="text-sm flex-1">{activity}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleRemoveActivity(i)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Major & Schools */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Major & Schools</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Intended Major</Label>
                  <Select value={major} onValueChange={setMajor}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select major" />
                    </SelectTrigger>
                    <SelectContent>
                      {PROGRAM_TAGS.map(program => (
                        <SelectItem key={program} value={program}>
                          {program}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Target Schools ({selectedUniversities.length}/5)</Label>
                  <div className="flex flex-wrap gap-2">
                    {availableUniversities.map(uni => (
                      <Badge
                        key={uni.id}
                        variant={selectedUniversities.includes(uni.id) ? 'default' : 'outline'}
                        className="cursor-pointer"
                        onClick={() => toggleUniversity(uni.id)}
                      >
                        {uni.name.length > 25 ? uni.name.slice(0, 25) + '...' : uni.name}
                        {selectedUniversities.includes(uni.id) && (
                          <X className="w-3 h-3 ml-1" />
                        )}
                      </Badge>
                    ))}
                    {availableUniversities.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Save some universities first
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Generate Button */}
            {error && (
              <div className="flex items-center gap-2 text-destructive text-sm p-3 bg-destructive/10 rounded-lg">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <Button 
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
              size="lg"
              onClick={handleGenerate}
              disabled={isLoading || personalFacts.length === 0}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Ideas...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Essay Ideas
                </>
              )}
            </Button>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2">
            {results ? (
              <ResultsView results={results} onRegenerate={handleGenerate} />
            ) : (
              <div className="h-full flex items-center justify-center border-2 border-dashed rounded-xl p-12">
                <div className="text-center">
                  <Lightbulb className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
                  <h3 className="text-lg font-medium mb-2">Your Essay Ideas Will Appear Here</h3>
                  <p className="text-muted-foreground max-w-md">
                    Add your facts, select your major and target schools, then click Generate to get personalized essay angles and activity descriptions.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function ResultsView({ 
  results, 
  onRegenerate 
}: { 
  results: EssayBuilderOutput
  onRegenerate: () => void 
}) {
  return (
    <Tabs defaultValue="personal" className="space-y-6">
      <div className="flex items-center justify-between">
        <TabsList>
          <TabsTrigger value="personal">
            <FileText className="w-4 h-4 mr-2" />
            Personal Statement
          </TabsTrigger>
          <TabsTrigger value="supplements">
            <Lightbulb className="w-4 h-4 mr-2" />
            Supplements
          </TabsTrigger>
          <TabsTrigger value="activities">
            <Activity className="w-4 h-4 mr-2" />
            Activities
          </TabsTrigger>
        </TabsList>

        <Button variant="outline" size="sm" onClick={onRegenerate}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Regenerate
        </Button>
      </div>

      <TabsContent value="personal" className="space-y-4">
        <h3 className="text-lg font-semibold">Personal Statement Ideas</h3>
        <div className="grid gap-4">
          {results.personalStatementIdeas.map((idea, i) => (
            <Card key={i} className="overflow-hidden">
              <div className={cn(
                'h-1',
                i === 0 ? 'bg-amber-500' : i === 1 ? 'bg-orange-500' : 'bg-red-500'
              )} />
              <CardContent className="pt-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center text-lg font-bold text-amber-700 shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <Badge variant="secondary" className="mb-2">{idea.angle}</Badge>
                      <p className="text-muted-foreground">{idea.narrative}</p>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
                      <p className="text-sm font-medium text-amber-800">💡 Hook idea:</p>
                      <p className="text-sm text-amber-700 italic">"{idea.hook}"</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Red Flags */}
        {results.redFlags.length > 0 && (
          <Card className="border-red-200 bg-red-50/50">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5" />
                Things to Watch Out For
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {results.redFlags.map((flag, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-red-700">
                    <span>⚠️</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="supplements" className="space-y-6">
        {results.supplementalIdeas.map((school, i) => (
          <Card key={i}>
            <CardHeader>
              <CardTitle className="text-lg">{school.universityName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {school.essays.map((essay, j) => (
                <div key={j} className="p-4 bg-muted/50 rounded-lg">
                  <p className="font-medium text-sm text-muted-foreground mb-2">
                    📝 {essay.prompt}
                  </p>
                  <p className="mb-3">{essay.idea}</p>
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">Key points to include:</p>
                    <ul className="text-sm space-y-1">
                      {essay.keyPoints.map((point, k) => (
                        <li key={k} className="flex items-center gap-2">
                          <ChevronRight className="w-3 h-3 text-primary" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </TabsContent>

      <TabsContent value="activities" className="space-y-4">
        <h3 className="text-lg font-semibold">Activity Descriptions</h3>
        {results.activitiesRewrite.length > 0 ? (
          <div className="space-y-4">
            {results.activitiesRewrite.map((item, i) => (
              <Card key={i}>
                <CardContent className="pt-6 space-y-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Original:</p>
                    <p className="text-sm line-through text-muted-foreground">{item.original}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-green-600 mb-1">✨ Improved:</p>
                    <p className="text-sm bg-green-50 p-3 rounded-lg border border-green-100">
                      {item.improved}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Tips:</p>
                    <ul className="text-sm space-y-1">
                      {item.tips.map((tip, j) => (
                        <li key={j} className="flex items-center gap-2 text-muted-foreground">
                          <span>💡</span> {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 border-2 border-dashed rounded-xl">
            <Activity className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground">
              Add activities in the input panel to get polished descriptions
            </p>
          </div>
        )}
      </TabsContent>
    </Tabs>
  )
}
