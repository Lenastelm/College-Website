'use client'

import { useState, useCallback, useEffect } from 'react'
import { useAppStore, useCoreStory, useEvidenceItems, useEssays, useSavedUniversities } from '@/store'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import type { EssayDocument, EssayOutline, EssayOutlineSection, University } from '@/types'

const ESSAY_TYPES = [
  { id: 'personal_statement', label: 'Personal Statement', icon: '✍️', wordLimit: 650 },
  { id: 'why_major', label: 'Why Major', icon: '🎓', wordLimit: 400 },
  { id: 'why_school', label: 'Why This School', icon: '🏫', wordLimit: 400 },
  { id: 'transfer', label: 'Transfer Essay', icon: '🔄', wordLimit: 650 },
  { id: 'supplement', label: 'Supplemental', icon: '📝', wordLimit: 250 },
] as const

export default function EssayEditorPage() {
  const coreStory = useCoreStory()
  const evidenceItems = useEvidenceItems()
  const essays = useEssays()
  const savedUniversityIds = useSavedUniversities()
  const { addEssay, updateEssay, removeEssay } = useAppStore()
  
  const [activeEssayId, setActiveEssayId] = useState<string | null>(null)
  const [isGeneratingOutline, setIsGeneratingOutline] = useState(false)
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false)
  const [universities, setUniversities] = useState<University[]>([])
  const [selectedUniversityId, setSelectedUniversityId] = useState<string | null>(null)
  
  // Fetch saved universities
  useEffect(() => {
    if (savedUniversityIds.length > 0) {
      fetch('/api/universities/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: savedUniversityIds }),
      })
        .then(res => res.json())
        .then(data => setUniversities(data.universities || []))
        .catch(console.error)
    }
  }, [savedUniversityIds])
  
  const activeEssay = essays.find(e => e.id === activeEssayId)
  
  // Create new essay
  const handleCreateEssay = (type: typeof ESSAY_TYPES[number]['id']) => {
    const newEssay: EssayDocument = {
      id: `essay-${Date.now()}`,
      type,
      universityId: type === 'why_school' ? selectedUniversityId || undefined : undefined,
      universityName: type === 'why_school' 
        ? universities.find(u => u.id === selectedUniversityId)?.name 
        : undefined,
      wordLimit: ESSAY_TYPES.find(et => et.id === type)?.wordLimit,
      outlineApproved: false,
      evidenceUsed: [],
      pillarsUsed: [],
      status: 'outline',
    }
    addEssay(newEssay)
    setActiveEssayId(newEssay.id)
  }
  
  // Generate outline
  const handleGenerateOutline = useCallback(async () => {
    if (!activeEssay || !coreStory) return
    
    setIsGeneratingOutline(true)
    try {
      const response = await fetch('/api/ai/essay-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          essayType: activeEssay.type,
          coreStory,
          evidenceItems,
          universityName: activeEssay.universityName,
          universityId: activeEssay.universityId,
          prompt: activeEssay.prompt,
          wordLimit: activeEssay.wordLimit,
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        updateEssay(activeEssay.id, {
          outline: data.outline,
          themeAlignmentScore: data.themeAlignment,
          aiSuggestions: data.tips,
        })
      }
    } catch (error) {
      console.error('Outline generation error:', error)
    } finally {
      setIsGeneratingOutline(false)
    }
  }, [activeEssay, coreStory, evidenceItems, updateEssay])
  
  // Approve outline and generate draft
  const handleApproveOutline = () => {
    if (!activeEssay) return
    updateEssay(activeEssay.id, { outlineApproved: true, status: 'draft' })
  }
  
  // Generate draft
  const handleGenerateDraft = useCallback(async () => {
    if (!activeEssay || !activeEssay.outline || !coreStory) return
    
    setIsGeneratingDraft(true)
    try {
      const response = await fetch('/api/ai/essay-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          essayType: activeEssay.type,
          outline: activeEssay.outline,
          coreStory,
          evidenceItems,
          universityName: activeEssay.universityName,
          prompt: activeEssay.prompt,
          wordLimit: activeEssay.wordLimit,
          userFacts: coreStory.lifeEvents,
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        updateEssay(activeEssay.id, {
          draft: data.draft,
          themeAlignmentScore: data.themeAlignment,
          aiSuggestions: data.specificityNotes,
        })
      }
    } catch (error) {
      console.error('Draft generation error:', error)
    } finally {
      setIsGeneratingDraft(false)
    }
  }, [activeEssay, coreStory, evidenceItems, updateEssay])
  
  // Update outline section
  const updateOutlineSection = (sectionId: string, content: string) => {
    if (!activeEssay?.outline) return
    
    const updatedSections = activeEssay.outline.sections.map(s =>
      s.id === sectionId ? { ...s, content } : s
    )
    updateEssay(activeEssay.id, {
      outline: { sections: updatedSections }
    })
  }
  
  // Get word count
  const getWordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length
  
  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50 via-slate-50 to-white">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <span className="text-4xl">✍️</span>
              Essay Editor
            </h1>
            <p className="text-gray-500 mt-1">
              Outline-first approach: build structure, then write
            </p>
          </div>
        </div>
        
        {/* No Core Story Warning */}
        {!coreStory && (
          <Card className="mb-8 border-amber-200 bg-amber-50">
            <CardContent className="py-6">
              <div className="flex items-center gap-4">
                <span className="text-3xl">⚠️</span>
                <div>
                  <h3 className="font-semibold text-amber-700">Complete Your Core Story First</h3>
                  <p className="text-sm text-amber-600">
                    Your essays will be much stronger when aligned to your Core Theme.
                  </p>
                </div>
                <Button 
                  className="ml-auto"
                  onClick={() => window.location.href = '/story-builder'}
                >
                  Build Core Story →
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        
        {/* Core Story Card */}
        {coreStory && (
          <Card className="mb-8 bg-gradient-to-r from-violet-50 to-purple-50 border-violet-200">
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-gray-500">Writing with Theme</p>
                  <p className="font-semibold text-violet-700">{coreStory.theme}</p>
                </div>
                <div className="flex gap-2">
                  {coreStory.keywords.slice(0, 5).map(kw => (
                    <Badge key={kw} variant="outline" className="text-xs">
                      {kw}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        
        <div className="grid grid-cols-12 gap-8">
          {/* Left Panel - Essay List */}
          <div className="col-span-4 space-y-6">
            {/* New Essay */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Create Essay</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {ESSAY_TYPES.map(type => (
                    <Button
                      key={type.id}
                      variant="outline"
                      className="h-auto py-3 flex flex-col items-center gap-1"
                      onClick={() => handleCreateEssay(type.id)}
                      disabled={!coreStory}
                    >
                      <span className="text-xl">{type.icon}</span>
                      <span className="text-xs">{type.label}</span>
                    </Button>
                  ))}
                </div>
                
                {/* University selector for Why School */}
                {universities.length > 0 && (
                  <div>
                    <label className="text-xs text-gray-500 mb-2 block">For "Why School" essays:</label>
                    <select
                      value={selectedUniversityId || ''}
                      onChange={(e) => setSelectedUniversityId(e.target.value || null)}
                      className="w-full p-2 bg-white border border-gray-200 rounded text-sm text-gray-700"
                    >
                      <option value="">Select university...</option>
                      {universities.map(u => (
                        <option key={u.id} value={u.id}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Essays List */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Your Essays</CardTitle>
                <CardDescription>{essays.length} essays</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {essays.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">
                    No essays yet. Create one above.
                  </p>
                ) : (
                  essays.map(essay => (
                    <button
                      key={essay.id}
                      onClick={() => setActiveEssayId(essay.id)}
                      className={`w-full p-3 rounded-lg border text-left transition-all ${
                        activeEssayId === essay.id
                          ? 'border-violet-400 bg-violet-50'
                          : 'border-gray-200 hover:border-violet-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">
                          {ESSAY_TYPES.find(t => t.id === essay.type)?.icon}{' '}
                          {ESSAY_TYPES.find(t => t.id === essay.type)?.label}
                        </span>
                        <Badge 
                          variant={
                            essay.status === 'final' ? 'default' :
                            essay.status === 'draft' ? 'secondary' : 'outline'
                          }
                          className="text-xs"
                        >
                          {essay.status}
                        </Badge>
                      </div>
                      {essay.universityName && (
                        <p className="text-xs text-gray-500">{essay.universityName}</p>
                      )}
                      {essay.themeAlignmentScore !== undefined && (
                        <div className="mt-2">
                          <div className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>Theme Alignment</span>
                            <span>{essay.themeAlignmentScore}%</span>
                          </div>
                          <Progress value={essay.themeAlignmentScore} className="h-1" />
                        </div>
                      )}
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
            
            {/* Activities Quick View */}
            <Card className="bg-white border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Your Activities</CardTitle>
                <CardDescription>Drag to outline sections</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-60 overflow-y-auto">
                {evidenceItems.slice(0, 8).map(evidence => (
                  <div
                    key={evidence.id}
                    className="p-2 bg-gray-50 rounded border border-gray-200 text-sm cursor-pointer hover:border-violet-400 hover:bg-violet-50 transition-colors"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('evidenceTitle', evidence.title)
                    }}
                  >
                    <p className="font-medium text-xs">{evidence.title}</p>
                    <div className="flex gap-1 mt-1">
                      {evidence.pillarTags.map(tag => {
                        const pillar = coreStory?.pillars.find(p => p.id === tag)
                        return (
                          <span
                            key={tag}
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: pillar?.color || '#666' }}
                          />
                        )
                      })}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          
          {/* Right Panel - Editor */}
          <div className="col-span-8">
            {!activeEssay ? (
              <Card className="bg-white border-gray-200 border-dashed">
                <CardContent className="py-20 text-center">
                  <p className="text-4xl mb-4">✍️</p>
                  <p className="text-gray-500">Select or create an essay to start editing</p>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-white border-gray-200 shadow-sm">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {ESSAY_TYPES.find(t => t.id === activeEssay.type)?.icon}
                        {ESSAY_TYPES.find(t => t.id === activeEssay.type)?.label}
                        {activeEssay.universityName && (
                          <span className="text-gray-500 font-normal">
                            — {activeEssay.universityName}
                          </span>
                        )}
                      </CardTitle>
                      <CardDescription>
                        {activeEssay.wordLimit} words max
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => {
                        removeEssay(activeEssay.id)
                        setActiveEssayId(null)
                      }}
                    >
                      🗑️ Delete
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <Tabs value={activeEssay.status} className="w-full">
                    <TabsList className="grid grid-cols-3 mb-6">
                      <TabsTrigger value="outline">1. Outline</TabsTrigger>
                      <TabsTrigger value="draft" disabled={!activeEssay.outlineApproved}>
                        2. Draft
                      </TabsTrigger>
                      <TabsTrigger value="final" disabled={!activeEssay.draft}>
                        3. Final
                      </TabsTrigger>
                    </TabsList>
                    
                    {/* Outline Tab */}
                    <TabsContent value="outline" className="space-y-4">
                      {!activeEssay.outline ? (
                        <div className="text-center py-8">
                          <p className="text-gray-500 mb-4">
                            Generate an outline based on your Core Story and evidence
                          </p>
                          <Button
                            onClick={handleGenerateOutline}
                            disabled={isGeneratingOutline || !coreStory}
                            className="bg-violet-600 hover:bg-violet-700"
                          >
                            {isGeneratingOutline ? (
                              <>
                                <span className="animate-spin mr-2">◌</span>
                                Generating...
                              </>
                            ) : (
                              '✨ Generate Outline'
                            )}
                          </Button>
                        </div>
                      ) : (
                        <>
                          {/* Outline Structure Info */}
                          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-700">
                              <span className="font-semibold">📝 Structure:</span> Each section has a suggested word count. Drag activities from the sidebar to add them to sections.
                            </p>
                          </div>
                          
                          {/* Outline Sections */}
                          <div className="space-y-4">
                            {activeEssay.outline.sections.map((section, idx) => (
                              <div
                                key={section.id}
                                className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-violet-300 transition-colors"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  const evidenceTitle = e.dataTransfer.getData('evidenceTitle')
                                  if (evidenceTitle) {
                                    const updated = section.evidenceIds 
                                      ? [...section.evidenceIds, evidenceTitle]
                                      : [evidenceTitle]
                                    const newSections = activeEssay.outline!.sections.map(s =>
                                      s.id === section.id ? { ...s, evidenceIds: updated } : s
                                    )
                                    updateEssay(activeEssay.id, {
                                      outline: { sections: newSections }
                                    })
                                  }
                                }}
                              >
                                {/* Section Header */}
                                <div className="flex items-start justify-between gap-2 mb-3">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 flex items-center justify-center rounded-full bg-violet-600 text-white text-xs font-bold">
                                      {idx + 1}
                                    </span>
                                    <h4 className="font-semibold text-gray-800">{section.name}</h4>
                                  </div>
                                </div>
                                
                                {/* Section Content - What to Write */}
                                <div className="mb-3 p-3 bg-white border border-gray-200 rounded-lg">
                                  <p className="text-sm text-gray-600 leading-relaxed">{section.content}</p>
                                </div>
                                
                                {/* Your Content Input */}
                                <textarea
                                  value={section.userContent || ''}
                                  onChange={(e) => {
                                    const newSections = activeEssay.outline!.sections.map(s =>
                                      s.id === section.id ? { ...s, userContent: e.target.value } : s
                                    )
                                    updateEssay(activeEssay.id, {
                                      outline: { sections: newSections }
                                    })
                                  }}
                                  className="w-full p-3 bg-white border-2 border-dashed border-gray-300 rounded text-sm text-gray-700 resize-none min-h-[100px] focus:ring-2 focus:ring-violet-500 focus:border-violet-500"
                                  placeholder="Write your content for this section..."
                                />
                                
                                {/* Activities for this section */}
                                {section.evidenceIds && section.evidenceIds.length > 0 && (
                                  <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded">
                                    <span className="text-xs font-medium text-green-700">📌 Suggested activities:</span>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {section.evidenceIds.map(ev => (
                                        <Badge key={ev} variant="outline" className="text-xs bg-white">
                                          {ev}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                {/* Pro Tips */}
                                {section.notes && (
                                  <div className="mt-3 flex items-start gap-2 p-2 bg-amber-50 border border-amber-200 rounded">
                                    <span className="text-amber-600">💡</span>
                                    <p className="text-xs text-amber-700">{section.notes}</p>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                          
                          {/* AI Tips */}
                          {activeEssay.aiSuggestions && activeEssay.aiSuggestions.length > 0 && (
                            <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
                              <h4 className="font-semibold text-violet-700 mb-2">Tips</h4>
                              <ul className="space-y-1">
                                {activeEssay.aiSuggestions.map((tip, i) => (
                                  <li key={i} className="text-sm text-gray-600 flex gap-2">
                                    <span>•</span>
                                    <span>{tip}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {/* Actions */}
                          <div className="flex justify-between pt-4 border-t border-gray-200">
                            <Button
                              variant="outline"
                              onClick={handleGenerateOutline}
                              disabled={isGeneratingOutline}
                            >
                              🔄 Regenerate
                            </Button>
                            <Button
                              onClick={handleApproveOutline}
                              className="bg-emerald-600 hover:bg-emerald-700"
                            >
                              ✓ Approve Outline & Continue
                            </Button>
                          </div>
                        </>
                      )}
                    </TabsContent>
                    
                    {/* Draft Tab */}
                    <TabsContent value="draft" className="space-y-4">
                      {!activeEssay.draft ? (
                        <div className="text-center py-8">
                          <p className="text-gray-500 mb-4">
                            Generate a draft based on your approved outline
                          </p>
                          <Button
                            onClick={handleGenerateDraft}
                            disabled={isGeneratingDraft}
                            className="bg-violet-600 hover:bg-violet-700"
                          >
                            {isGeneratingDraft ? (
                              <>
                                <span className="animate-spin mr-2">◌</span>
                                Writing...
                              </>
                            ) : (
                              '✨ Generate Draft'
                            )}
                          </Button>
                        </div>
                      ) : (
                        <>
                          {/* Word Count */}
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-500">
                              {getWordCount(activeEssay.draft)} / {activeEssay.wordLimit} words
                            </span>
                            <Progress 
                              value={(getWordCount(activeEssay.draft) / (activeEssay.wordLimit || 650)) * 100} 
                              className="w-40 h-2"
                            />
                          </div>
                          
                          {/* Draft Editor */}
                          <textarea
                            value={activeEssay.draft}
                            onChange={(e) => updateEssay(activeEssay.id, { draft: e.target.value })}
                            className="w-full p-4 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 leading-relaxed min-h-[400px] resize-y focus:ring-2 focus:ring-violet-500"
                          />
                          
                          {/* Specificity Notes */}
                          {activeEssay.aiSuggestions && activeEssay.aiSuggestions.length > 0 && (
                            <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                              <h4 className="font-semibold text-amber-700 mb-2">Add More Specifics</h4>
                              <ul className="space-y-1">
                                {activeEssay.aiSuggestions.map((note, i) => (
                                  <li key={i} className="text-sm text-amber-700 flex gap-2">
                                    <span>📌</span>
                                    <span>{note}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {/* Actions */}
                          <div className="flex justify-between pt-4 border-t border-gray-200">
                            <Button
                              variant="outline"
                              onClick={handleGenerateDraft}
                              disabled={isGeneratingDraft}
                            >
                              🔄 Regenerate
                            </Button>
                            <Button
                              onClick={() => updateEssay(activeEssay.id, { 
                                finalVersion: activeEssay.draft,
                                status: 'final' 
                              })}
                              className="bg-emerald-600 hover:bg-emerald-700"
                            >
                              ✓ Mark as Final
                            </Button>
                          </div>
                        </>
                      )}
                    </TabsContent>
                    
                    {/* Final Tab */}
                    <TabsContent value="final" className="space-y-4">
                      <div className="p-6 bg-emerald-50 rounded-lg border border-emerald-200 text-center">
                        <span className="text-4xl">✅</span>
                        <h3 className="font-semibold text-emerald-700 mt-2">Essay Complete!</h3>
                        <p className="text-sm text-emerald-600 mt-1">
                          {getWordCount(activeEssay.finalVersion || '')} words
                        </p>
                      </div>
                      
                      <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <pre className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed">
                          {activeEssay.finalVersion}
                        </pre>
                      </div>
                      
                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(activeEssay.finalVersion || '')
                          }}
                        >
                          📋 Copy to Clipboard
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => updateEssay(activeEssay.id, { status: 'draft' })}
                        >
                          ✏️ Edit Again
                        </Button>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
