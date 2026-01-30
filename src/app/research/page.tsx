'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft, 
  GraduationCap, 
  Sparkles, 
  FileText, 
  CheckSquare, 
  Calendar,
  Target,
  Lightbulb,
  BookOpen,
  Users,
  Briefcase,
  Award,
  AlertCircle,
  Loader2,
  Plus,
  X,
  ChevronDown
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import { PROGRAM_TAGS } from '@/lib/validators'
import type { University } from '@prisma/client'

interface DossierData {
  university: University
  matchCategory: 'reach' | 'match' | 'safety'
  whatTheyValue: {
    quality: string
    importance: 'high' | 'medium' | 'low'
    source: string
  }[]
  majorHighlights: {
    courses: string[]
    labs: string[]
    clubs: string[]
    internships: string[]
    outcomes: string[]
  }
  essayAngles: {
    angle: string
    whyItWorks: string
  }[]
  standoutChecklist: {
    action: string
    category: string
    priority: 'must' | 'should' | 'nice'
  }[]
  requirements: {
    deadline?: string
    deadlineType?: string
    tests: string[]
    essays: string[]
    portfolio?: boolean
    interview?: boolean
    applicationFee?: number
  }
}

interface ApplicationPlanWeek {
  weekNumber: number
  theme: string
  tasks: {
    id: string
    title: string
    description: string
    category: 'essay' | 'research' | 'test' | 'document' | 'networking'
  }[]
}

