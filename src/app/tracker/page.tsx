'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ArrowLeft, 
  ClipboardList, 
  Plus,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  GraduationCap,
  Mail,
  TestTube,
  Folder,
  DollarSign,
  ChevronDown,
  Trash2,
  ExternalLink,
  AlertCircle,
  Sparkles
} from 'lucide-react'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { cn } from '@/lib/utils'
import { useAppStore, type ApplicationEntry, type ApplicationStatusType, type ApplicationChecklist } from '@/store'
import type { University } from '@prisma/client'

const STATUS_CONFIG: Record<ApplicationStatusType, { label: string; color: string; icon: React.ElementType }> = {
  researching: { label: 'Researching', color: 'bg-slate-100 text-slate-700', icon: Circle },
  not_started: { label: 'Not Started', color: 'bg-gray-100 text-gray-700', icon: Circle },
  in_progress: { label: 'In Progress', color: 'bg-blue-100 text-blue-700', icon: Clock },
  submitted: { label: 'Submitted', color: 'bg-purple-100 text-purple-700', icon: CheckCircle2 },
  accepted: { label: 'Accepted! 🎉', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700', icon: Circle },
  waitlisted: { label: 'Waitlisted', color: 'bg-amber-100 text-amber-700', icon: Clock },
  enrolled: { label: 'Enrolled', color: 'bg-emerald-100 text-emerald-700', icon: GraduationCap },
  withdrawn: { label: 'Withdrawn', color: 'bg-gray-100 text-gray-500', icon: Circle },
}

const CHECKLIST_ITEMS: { key: keyof ApplicationChecklist; label: string; icon: React.ElementType }[] = [
  { key: 'essays', label: 'Essays', icon: FileText },
  { key: 'transcripts', label: 'Transcripts', icon: Folder },
  { key: 'letters', label: 'Letters of Rec', icon: Mail },
  { key: 'testScores', label: 'Test Scores', icon: TestTube },
  { key: 'fafsa', label: 'FAFSA', icon: DollarSign },
  { key: 'cssProfile', label: 'CSS Profile', icon: DollarSign },
]

export default function TrackerPage() {
  const { 
    applications, 
    addApplication, 
    removeApplication, 
    updateApplicationStatus,
    updateApplicationChecklist,
    updateApplicationField,
    savedUniversities 
  } = useAppStore()
  
  const [availableUniversities, setAvailableUniversities] = useState<University[]>([])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedUniToAdd, setSelectedUniToAdd] = useState<string>('')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  // Fetch saved universities for adding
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

  const handleAddApplication = () => {
    if (!selectedUniToAdd) return
    
    const uni = availableUniversities.find(u => u.id === selectedUniToAdd)
    if (!uni) return
    
    addApplication(uni.id, uni.name)
    setSelectedUniToAdd('')
    setShowAddDialog(false)
  }

  const getCompletionPercent = (app: ApplicationEntry): number => {
    const items = Object.values(app.checklist).filter(v => v !== undefined)
    if (items.length === 0) return 0
    const completed = items.filter(Boolean).length
    return Math.round((completed / items.length) * 100)
  }

  const filteredApplications = applications.filter(app => 
    filterStatus === 'all' || app.status === filterStatus
  )

  const sortedApplications = [...filteredApplications].sort((a, b) => {
    // Sort by deadline (if exists), then by priority
    const priorityOrder = { reach: 1, match: 2, safety: 3 }
    return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2)
  })

  // Stats
  const stats = {
    total: applications.length,
    submitted: applications.filter(a => ['submitted', 'accepted', 'rejected', 'waitlisted'].includes(a.status)).length,
    accepted: applications.filter(a => a.status === 'accepted').length,
    pending: applications.filter(a => ['researching', 'not_started', 'in_progress'].includes(a.status)).length,
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/50 to-background">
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
          
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
                  <ClipboardList className="w-6 h-6" />
                </div>
                <h1 className="text-3xl font-bold">Application Tracker</h1>
              </div>
              <p className="text-muted-foreground">
                Track your applications, deadlines, and documents in one place
              </p>
            </div>
            
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-emerald-500 to-teal-600">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Application
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Application</DialogTitle>
                  <DialogDescription>
                    Select a university from your saved list
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <Select value={selectedUniToAdd} onValueChange={setSelectedUniToAdd}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select university" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableUniversities
                        .filter(u => !applications.find(a => a.universityId === u.id))
                        .map(uni => (
                          <SelectItem key={uni.id} value={uni.id}>
                            {uni.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  
                  {availableUniversities.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Save some universities first to track them here
                    </p>
                  )}
                  
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddApplication} disabled={!selectedUniToAdd}>
                      Add to Tracker
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-sm text-muted-foreground">Total Schools</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">{stats.pending}</div>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-purple-600">{stats.submitted}</div>
              <p className="text-sm text-muted-foreground">Submitted</p>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{stats.accepted}</div>
              <p className="text-sm text-green-700">Accepted! 🎉</p>
            </CardContent>
          </Card>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-4 mb-6">
          <Label className="text-sm text-muted-foreground">Filter by status:</Label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Applications</SelectItem>
              <SelectItem value="researching">Researching</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="submitted">Submitted</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="waitlisted">Waitlisted</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Applications List */}
        {sortedApplications.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed rounded-xl">
            <ClipboardList className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              {applications.length === 0 ? 'No Applications Yet' : 'No matching applications'}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              {applications.length === 0 
                ? 'Add universities to start tracking your applications'
                : 'Try changing your filter'}
            </p>
            {applications.length === 0 && (
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Your First Application
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Accordion type="multiple" className="space-y-4">
              {sortedApplications.map((app) => (
                <ApplicationCard 
                  key={app.universityId}
                  app={app}
                  onUpdateStatus={updateApplicationStatus}
                  onUpdateChecklist={updateApplicationChecklist}
                  onUpdateField={updateApplicationField}
                  onRemove={removeApplication}
                />
              ))}
            </Accordion>
          </div>
        )}

        {/* Quick Actions */}
        {applications.length > 0 && (
          <div className="mt-8 p-6 bg-muted/50 rounded-xl">
            <h3 className="font-semibold mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              <Link href="/research">
                <Button variant="outline">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Research Mode
                </Button>
              </Link>
              <Link href="/essay-builder">
                <Button variant="outline">
                  <FileText className="w-4 h-4 mr-2" />
                  Essay Builder
                </Button>
              </Link>
              <Link href="/compare">
                <Button variant="outline">
                  <GraduationCap className="w-4 h-4 mr-2" />
                  Compare Schools
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function ApplicationCard({
  app,
  onUpdateStatus,
  onUpdateChecklist,
  onUpdateField,
  onRemove,
}: {
  app: ApplicationEntry
  onUpdateStatus: (id: string, status: ApplicationStatusType) => void
  onUpdateChecklist: (id: string, checklist: Partial<ApplicationChecklist>) => void
  onUpdateField: (id: string, updates: Partial<ApplicationEntry>) => void
  onRemove: (id: string) => void
}) {
  const statusConfig = STATUS_CONFIG[app.status]
  const StatusIcon = statusConfig.icon
  const completionPercent = getCompletionPercent(app)

  function getCompletionPercent(app: ApplicationEntry): number {
    const items = [
      app.checklist.essays,
      app.checklist.transcripts,
      app.checklist.letters,
      app.checklist.testScores,
    ]
    const completed = items.filter(Boolean).length
    return Math.round((completed / items.length) * 100)
  }

  return (
    <AccordionItem value={app.universityId} className="border rounded-xl overflow-hidden bg-card">
      <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/50">
        <div className="flex items-center justify-between w-full pr-4">
          <div className="flex items-center gap-4">
            <Badge 
              variant="outline" 
              className={cn('capitalize', 
                app.priority === 'reach' ? 'border-orange-300 bg-orange-50 text-orange-700' :
                app.priority === 'match' ? 'border-green-300 bg-green-50 text-green-700' :
                'border-blue-300 bg-blue-50 text-blue-700'
              )}
            >
              {app.priority}
            </Badge>
            <div className="text-left">
              <h3 className="font-semibold">{app.universityName}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={statusConfig.color}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {statusConfig.label}
                </Badge>
                {app.round && (
                  <Badge variant="outline" className="text-xs">
                    {app.round}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:block w-32">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                <span>Progress</span>
                <span>{completionPercent}%</span>
              </div>
              <Progress value={completionPercent} className="h-2" />
            </div>
          </div>
        </div>
      </AccordionTrigger>
      
      <AccordionContent className="px-6 pb-6">
        <div className="grid gap-6 md:grid-cols-2 pt-4 border-t">
          {/* Status & Round */}
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Application Status</Label>
              <Select 
                value={app.status} 
                onValueChange={(v) => onUpdateStatus(app.universityId, v as ApplicationStatusType)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Application Round</Label>
              <Select 
                value={app.round || ''} 
                onValueChange={(v) => onUpdateField(app.universityId, { round: v as ApplicationEntry['round'] })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select round" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ED">Early Decision</SelectItem>
                  <SelectItem value="ED2">Early Decision II</SelectItem>
                  <SelectItem value="EA">Early Action</SelectItem>
                  <SelectItem value="REA">Restrictive Early Action</SelectItem>
                  <SelectItem value="RD">Regular Decision</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs">Priority</Label>
              <Select 
                value={app.priority} 
                onValueChange={(v) => onUpdateField(app.universityId, { priority: v as ApplicationEntry['priority'] })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reach">🎯 Reach</SelectItem>
                  <SelectItem value="match">✅ Match</SelectItem>
                  <SelectItem value="safety">🛡️ Safety</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Checklist */}
          <div>
            <Label className="text-xs mb-3 block">Application Checklist</Label>
            <div className="space-y-2">
              {CHECKLIST_ITEMS.map(({ key, label, icon: Icon }) => (
                <label 
                  key={key}
                  className={cn(
                    'flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors',
                    app.checklist[key] ? 'bg-green-50' : 'hover:bg-muted'
                  )}
                >
                  <Checkbox 
                    checked={app.checklist[key] || false}
                    onCheckedChange={(checked) => 
                      onUpdateChecklist(app.universityId, { [key]: !!checked })
                    }
                  />
                  <Icon className={cn(
                    'w-4 h-4',
                    app.checklist[key] ? 'text-green-600' : 'text-muted-foreground'
                  )} />
                  <span className={cn(
                    'text-sm',
                    app.checklist[key] && 'line-through text-muted-foreground'
                  )}>
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Notes */}
        <div className="mt-6">
          <Label className="text-xs">Notes</Label>
          <Input
            className="mt-1"
            placeholder="Add notes about this application..."
            value={app.notes}
            onChange={(e) => onUpdateField(app.universityId, { notes: e.target.value })}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t">
          <Link href={`/university/${app.universityId}`}>
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4 mr-2" />
              View Details
            </Button>
          </Link>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => onRemove(app.universityId)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Remove
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}
