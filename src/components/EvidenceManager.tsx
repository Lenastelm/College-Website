'use client'

import { useState, useCallback } from 'react'
import { useAppStore, useCoreStory, useEvidenceItems } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import type { EvidenceItem } from '@/types'

const EVIDENCE_TYPES = [
  { value: 'activity', label: 'Activity', emoji: '🎯' },
  { value: 'project', label: 'Project', emoji: '🛠️' },
  { value: 'honor', label: 'Honor/Award', emoji: '🏆' },
  { value: 'work', label: 'Work Experience', emoji: '💼' },
  { value: 'volunteer', label: 'Volunteer', emoji: '❤️' },
] as const

const IMPACT_TYPES = [
  { value: 'leadership', label: 'Leadership', color: 'bg-purple-500' },
  { value: 'community', label: 'Community', color: 'bg-green-500' },
  { value: 'academic', label: 'Academic', color: 'bg-blue-500' },
  { value: 'creative', label: 'Creative', color: 'bg-pink-500' },
  { value: 'business', label: 'Business', color: 'bg-yellow-500' },
]

interface EvidenceFormData {
  type: EvidenceItem['type']
  title: string
  organization: string
  role: string
  shortDesc: string
  longDesc: string
  hoursPerWeek: string
  weeksPerYear: string
  ongoing: boolean
  impactType: EvidenceItem['impactType']
}

const INITIAL_FORM: EvidenceFormData = {
  type: 'activity',
  title: '',
  organization: '',
  role: '',
  shortDesc: '',
  longDesc: '',
  hoursPerWeek: '',
  weeksPerYear: '',
  ongoing: false,
  impactType: 'leadership',
}

