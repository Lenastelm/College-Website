'use client'

import { useState } from 'react'
import Link from 'next/link'
import { 
  FileText, 
  GraduationCap, 
  Mail, 
  ClipboardCheck,
  Calendar,
  ChevronDown,
  ChevronUp,
  Trash2,
  Plus,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Clock,
  Target
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { useAppStore, type ApplicationStatusType, type ApplicationEntry, type ApplicationDeadline } from '@/store'
import { Search, XCircle, Pause, ThumbsUp } from 'lucide-react'

// Status configuration with all possible statuses
const STATUS_CONFIG: Record<ApplicationStatusType, { label: string; color: string; icon: typeof Clock }> = {
  researching: { label: 'Researching', color: 'bg-purple-100 text-purple-700 border-purple-200', icon: Search },
  not_started: { label: 'Not Started', color: 'bg-slate-100 text-slate-700 border-slate-200', icon: Clock },
  in_progress: { label: 'In Progress', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: AlertCircle },
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-700 border-blue-200', icon: Target },
  accepted: { label: 'Accepted', color: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700 border-red-200', icon: XCircle },
  waitlisted: { label: 'Waitlisted', color: 'bg-orange-100 text-orange-700 border-orange-200', icon: Pause },
  enrolled: { label: 'Enrolled', color: 'bg-green-100 text-green-700 border-green-200', icon: ThumbsUp },
  withdrawn: { label: 'Withdrawn', color: 'bg-gray-100 text-gray-500 border-gray-200', icon: XCircle },
}

// Priority configuration
const PRIORITY_CONFIG = {
  reach: { label: 'Reach', color: 'badge-reach' },
  match: { label: 'Match', color: 'badge-match' },
  safety: { label: 'Safety', color: 'badge-safety' },
}

// Deadline type labels
const DEADLINE_LABELS: Record<ApplicationDeadline['type'], string> = {
  ED: 'Early Decision',
  ED2: 'Early Decision II',
  EA: 'Early Action',
  REA: 'Restrictive EA',
  RD: 'Regular Decision',
  Rolling: 'Rolling',
  Custom: 'Custom',
}

interface ApplicationCardProps {
  application: ApplicationEntry
  isExpanded: boolean
  onToggleExpand: () => void
}

export function ApplicationCard({ application, isExpanded, onToggleExpand }: ApplicationCardProps) {
  const { 
    updateApplicationStatus, 
    updateApplicationChecklist, 
    updateApplicationField,
    addDeadline,
    removeDeadline,
    removeApplication 
  } = useAppStore()
  
  const [showAddDeadline, setShowAddDeadline] = useState(false)
  const [newDeadline, setNewDeadline] = useState<{ type: ApplicationDeadline['type']; date: string }>({
    type: 'RD',
    date: '',
  })

  const statusConfig = STATUS_CONFIG[application.status]
  const StatusIcon = statusConfig.icon
  
  // Calculate completion percentage
  const checklistItems = Object.values(application.checklist)
  const completedItems = checklistItems.filter(Boolean).length
  const totalItems = checklistItems.length
  const completionPercent = Math.round((completedItems / totalItems) * 100)

  // Find nearest deadline
  const now = new Date()
  const upcomingDeadlines = application.deadlines
    .map(d => ({ ...d, dateObj: new Date(d.date) }))
    .filter(d => d.dateObj >= now)
    .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
  
  const nearestDeadline = upcomingDeadlines[0]
  const daysUntilDeadline = nearestDeadline 
    ? Math.ceil((nearestDeadline.dateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null

  const handleAddDeadline = () => {
    if (newDeadline.date) {
      addDeadline(application.universityId, {
        type: newDeadline.type,
        date: newDeadline.date,
      })
      setNewDeadline({ type: 'RD', date: '' })
      setShowAddDeadline(false)
    }
  }

  return (
    <Card className={cn(
      'transition-all duration-300 overflow-hidden',
      isExpanded ? 'ring-2 ring-primary/20' : 'hover:shadow-md'
    )}>
      <CardHeader 
        className="cursor-pointer select-none py-4"
        onClick={onToggleExpand}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Completion Ring */}
            <div className="relative shrink-0">
              <svg className="w-12 h-12 -rotate-90">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-muted/30"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeDasharray={`${completionPercent * 1.256} 125.6`}
                  className={cn(
                    completionPercent === 100 ? 'text-emerald-500' : 
                    completionPercent >= 50 ? 'text-amber-500' : 'text-primary'
                  )}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
                {completionPercent}%
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <Badge className={PRIORITY_CONFIG[application.priority].color}>
                  {PRIORITY_CONFIG[application.priority].label}
                </Badge>
                <Badge className={statusConfig.color}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {statusConfig.label}
                </Badge>
              </div>
              <Link 
                href={`/university/${application.universityId}`}
                className="font-semibold text-lg hover:text-primary truncate block"
                onClick={(e) => e.stopPropagation()}
              >
                {application.universityName}
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Deadline Warning */}
            {daysUntilDeadline !== null && (
              <div className={cn(
                'text-right hidden sm:block',
                daysUntilDeadline <= 7 ? 'text-red-600' : 
                daysUntilDeadline <= 14 ? 'text-amber-600' : 'text-muted-foreground'
              )}>
                <div className="text-xs font-medium">
                  {DEADLINE_LABELS[nearestDeadline.type]}
                </div>
                <div className="text-sm font-bold">
                  {daysUntilDeadline === 0 ? 'Today!' : 
                   daysUntilDeadline === 1 ? 'Tomorrow' :
                   `${daysUntilDeadline} days`}
                </div>
              </div>
            )}
            
            <Button variant="ghost" size="icon" className="shrink-0">
              {isExpanded ? (
                <ChevronUp className="w-5 h-5" />
              ) : (
                <ChevronDown className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      {isExpanded && (
        <CardContent className="pt-0 pb-5 space-y-6 animate-in slide-in-from-top-2 duration-200">
          {/* Quick Actions */}
          <div className="flex flex-wrap gap-2 pb-4 border-b">
            <Select
              value={application.status}
              onValueChange={(value: ApplicationStatusType) => 
                updateApplicationStatus(application.universityId, value)
              }
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={application.priority}
              onValueChange={(value: 'reach' | 'match' | 'safety') => 
                updateApplicationField(application.universityId, { priority: value })
              }
            >
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="reach">🎯 Reach</SelectItem>
                <SelectItem value="match">✅ Match</SelectItem>
                <SelectItem value="safety">🛡️ Safety</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex-1" />

            <Button 
              variant="ghost" 
              size="sm"
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => removeApplication(application.universityId)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Remove
            </Button>
          </div>

          {/* Checklist */}
          <div>
            <h4 className="font-medium mb-3 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" />
              Application Checklist
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <label className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                <Checkbox 
                  checked={application.checklist.essays}
                  onCheckedChange={(checked) => 
                    updateApplicationChecklist(application.universityId, { essays: !!checked })
                  }
                />
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Essays</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                <Checkbox 
                  checked={application.checklist.transcripts}
                  onCheckedChange={(checked) => 
                    updateApplicationChecklist(application.universityId, { transcripts: !!checked })
                  }
                />
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Transcripts</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                <Checkbox 
                  checked={application.checklist.letters}
                  onCheckedChange={(checked) => 
                    updateApplicationChecklist(application.universityId, { letters: !!checked })
                  }
                />
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Letters</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                <Checkbox 
                  checked={application.checklist.testScores}
                  onCheckedChange={(checked) => 
                    updateApplicationChecklist(application.universityId, { testScores: !!checked })
                  }
                />
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 text-muted-foreground text-xs font-bold flex items-center justify-center">SAT</span>
                  <span className="text-sm font-medium">Test Scores</span>
                </div>
              </label>
            </div>
          </div>

          {/* Deadlines */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Deadlines
              </h4>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowAddDeadline(!showAddDeadline)}
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Deadline
              </Button>
            </div>

            {showAddDeadline && (
              <div className="flex flex-wrap gap-2 mb-4 p-3 rounded-lg border bg-muted/30">
                <Select
                  value={newDeadline.type}
                  onValueChange={(value: ApplicationDeadline['type']) => 
                    setNewDeadline(prev => ({ ...prev, type: value }))
                  }
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DEADLINE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="date"
                  value={newDeadline.date}
                  onChange={(e) => setNewDeadline(prev => ({ ...prev, date: e.target.value }))}
                  className="w-[160px]"
                />
                <Button size="sm" onClick={handleAddDeadline}>
                  Add
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowAddDeadline(false)}
                >
                  Cancel
                </Button>
              </div>
            )}

            {application.deadlines.length > 0 ? (
              <div className="space-y-2">
                {application.deadlines
                  .map((d, i) => ({ ...d, index: i, dateObj: new Date(d.date) }))
                  .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())
                  .map((deadline) => {
                    const isPast = deadline.dateObj < now
                    const isUrgent = !isPast && Math.ceil((deadline.dateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) <= 7
                    
                    return (
                      <div 
                        key={deadline.index}
                        className={cn(
                          'flex items-center justify-between gap-3 p-3 rounded-lg border',
                          isPast ? 'bg-muted/50 opacity-60' : 
                          isUrgent ? 'bg-red-50 border-red-200' : 'bg-card'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <Calendar className={cn(
                            'w-4 h-4',
                            isUrgent ? 'text-red-600' : 'text-muted-foreground'
                          )} />
                          <div>
                            <span className="font-medium text-sm">
                              {DEADLINE_LABELS[deadline.type]}
                            </span>
                            <span className="text-muted-foreground text-sm ml-2">
                              {deadline.dateObj.toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-red-600"
                          onClick={() => removeDeadline(application.universityId, deadline.index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )
                  })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                No deadlines added yet
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor={`notes-${application.universityId}`} className="flex items-center gap-2 mb-2">
              Notes
            </Label>
            <textarea
              id={`notes-${application.universityId}`}
              value={application.notes}
              onChange={(e) => updateApplicationField(application.universityId, { notes: e.target.value })}
              placeholder="Add notes about this application..."
              className="w-full min-h-[80px] p-3 rounded-lg border bg-card text-sm resize-y focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>

          {/* Quick Links */}
          <div className="flex gap-2 pt-2 border-t">
            <Link href={`/university/${application.universityId}`}>
              <Button variant="outline" size="sm">
                <ExternalLink className="w-4 h-4 mr-1" />
                View University
              </Button>
            </Link>
          </div>
        </CardContent>
      )}
    </Card>
  )
}

// Skeleton for loading state
export function ApplicationCardSkeleton() {
  return (
    <Card className="animate-pulse">
      <CardHeader className="py-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="flex gap-2">
              <div className="h-5 w-16 bg-muted rounded" />
              <div className="h-5 w-24 bg-muted rounded" />
            </div>
            <div className="h-6 w-48 bg-muted rounded" />
          </div>
        </div>
      </CardHeader>
    </Card>
  )
}
