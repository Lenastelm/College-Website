'use client'

import { useState, useCallback } from 'react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { CoreStory, StoryPillar } from '@/types'

// ============================================
// WIZARD CONFIGURATION
// ============================================

const WIZARD_STEPS = [
  { id: 'majors', title: 'Your Path', subtitle: 'What do you want to study?' },
  { id: 'lifeEvents', title: 'Your Journey', subtitle: 'Share turning points from your life' },
  { id: 'values', title: 'Your Values', subtitle: 'What matters most to you?' },
  { id: 'problems', title: 'Problems You Care About', subtitle: 'What issues drive you?' },
  { id: 'strengths', title: 'Your Strengths', subtitle: 'What are you great at?' },
  { id: 'impactGoal', title: 'Your Impact', subtitle: 'What change do you want to create?' },
  { id: 'review', title: 'Generate Your Story', subtitle: 'Review and create your Core Theme' },
]

const VALUE_OPTIONS = [
  'Authenticity', 'Innovation', 'Leadership', 'Creativity', 'Empathy',
  'Excellence', 'Integrity', 'Curiosity', 'Resilience', 'Community',
  'Justice', 'Growth', 'Connection', 'Impact', 'Collaboration',
  'Independence', 'Adventure', 'Balance', 'Service', 'Knowledge'
]

const MAJOR_SUGGESTIONS = [
  'Computer Science', 'Business Administration', 'Marketing', 'Psychology',
  'Biology', 'Engineering', 'Economics', 'Communications', 'Political Science',
  'Data Science', 'Finance', 'Pre-Med', 'Nursing', 'Education',
  'Environmental Science', 'Architecture', 'Art & Design', 'Music', 'Film',
  'Journalism', 'Sociology', 'Anthropology', 'Philosophy', 'History'
]

const STRENGTH_OPTIONS = [
  'Writing', 'Public Speaking', 'Leadership', 'Analysis', 'Problem-solving',
  'Creativity', 'Organization', 'Communication', 'Teamwork', 'Technical Skills',
  'Research', 'Design', 'Persuasion', 'Adaptability', 'Strategic Thinking',
  'Empathy', 'Time Management', 'Networking', 'Critical Thinking', 'Innovation'
]

// Pillar color options
const PILLAR_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
]

// ============================================
// WIZARD COMPONENT
// ============================================