export default function ResearchPage() {
  const { savedUniversities, profile, intendedMajor, setIntendedMajor } = useAppStore()
  
  const [selectedUniversities, setSelectedUniversities] = useState<string[]>([])
  const [major, setMajor] = useState(intendedMajor || '')
  const [dossiers, setDossiers] = useState<DossierData[]>([])
  const [applicationPlan, setApplicationPlan] = useState<ApplicationPlanWeek[] | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isPlanLoading, setIsPlanLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [availableUniversities, setAvailableUniversities] = useState<University[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)

  // Fetch saved universities details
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

  const handleGenerateDossiers = async () => {
    if (selectedUniversities.length === 0 || !major) {
      setError('Please select at least one university and enter your intended major.')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/ai/dossier', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': useAppStore.getState().sessionId,
        },
        body: JSON.stringify({
          universityIds: selectedUniversities,
          major,
          userProfile: profile,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate dossiers')
      }

      const data = await response.json()
      setDossiers(data.dossiers)
      setIntendedMajor(major)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGeneratePlan = async () => {
    if (selectedUniversities.length === 0 || !major) return

    setIsPlanLoading(true)

    try {
      const response = await fetch('/api/ai/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': useAppStore.getState().sessionId,
        },
        body: JSON.stringify({
          universityIds: selectedUniversities,
          major,
          weeksCount: 8,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate plan')
      }

      const data = await response.json()
      setApplicationPlan(data.weeks)
    } catch (err) {
      console.error('Plan generation error:', err)
    } finally {
      setIsPlanLoading(false)
    }
  }

  const toggleUniversity = (id: string) => {
    setSelectedUniversities(prev => {
      if (prev.includes(id)) {
        return prev.filter(u => u !== id)
      }
      if (prev.length >= 3) {
        return prev
      }
      return [...prev, id]
    })
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'must': return 'bg-red-100 text-red-800 border-red-200'
      case 'should': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'nice': return 'bg-green-100 text-green-800 border-green-200'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case 'high': return 'text-red-600'
      case 'medium': return 'text-yellow-600'
      case 'low': return 'text-green-600'
      default: return 'text-gray-600'
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-violet-50/50 to-background">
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
            <div className="p-2 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white">
              <Sparkles className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold">Application Research Mode</h1>
          </div>
          <p className="text-muted-foreground max-w-2xl">
            Get personalized &quot;мини-досье&quot; for each university — what they value, 
            major-specific insights, essay angles, and a concrete action plan.
          </p>
        </div>

        {/* Selection Panel */}
        <Card className="mb-8 border-2 border-dashed">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="w-5 h-5 text-violet-600" />
              Select Universities & Major
            </CardTitle>
            <CardDescription>
              Choose 1-3 universities and your intended major to get started
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Major Selection */}
            <div className="space-y-2">
              <Label>Intended Major</Label>
              <Select value={major} onValueChange={setMajor}>
                <SelectTrigger className="w-full md:w-80">
                  <SelectValue placeholder="Select your major" />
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

            {/* University Selection */}
            <div className="space-y-2">
              <Label>Universities ({selectedUniversities.length}/3)</Label>
              
              <div className="flex flex-wrap gap-2 mb-3">
                {selectedUniversities.map(id => {
                  const uni = availableUniversities.find(u => u.id === id)
                  if (!uni) return null
                  return (
                    <Badge 
                      key={id} 
                      variant="secondary"
                      className="py-1.5 px-3 gap-2"
                    >
                      {uni.name}
                      <button onClick={() => toggleUniversity(id)}>
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  )
                })}
                {selectedUniversities.length < 3 && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setShowSearch(!showSearch)}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add University
                  </Button>
                )}
              </div>

              {showSearch && (
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <Input
                    placeholder="Search your saved universities..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <div className="max-h-48 overflow-y-auto space-y-1">
                    {availableUniversities
                      .filter(u => 
                        u.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
                        !selectedUniversities.includes(u.id)
                      )
                      .map(uni => (
                        <button
                          key={uni.id}
                          onClick={() => {
                            toggleUniversity(uni.id)
                            setShowSearch(false)
                            setSearchQuery('')
                          }}
                          className="w-full text-left p-2 rounded hover:bg-muted"
                        >
                          <span className="font-medium">{uni.name}</span>
                          <span className="text-muted-foreground text-sm ml-2">
                            {uni.city}, {uni.state}
                          </span>
                        </button>
                      ))}
                    {availableUniversities.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        Save some universities first to use this feature
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 text-destructive text-sm">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <Button 
              onClick={handleGenerateDossiers}
              disabled={isLoading || selectedUniversities.length === 0 || !major}
              className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating Dossiers...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate Research Dossiers
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Dossiers Results */}
        {dossiers.length > 0 && (
          <div className="space-y-8">
            <Tabs defaultValue={dossiers[0]?.university.id} className="space-y-6">
              <TabsList className="flex-wrap h-auto gap-2 bg-transparent p-0">
                {dossiers.map(dossier => (
                  <TabsTrigger
                    key={dossier.university.id}
                    value={dossier.university.id}
                    className="data-[state=active]:bg-violet-100 data-[state=active]:text-violet-900"
                  >
                    <Badge 
                      variant={dossier.matchCategory}
                      className="mr-2 capitalize"
                    >
                      {dossier.matchCategory}
                    </Badge>
                    {dossier.university.name}
                  </TabsTrigger>
                ))}
              </TabsList>

              {dossiers.map(dossier => (
                <TabsContent key={dossier.university.id} value={dossier.university.id}>
                  <DossierView dossier={dossier} major={major} />
                </TabsContent>
              ))}
            </Tabs>

            {/* Application Plan Generator */}
            <Card className="border-violet-200 bg-violet-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-violet-600" />
                  Build My Application Plan
                </CardTitle>
                <CardDescription>
                  Generate a personalized 4-8 week action plan with specific tasks
                </CardDescription>
              </CardHeader>
              <CardContent>
                {applicationPlan ? (
                  <ApplicationPlanView plan={applicationPlan} />
                ) : (
                  <Button
                    onClick={handleGeneratePlan}
                    disabled={isPlanLoading}
                    variant="outline"
                    className="border-violet-300 hover:bg-violet-100"
                  >
                    {isPlanLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating Plan...
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4 mr-2" />
                        Generate 8-Week Plan
                      </>
                    )}
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}

// Dossier View Component
function DossierView({ dossier, major }: { dossier: DossierData; major: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* What They Value */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Award className="w-5 h-5 text-amber-500" />
            What {dossier.university.name} Values
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {dossier.whatTheyValue.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className={cn(
                  'text-lg',
                  item.importance === 'high' ? '🔥' : 
                  item.importance === 'medium' ? '⭐' : '✨'
                )}>
                  {item.importance === 'high' ? '🔥' : 
                   item.importance === 'medium' ? '⭐' : '✨'}
                </span>
                <div>
                  <p className="font-medium">{item.quality}</p>
                  <p className="text-xs text-muted-foreground">{item.source}</p>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Major-Specific Highlights */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookOpen className="w-5 h-5 text-blue-500" />
            {major} at {dossier.university.name.split(' ')[0]}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {dossier.majorHighlights.courses.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">📚 Notable Courses</p>
              <div className="flex flex-wrap gap-1.5">
                {dossier.majorHighlights.courses.map((course, i) => (
                  <Badge key={i} variant="outline" className="text-xs">{course}</Badge>
                ))}
              </div>
            </div>
          )}
          {dossier.majorHighlights.clubs.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">👥 Related Clubs</p>
              <div className="flex flex-wrap gap-1.5">
                {dossier.majorHighlights.clubs.map((club, i) => (
                  <Badge key={i} variant="secondary" className="text-xs">{club}</Badge>
                ))}
              </div>
            </div>
          )}
          {dossier.majorHighlights.internships.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">💼 Internship Partners</p>
              <div className="flex flex-wrap gap-1.5">
                {dossier.majorHighlights.internships.map((intern, i) => (
                  <Badge key={i} variant="outline" className="text-xs bg-green-50">{intern}</Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Essay Angles */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Lightbulb className="w-5 h-5 text-yellow-500" />
            Essay Angle Ideas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {dossier.essayAngles.map((angle, i) => (
              <div 
                key={i} 
                className="p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-100"
              >
                <p className="font-medium mb-2">{angle.angle}</p>
                <p className="text-sm text-muted-foreground">{angle.whyItWorks}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Stand Out Checklist */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CheckSquare className="w-5 h-5 text-green-500" />
            How to Stand Out — Action Checklist
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {dossier.standoutChecklist.map((item, i) => (
              <div 
                key={i} 
                className="flex items-start gap-3 p-3 rounded-lg border bg-card"
              >
                <Badge 
                  variant="outline"
                  className={cn('capitalize text-xs shrink-0', getPriorityBadge(item.priority))}
                >
                  {item.priority}
                </Badge>
                <div>
                  <p className="font-medium text-sm">{item.action}</p>
                  <p className="text-xs text-muted-foreground capitalize">{item.category}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Requirements */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5 text-purple-500" />
            Requirements & Deadlines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">📅 Deadline</p>
              <p className="font-semibold">{dossier.requirements.deadline || 'Check website'}</p>
              {dossier.requirements.deadlineType && (
                <Badge variant="outline" className="mt-1">
                  {dossier.requirements.deadlineType}
                </Badge>
              )}
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">📝 Tests Required</p>
              <p className="font-semibold">
                {dossier.requirements.tests.length > 0 
                  ? dossier.requirements.tests.join(', ')
                  : 'Test-optional'}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground mb-1">💵 Application Fee</p>
              <p className="font-semibold">
                {dossier.requirements.applicationFee 
                  ? `$${dossier.requirements.applicationFee}`
                  : 'Free / Waiver available'}
              </p>
            </div>
          </div>
          
          {(dossier.requirements.portfolio || dossier.requirements.interview) && (
            <div className="flex gap-2 mt-4">
              {dossier.requirements.portfolio && (
                <Badge variant="secondary">Portfolio Required</Badge>
              )}
              {dossier.requirements.interview && (
                <Badge variant="secondary">Interview Recommended</Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function getPriorityBadge(priority: string) {
  switch (priority) {
    case 'must': return 'bg-red-50 text-red-700 border-red-200'
    case 'should': return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'nice': return 'bg-green-50 text-green-700 border-green-200'
    default: return ''
  }
}

// Application Plan View Component
function ApplicationPlanView({ plan }: { plan: ApplicationPlanWeek[] }) {
  return (
    <Accordion type="single" collapsible className="space-y-2">
      {plan.map((week) => (
        <AccordionItem key={week.weekNumber} value={`week-${week.weekNumber}`} className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center font-bold text-sm">
                {week.weekNumber}
              </span>
              <div className="text-left">
                <p className="font-medium">Week {week.weekNumber}</p>
                <p className="text-sm text-muted-foreground">{week.theme}</p>
              </div>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <ul className="space-y-2 py-2">
              {week.tasks.map((task) => (
                <li key={task.id} className="flex items-start gap-3 p-2 rounded hover:bg-muted/50">
                  <Badge variant="outline" className="text-xs capitalize shrink-0">
                    {task.category}
                  </Badge>
                  <div>
                    <p className="font-medium text-sm">{task.title}</p>
                    <p className="text-xs text-muted-foreground">{task.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