export function EvidenceManager() {
  const coreStory = useCoreStory()
  const evidenceItems = useEvidenceItems()
  const { addEvidenceItem, updateEvidenceItem, removeEvidenceItem, reorderEvidenceItems } = useAppStore()
  
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<EvidenceItem | null>(null)
  const [formData, setFormData] = useState<EvidenceFormData>(INITIAL_FORM)
  const [isTagging, setIsTagging] = useState(false)
  
  // Handle form field change
  const handleFieldChange = (field: keyof EvidenceFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }
  
  // Open dialog for new item
  const handleAddNew = () => {
    setEditingItem(null)
    setFormData(INITIAL_FORM)
    setIsDialogOpen(true)
  }
  
  // Open dialog to edit item
  const handleEdit = (item: EvidenceItem) => {
    setEditingItem(item)
    setFormData({
      type: item.type,
      title: item.title,
      organization: item.organization || '',
      role: item.role || '',
      shortDesc: item.shortDesc || '',
      longDesc: item.longDesc || '',
      hoursPerWeek: item.hoursPerWeek?.toString() || '',
      weeksPerYear: item.weeksPerYear?.toString() || '',
      ongoing: item.ongoing || false,
      impactType: item.impactType || 'leadership',
    })
    setIsDialogOpen(true)
  }
  
  // Save item
  const handleSave = useCallback(async () => {
    const now = new Date().toISOString()
    
    if (editingItem) {
      // Update existing
      updateEvidenceItem(editingItem.id, {
        type: formData.type,
        title: formData.title,
        organization: formData.organization || undefined,
        role: formData.role || undefined,
        shortDesc: formData.shortDesc || undefined,
        longDesc: formData.longDesc || undefined,
        hoursPerWeek: formData.hoursPerWeek ? parseInt(formData.hoursPerWeek) : undefined,
        weeksPerYear: formData.weeksPerYear ? parseInt(formData.weeksPerYear) : undefined,
        ongoing: formData.ongoing,
        impactType: formData.impactType,
      })
    } else {
      // Create new
      const newItem: EvidenceItem = {
        id: `evidence-${Date.now()}`,
        type: formData.type,
        title: formData.title,
        organization: formData.organization || undefined,
        role: formData.role || undefined,
        shortDesc: formData.shortDesc || undefined,
        longDesc: formData.longDesc || undefined,
        hoursPerWeek: formData.hoursPerWeek ? parseInt(formData.hoursPerWeek) : undefined,
        weeksPerYear: formData.weeksPerYear ? parseInt(formData.weeksPerYear) : undefined,
        ongoing: formData.ongoing,
        impactType: formData.impactType,
        pillarTags: [],
        relevanceToMajor: 0,
      }
      addEvidenceItem(newItem)
    }
    
    setIsDialogOpen(false)
    setEditingItem(null)
    setFormData(INITIAL_FORM)
  }, [editingItem, formData, addEvidenceItem, updateEvidenceItem])
  
  // Auto-tag with AI
  const handleAutoTag = useCallback(async (item: EvidenceItem) => {
    if (!coreStory) return
    
    setIsTagging(true)
    try {
      const response = await fetch('/api/ai/tag-evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          evidence: item,
          coreStory: {
            theme: coreStory.theme,
            pillars: coreStory.pillars,
            majors: coreStory.majors,
          },
        }),
      })
      
      if (response.ok) {
        const data = await response.json()
        updateEvidenceItem(item.id, {
          pillarTags: data.pillarTags,
          relevanceToMajor: data.relevanceToMajor,
          impactType: data.impactType,
          metricPlaceholders: data.suggestedMetrics,
        })
      }
    } catch (error) {
      console.error('Auto-tag error:', error)
    } finally {
      setIsTagging(false)
    }
  }, [coreStory, updateEvidenceItem])
  
  // Toggle pillar tag
  const togglePillarTag = (itemId: string, pillarId: string) => {
    const item = evidenceItems.find(e => e.id === itemId)
    if (!item) return
    
    const newTags = item.pillarTags.includes(pillarId)
      ? item.pillarTags.filter(t => t !== pillarId)
      : [...item.pillarTags, pillarId]
    
    updateEvidenceItem(itemId, { pillarTags: newTags })
  }
  
  // Get pillar coverage stats
  const getPillarCoverage = () => {
    if (!coreStory) return {}
    
    const coverage: Record<string, number> = {}
    coreStory.pillars.forEach(p => {
      coverage[p.id] = evidenceItems.filter(e => e.pillarTags.includes(p.id)).length
    })
    return coverage
  }
  
  const pillarCoverage = getPillarCoverage()
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Activities & Experience</h2>
          <p className="text-gray-500">Your activities, projects, and achievements that support your story</p>
        </div>
        <Button onClick={handleAddNew} className="bg-emerald-600 hover:bg-emerald-700">
          + Add Activity
        </Button>
      </div>
      
      {/* Pillar Coverage */}
      {coreStory && (
        <div className="grid grid-cols-3 gap-4">
          {coreStory.pillars.map(pillar => (
            <div
              key={pillar.id}
              className="p-4 rounded-lg border"
              style={{ 
                borderColor: pillar.color,
                backgroundColor: `${pillar.color}10`
              }}
            >
              <div className="flex justify-between items-center">
                <span className="font-medium" style={{ color: pillar.color }}>{pillar.name}</span>
                <Badge variant={pillarCoverage[pillar.id] > 0 ? 'default' : 'destructive'}>
                  {pillarCoverage[pillar.id] || 0} items
                </Badge>
              </div>
              {pillarCoverage[pillar.id] === 0 && (
                <p className="text-xs text-red-400 mt-2">⚠️ No activities yet - add items to support this pillar</p>
              )}
            </div>
          ))}
        </div>
      )}
      
      {/* Evidence List */}
      <div className="space-y-4">
        {evidenceItems.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <p className="text-gray-500 mb-4">No activities yet. Start adding your experiences and achievements.</p>
              <Button onClick={handleAddNew}>Add Your First Item</Button>
            </CardContent>
          </Card>
        ) : (
          evidenceItems.map((item, index) => (
            <Card key={item.id} className="bg-white border-gray-200 shadow-sm">
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex gap-3">
                    {/* Position number (Common App style) */}
                    <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-sm font-bold text-violet-700">
                      {index + 1}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-lg">
                          {EVIDENCE_TYPES.find(t => t.value === item.type)?.emoji}
                        </span>
                        <h3 className="font-semibold">{item.title}</h3>
                        {item.impactType && (
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${IMPACT_TYPES.find(t => t.value === item.impactType)?.color}`}
                          >
                            {item.impactType}
                          </Badge>
                        )}
                      </div>
                      
                      {item.organization && (
                        <p className="text-sm text-gray-500">
                          {item.role && `${item.role} • `}{item.organization}
                        </p>
                      )}
                      
                      {item.shortDesc && (
                        <p className="text-sm text-gray-600 mt-2">{item.shortDesc}</p>
                      )}
                      
                      {/* Pillar Tags */}
                      {coreStory && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          {coreStory.pillars.map(pillar => (
                            <Badge
                              key={pillar.id}
                              variant={item.pillarTags.includes(pillar.id) ? 'default' : 'outline'}
                              className="cursor-pointer transition-all text-xs"
                              style={{
                                backgroundColor: item.pillarTags.includes(pillar.id) ? pillar.color : 'transparent',
                                borderColor: pillar.color,
                                color: item.pillarTags.includes(pillar.id) ? 'white' : pillar.color,
                              }}
                              onClick={() => togglePillarTag(item.id, pillar.id)}
                            >
                              {pillar.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                      
                      {/* Metric placeholders */}
                      {item.metricPlaceholders && item.metricPlaceholders.length > 0 && (
                        <div className="mt-2 text-xs text-amber-400">
                          💡 Add metrics: {item.metricPlaceholders.join(', ')}
                        </div>
                      )}
                      
                      {/* Usage tracking */}
                      {item.usedIn && (
                        <div className="flex gap-2 mt-2">
                          {item.usedIn.resume && <Badge variant="outline" className="text-xs">📄 Resume</Badge>}
                          {item.usedIn.personalStatement && <Badge variant="outline" className="text-xs">✍️ PS</Badge>}
                          {item.usedIn.whyMajor && <Badge variant="outline" className="text-xs">🎓 Why Major</Badge>}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAutoTag(item)}
                      disabled={isTagging || !coreStory}
                      title="Auto-tag with AI"
                    >
                      {isTagging ? '...' : '🏷️'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(item)}
                    >
                      ✏️
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300"
                      onClick={() => removeEvidenceItem(item.id)}
                    >
                      🗑️
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
      
      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-gray-200">
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Activity' : 'Add New Activity'}</DialogTitle>
            <DialogDescription>
              Add an activity, project, or achievement
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Type Selection */}
            <div>
              <Label className="mb-2 block">Type</Label>
              <div className="flex flex-wrap gap-2">
                {EVIDENCE_TYPES.map(type => (
                  <Button
                    key={type.value}
                    type="button"
                    variant={formData.type === type.value ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleFieldChange('type', type.value)}
                  >
                    {type.emoji} {type.label}
                  </Button>
                ))}
              </div>
            </div>
            
            {/* Title */}
            <div>
              <Label htmlFor="title">Activity/Project Name *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleFieldChange('title', e.target.value)}
                placeholder="e.g., Founder, Marketing Club"
                className="mt-1"
              />
            </div>
            
            {/* Organization & Role */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="organization">Organization</Label>
                <Input
                  id="organization"
                  value={formData.organization}
                  onChange={(e) => handleFieldChange('organization', e.target.value)}
                  placeholder="e.g., Lincoln High School"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="role">Position/Role</Label>
                <Input
                  id="role"
                  value={formData.role}
                  onChange={(e) => handleFieldChange('role', e.target.value)}
                  placeholder="e.g., President"
                  className="mt-1"
                />
              </div>
            </div>
            
            {/* Short Description (Common App limit) */}
            <div>
              <Label htmlFor="shortDesc">
                Short Description (150 chars max for Common App)
              </Label>
              <textarea
                id="shortDesc"
                value={formData.shortDesc}
                onChange={(e) => handleFieldChange('shortDesc', e.target.value.slice(0, 150))}
                placeholder="Founded club teaching students digital marketing skills; organized 12 workshops reaching 300+ students"
                className="mt-1 w-full h-20 p-3 bg-white border border-gray-200 rounded-lg text-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-violet-500 resize-none"
                maxLength={150}
              />
              <p className="text-xs text-gray-500 mt-1">{formData.shortDesc.length}/150 characters</p>
            </div>
            
            {/* Long Description */}
            <div>
              <Label htmlFor="longDesc">Full Description (for essays)</Label>
              <textarea
                id="longDesc"
                value={formData.longDesc}
                onChange={(e) => handleFieldChange('longDesc', e.target.value)}
                placeholder="Detailed description for use in essays..."
                className="mt-1 w-full h-32 p-3 bg-white border border-gray-200 rounded-lg text-gray-700 placeholder-gray-400 focus:ring-2 focus:ring-violet-500 resize-none"
              />
            </div>
            
            {/* Time Commitment */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="hoursPerWeek">Hours/Week</Label>
                <Input
                  id="hoursPerWeek"
                  type="number"
                  value={formData.hoursPerWeek}
                  onChange={(e) => handleFieldChange('hoursPerWeek', e.target.value)}
                  placeholder="5"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="weeksPerYear">Weeks/Year</Label>
                <Input
                  id="weeksPerYear"
                  type="number"
                  value={formData.weeksPerYear}
                  onChange={(e) => handleFieldChange('weeksPerYear', e.target.value)}
                  placeholder="40"
                  className="mt-1"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.ongoing}
                    onChange={(e) => handleFieldChange('ongoing', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm">Ongoing</span>
                </label>
              </div>
            </div>
            
            {/* Impact Type */}
            <div>
              <Label className="mb-2 block">Impact Type</Label>
              <div className="flex flex-wrap gap-2">
                {IMPACT_TYPES.map(type => (
                  <Button
                    key={type.value}
                    type="button"
                    variant={formData.impactType === type.value ? 'default' : 'outline'}
                    size="sm"
                    className={formData.impactType === type.value ? type.color : ''}
                    onClick={() => handleFieldChange('impactType', type.value)}
                  >
                    {type.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave}
              disabled={!formData.title.trim()}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {editingItem ? 'Save Changes' : 'Add Activity'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