export function CoreStoryWizard() {
  const { 
    wizardData, 
    updateWizardData, 
    setCoreStory,
    setShowCoreStoryWizard 
  } = useAppStore()
  
  const [currentStep, setCurrentStep] = useState(wizardData.step || 0)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedStory, setGeneratedStory] = useState<CoreStory | null>(null)
  const [customInput, setCustomInput] = useState('')
  
  const progress = ((currentStep + 1) / WIZARD_STEPS.length) * 100
  
  // Handle next step
  const handleNext = useCallback(() => {
    updateWizardData({ step: currentStep + 1 })
    setCurrentStep(prev => Math.min(prev + 1, WIZARD_STEPS.length - 1))
    setCustomInput('')
  }, [currentStep, updateWizardData])
  
  // Handle previous step
  const handleBack = useCallback(() => {
    updateWizardData({ step: currentStep - 1 })
    setCurrentStep(prev => Math.max(prev - 1, 0))
    setCustomInput('')
  }, [currentStep, updateWizardData])
  
  // Add item to list
  const addToList = useCallback((field: keyof typeof wizardData, value: string) => {
    if (!value.trim()) return
    const currentList = wizardData[field] as string[]
    if (!currentList.includes(value)) {
      updateWizardData({ [field]: [...currentList, value] })
    }
    setCustomInput('')
  }, [wizardData, updateWizardData])
  
  // Remove item from list
  const removeFromList = useCallback((field: keyof typeof wizardData, value: string) => {
    const currentList = wizardData[field] as string[]
    updateWizardData({ [field]: currentList.filter(item => item !== value) })
  }, [wizardData, updateWizardData])
  
  // Generate Core Story via AI
  const generateCoreStory = useCallback(async () => {
    setIsGenerating(true)
    
    try {
      const response = await fetch('/api/ai/core-story', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          majors: wizardData.majors,
          lifeEvents: wizardData.lifeEvents,
          values: wizardData.values,
          problems: wizardData.problems,
          strengths: wizardData.strengths,
          impactGoal: wizardData.impactGoal,
        }),
      })
      
      if (!response.ok) throw new Error('Failed to generate story')
      
      const data = await response.json()
      setGeneratedStory(data.story)
    } catch (error) {
      console.error('Error generating story:', error)
      // Fallback: generate a basic story locally
      const fallbackStory = generateFallbackStory()
      setGeneratedStory(fallbackStory)
    } finally {
      setIsGenerating(false)
    }
  }, [wizardData])
  
  // Fallback story generation
  const generateFallbackStory = useCallback((): CoreStory => {
    const { majors, values, problems, strengths, impactGoal } = wizardData
    
    // Create theme from major + key value + impact
    const mainMajor = majors[0] || 'my field'
    const mainValue = values[0] || 'impact'
    const mainStrength = strengths[0]?.toLowerCase() || 'skills'
    
    const theme = `${mainValue} through ${mainMajor.toLowerCase()} + ${mainStrength}`
    
    // Create North Star
    const northStar = `I am a driven student passionate about ${mainMajor.toLowerCase()}, using ${mainStrength} to address ${problems[0] || 'challenges in my community'}. ${impactGoal || 'I want to make a meaningful difference.'}`
    
    // Create 3 pillars
    const pillars: StoryPillar[] = [
      {
        id: 'pillar-1',
        name: values[0] || 'Core Value',
        description: `My foundation in ${values[0]?.toLowerCase() || 'my values'} drives everything I do`,
        color: PILLAR_COLORS[0]
      },
      {
        id: 'pillar-2',
        name: strengths[0] || 'Key Strength',
        description: `I leverage ${strengths[0]?.toLowerCase() || 'my skills'} to create impact`,
        color: PILLAR_COLORS[1]
      },
      {
        id: 'pillar-3',
        name: 'Impact Focus',
        description: problems[0] || 'Making a difference in my community',
        color: PILLAR_COLORS[2]
      },
    ]
    
    // Generate keywords
    const keywords = [
      ...strengths.slice(0, 2).map(s => s.toLowerCase()),
      ...values.slice(0, 2).map(v => v.toLowerCase()),
      'impact', 'growth', 'lead'
    ].filter(Boolean)
    
    return {
      theme,
      northStar,
      pillars,
      keywords,
      majors: wizardData.majors,
      lifeEvents: wizardData.lifeEvents,
      values: wizardData.values,
      problems: wizardData.problems,
      strengths: wizardData.strengths,
      impactGoal: wizardData.impactGoal,
    }
  }, [wizardData])
  
  // Save and complete
  const handleComplete = useCallback(() => {
    if (generatedStory) {
      setCoreStory(generatedStory)
      setShowCoreStoryWizard(false)
    }
  }, [generatedStory, setCoreStory, setShowCoreStoryWizard])
  
  // Check if current step is valid
  const isStepValid = useCallback(() => {
    switch (WIZARD_STEPS[currentStep].id) {
      case 'majors': return wizardData.majors.length > 0
      case 'lifeEvents': return wizardData.lifeEvents.length >= 3
      case 'values': return wizardData.values.length >= 3
      case 'problems': return wizardData.problems.length >= 1
      case 'strengths': return wizardData.strengths.length >= 2
      case 'impactGoal': return wizardData.impactGoal.trim().length > 10
      case 'review': return true
      default: return true
    }
  }, [currentStep, wizardData])
  
  // Render step content
  const renderStepContent = () => {
    const step = WIZARD_STEPS[currentStep]
    
    switch (step.id) {
      case 'majors':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {wizardData.majors.map((major) => (
                <Badge
                  key={major}
                  variant="default"
                  className="px-3 py-2 text-sm cursor-pointer bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => removeFromList('majors', major)}
                >
                  {major} ✕
                </Badge>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder="Type your major or interest..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addToList('majors', customInput)}
                className="flex-1"
              />
              <Button onClick={() => addToList('majors', customInput)} disabled={!customInput.trim()}>
                Add
              </Button>
            </div>
            
            <div>
              <p className="text-sm text-gray-500 mb-3">Popular choices:</p>
              <div className="flex flex-wrap gap-2">
                {MAJOR_SUGGESTIONS.filter(m => !wizardData.majors.includes(m)).slice(0, 12).map((major) => (
                  <Badge
                    key={major}
                    variant="outline"
                    className="px-3 py-1.5 cursor-pointer hover:bg-gray-700 transition-colors"
                    onClick={() => addToList('majors', major)}
                  >
                    + {major}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )
        
      case 'lifeEvents':
        return (
          <div className="space-y-6">
            <p className="text-gray-500">Share 5-8 facts, experiences, or turning points. These become the foundation of your story.</p>
            
            <div className="space-y-3">
              {wizardData.lifeEvents.map((event, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className="text-emerald-500 font-bold">{index + 1}</span>
                  <p className="flex-1 text-sm">{event}</p>
                  <button
                    onClick={() => removeFromList('lifeEvents', event)}
                    className="text-gray-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder="e.g., 'Started a coding club in high school that grew to 50 members'"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addToList('lifeEvents', customInput)}
                className="flex-1"
              />
              <Button onClick={() => addToList('lifeEvents', customInput)} disabled={!customInput.trim()}>
                Add
              </Button>
            </div>
            
            <div className="text-xs text-gray-500">
              💡 Include: Challenges overcome, projects started, moments of realization, achievements, volunteer work
            </div>
          </div>
        )
        
      case 'values':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {wizardData.values.map((value) => (
                <Badge
                  key={value}
                  variant="default"
                  className="px-3 py-2 text-sm cursor-pointer bg-purple-600 hover:bg-purple-700"
                  onClick={() => removeFromList('values', value)}
                >
                  {value} ✕
                </Badge>
              ))}
            </div>
            
            <p className="text-sm text-gray-500">Select 5 values that define who you are ({wizardData.values.length}/5 selected)</p>
            
            <div className="flex flex-wrap gap-2">
              {VALUE_OPTIONS.filter(v => !wizardData.values.includes(v)).map((value) => (
                <Badge
                  key={value}
                  variant="outline"
                  className={`px-3 py-1.5 cursor-pointer transition-colors ${
                    wizardData.values.length >= 5 
                      ? 'opacity-50 cursor-not-allowed' 
                      : 'hover:bg-purple-900/50 hover:border-purple-500'
                  }`}
                  onClick={() => wizardData.values.length < 5 && addToList('values', value)}
                >
                  {value}
                </Badge>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder="Add your own value..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && wizardData.values.length < 5 && addToList('values', customInput)}
                disabled={wizardData.values.length >= 5}
                className="flex-1"
              />
              <Button 
                onClick={() => addToList('values', customInput)} 
                disabled={!customInput.trim() || wizardData.values.length >= 5}
              >
                Add
              </Button>
            </div>
          </div>
        )
        
      case 'problems':
        return (
          <div className="space-y-6">
            <p className="text-gray-500">What problems or issues are you passionate about solving? (Add 3)</p>
            
            <div className="space-y-3">
              {wizardData.problems.map((problem, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-orange-50 border border-orange-200 rounded-lg border-l-4 border-l-orange-500">
                  <p className="flex-1 text-sm">{problem}</p>
                  <button
                    onClick={() => removeFromList('problems', problem)}
                    className="text-gray-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder="e.g., 'Lack of tech education in underserved communities'"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addToList('problems', customInput)}
                className="flex-1"
              />
              <Button onClick={() => addToList('problems', customInput)} disabled={!customInput.trim()}>
                Add
              </Button>
            </div>
            
            <div className="text-xs text-gray-500">
              💡 Think about: Community issues, industry gaps, social causes, educational challenges
            </div>
          </div>
        )
        
      case 'strengths':
        return (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {wizardData.strengths.map((strength) => (
                <Badge
                  key={strength}
                  variant="default"
                  className="px-3 py-2 text-sm cursor-pointer bg-blue-600 hover:bg-blue-700"
                  onClick={() => removeFromList('strengths', strength)}
                >
                  {strength} ✕
                </Badge>
              ))}
            </div>
            
            <p className="text-sm text-gray-500">Select 3 key strengths ({wizardData.strengths.length}/3 selected)</p>
            
            <div className="flex flex-wrap gap-2">
              {STRENGTH_OPTIONS.filter(s => !wizardData.strengths.includes(s)).map((strength) => (
                <Badge
                  key={strength}
                  variant="outline"
                  className={`px-3 py-1.5 cursor-pointer transition-colors ${
                    wizardData.strengths.length >= 3 
                      ? 'opacity-50 cursor-not-allowed' 
                      : 'hover:bg-blue-900/50 hover:border-blue-500'
                  }`}
                  onClick={() => wizardData.strengths.length < 3 && addToList('strengths', strength)}
                >
                  {strength}
                </Badge>
              ))}
            </div>
            
            <div className="flex gap-2">
              <Input
                placeholder="Add your own strength..."
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && wizardData.strengths.length < 3 && addToList('strengths', customInput)}
                disabled={wizardData.strengths.length >= 3}
                className="flex-1"
              />
              <Button 
                onClick={() => addToList('strengths', customInput)} 
                disabled={!customInput.trim() || wizardData.strengths.length >= 3}
              >
                Add
              </Button>
            </div>
          </div>
        )
        
      case 'impactGoal':
        return (
          <div className="space-y-6">
            <p className="text-gray-500">What do you want to change, create, or achieve? This becomes your North Star.</p>
            
            <textarea
              value={wizardData.impactGoal}
              onChange={(e) => updateWizardData({ impactGoal: e.target.value })}
              placeholder="e.g., 'I want to build technology that makes education accessible to everyone, regardless of their background. By combining my skills in software development with my passion for community service, I aim to create platforms that bridge the digital divide.'"
              className="w-full h-40 p-4 bg-white border border-gray-200 rounded-lg text-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-violet-500 focus:border-violet-500 resize-none"
            />
            
            <div className="flex justify-between text-xs text-gray-500">
              <span>💡 Be specific about your goals and how your experiences led you here</span>
              <span>{wizardData.impactGoal.length} characters</span>
            </div>
          </div>
        )
        
      case 'review':
        return (
          <div className="space-y-6">
            {!generatedStory ? (
              <>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="p-4 bg-violet-50 border border-violet-200 rounded-lg">
                    <h4 className="font-semibold text-emerald-600 mb-2">Majors</h4>
                    <div className="flex flex-wrap gap-1">
                      {wizardData.majors.map(m => <Badge key={m} variant="outline" className="text-xs">{m}</Badge>)}
                    </div>
                  </div>
                  <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                    <h4 className="font-semibold text-purple-600 mb-2">Values</h4>
                    <div className="flex flex-wrap gap-1">
                      {wizardData.values.map(v => <Badge key={v} variant="outline" className="text-xs">{v}</Badge>)}
                    </div>
                  </div>
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold text-blue-600 mb-2">Strengths</h4>
                    <div className="flex flex-wrap gap-1">
                      {wizardData.strengths.map(s => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
                    </div>
                  </div>
                  <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <h4 className="font-semibold text-orange-600 mb-2">Problems</h4>
                    <div className="text-xs text-gray-600">{wizardData.problems.slice(0, 2).join('; ')}</div>
                  </div>
                </div>
                
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-700 mb-2">Life Events ({wizardData.lifeEvents.length})</h4>
                  <p className="text-xs text-gray-500">{wizardData.lifeEvents.slice(0, 2).join(' • ')}...</p>
                </div>
                
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h4 className="font-semibold mb-2">Impact Goal</h4>
                  <p className="text-sm text-gray-600">{wizardData.impactGoal}</p>
                </div>
                
                <Button 
                  onClick={generateCoreStory} 
                  disabled={isGenerating}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-lg py-6"
                >
                  {isGenerating ? (
                    <>
                      <span className="animate-spin mr-2">◌</span>
                      Generating Your Core Story...
                    </>
                  ) : (
                    '✨ Generate My Core Story'
                  )}
                </Button>
              </>
            ) : (
              <div className="space-y-6">
                {/* Story Card */}
                <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-violet-50 via-white to-purple-50 border border-violet-200 shadow-lg">
                  <div className="absolute inset-0 bg-gradient-to-r from-violet-500/5 to-purple-500/5" />
                  
                  <div className="relative p-6 space-y-6">
                    {/* Theme */}
                    <div className="text-center py-2">
                      <p className="text-xs uppercase tracking-wider text-gray-500 mb-2">Your Core Theme</p>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent leading-relaxed">
                        {generatedStory.theme}
                      </h2>
                    </div>
                    
                    {/* North Star */}
                    <div className="p-5 bg-white/80 rounded-lg border border-violet-200 shadow-sm">
                      <p className="text-xs uppercase tracking-wider text-violet-600 mb-3 font-medium">North Star Statement</p>
                      <p className="text-gray-700 italic leading-relaxed text-base">&quot;{generatedStory.northStar}&quot;</p>
                    </div>
                    
                    {/* 3 Pillars */}
                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500 mb-3">Your 3 Pillars</p>
                      <div className="grid grid-cols-3 gap-3">
                        {generatedStory.pillars.map((pillar, idx) => (
                          <div 
                            key={pillar.id} 
                            className="p-4 rounded-lg text-center border-2"
                            style={{ 
                              backgroundColor: `${pillar.color}15`, 
                              borderColor: pillar.color,
                            }}
                          >
                            <div className="text-2xl mb-2">{['🎯', '💪', '🌟'][idx]}</div>
                            <h4 
                              className="font-bold text-base mb-1"
                              style={{ color: pillar.color }}
                            >
                              {pillar.name}
                            </h4>
                            <p className="text-xs text-gray-600 leading-relaxed">{pillar.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Keywords */}
                    <div>
                      <p className="text-xs uppercase tracking-wider text-gray-500 mb-2">Keywords Bank</p>
                      <div className="flex flex-wrap gap-2">
                        {generatedStory.keywords.map(kw => (
                          <Badge 
                            key={kw} 
                            variant="outline" 
                            className="text-xs"
                          >
                            {kw}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => setGeneratedStory(null)}
                    className="flex-1"
                  >
                    Regenerate
                  </Button>
                  <Button 
                    onClick={handleComplete}
                    className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600"
                  >
                    Apply to My Applications →
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
        
      default:
        return null
    }
  }
  
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden bg-white border-gray-200 shadow-xl">
        <CardHeader className="border-b border-gray-200">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <span className="text-2xl">🎯</span>
                {WIZARD_STEPS[currentStep].title}
              </CardTitle>
              <CardDescription className="mt-1">
                {WIZARD_STEPS[currentStep].subtitle}
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCoreStoryWizard(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              ✕
            </Button>
          </div>
          
          {/* Progress */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Step {currentStep + 1} of {WIZARD_STEPS.length}</span>
              <span>{Math.round(progress)}% complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </CardHeader>
        
        <CardContent className="p-6 overflow-y-auto max-h-[60vh]">
          {renderStepContent()}
        </CardContent>
        
        {/* Navigation */}
        <div className="p-4 border-t border-gray-200 flex justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
          >
            ← Back
          </Button>
          
          {currentStep < WIZARD_STEPS.length - 1 && (
            <Button
              onClick={handleNext}
              disabled={!isStepValid()}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Continue →
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
