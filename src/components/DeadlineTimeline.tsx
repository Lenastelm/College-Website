'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { Calendar, AlertTriangle, Clock, CheckCircle } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ApplicationEntry } from '@/store'

interface DeadlineTimelineProps {
  applications: ApplicationEntry[]
}

interface TimelineDeadline {
  universityId: string
  universityName: string
  type: string
  date: Date
  priority: 'reach' | 'match' | 'safety'
  status: string
}

const DEADLINE_LABELS: Record<string, string> = {
  ED: 'ED',
  ED2: 'ED2',
  EA: 'EA',
  REA: 'REA',
  RD: 'RD',
  Rolling: 'Rolling',
  scholarship: 'Scholarship',
  other: 'Other',
}

const PRIORITY_COLORS = {
  reach: 'border-l-orange-500',
  match: 'border-l-green-500',
  safety: 'border-l-blue-500',
}

export function DeadlineTimeline({ applications }: DeadlineTimelineProps) {
  // Flatten all deadlines into a single sorted list
  const allDeadlines = useMemo(() => {
    const deadlines: TimelineDeadline[] = []
    
    applications.forEach(app => {
      app.deadlines.forEach(deadline => {
        deadlines.push({
          universityId: app.universityId,
          universityName: app.universityName,
          type: deadline.type,
          date: new Date(deadline.date),
          priority: app.priority,
          status: app.status,
        })
      })
    })

    return deadlines.sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [applications])

  // Group deadlines by month
  const groupedByMonth = useMemo(() => {
    const groups: { [key: string]: TimelineDeadline[] } = {}
    
    allDeadlines.forEach(deadline => {
      const monthKey = deadline.date.toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
      })
      
      if (!groups[monthKey]) {
        groups[monthKey] = []
      }
      groups[monthKey].push(deadline)
    })
    
    return groups
  }, [allDeadlines])

  const now = new Date()
  now.setHours(0, 0, 0, 0)

  // Calculate stats
  const stats = useMemo(() => {
    const upcoming = allDeadlines.filter(d => d.date >= now)
    const urgent = upcoming.filter(d => {
      const days = Math.ceil((d.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return days <= 7
    })
    const thisMonth = upcoming.filter(d => {
      const days = Math.ceil((d.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return days <= 30
    })
    
    return {
      total: allDeadlines.length,
      upcoming: upcoming.length,
      urgent: urgent.length,
      thisMonth: thisMonth.length,
    }
  }, [allDeadlines, now])

  if (allDeadlines.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-12 text-center">
          <Calendar className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="font-semibold text-lg mb-2">No Deadlines Yet</h3>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Add deadlines to your tracked applications to see them here in a timeline view.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-slate-700">{stats.total}</div>
            <div className="text-xs text-slate-600">Total Deadlines</div>
          </CardContent>
        </Card>
        <Card className={cn(
          "bg-gradient-to-br border",
          stats.urgent > 0 
            ? "from-red-50 to-red-100 border-red-200" 
            : "from-slate-50 to-slate-100 border-slate-200"
        )}>
          <CardContent className="p-4 text-center">
            <div className={cn(
              "text-2xl font-bold flex items-center justify-center gap-1",
              stats.urgent > 0 ? "text-red-600" : "text-slate-700"
            )}>
              {stats.urgent > 0 && <AlertTriangle className="w-5 h-5" />}
              {stats.urgent}
            </div>
            <div className={cn(
              "text-xs",
              stats.urgent > 0 ? "text-red-600" : "text-slate-600"
            )}>This Week</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-amber-700">{stats.thisMonth}</div>
            <div className="text-xs text-amber-600">This Month</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold text-emerald-700">{stats.upcoming}</div>
            <div className="text-xs text-emerald-600">Upcoming</div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Deadline Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[19px] top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary/50 via-primary/30 to-transparent" />

            {Object.entries(groupedByMonth).map(([month, deadlines], monthIndex) => (
              <div key={month} className="relative mb-8 last:mb-0">
                {/* Month header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm z-10">
                    {deadlines[0].date.toLocaleDateString('en-US', { month: 'short' }).slice(0, 3)}
                  </div>
                  <h3 className="font-semibold text-lg">{month}</h3>
                </div>

                {/* Deadlines in this month */}
                <div className="ml-12 space-y-3">
                  {deadlines.map((deadline, index) => {
                    const isPast = deadline.date < now
                    const isToday = deadline.date.toDateString() === now.toDateString()
                    const daysUntil = Math.ceil((deadline.date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                    const isUrgent = !isPast && daysUntil <= 7

                    return (
                      <div
                        key={`${deadline.universityId}-${deadline.type}-${index}`}
                        className={cn(
                          'relative p-4 rounded-lg border-l-4 transition-all',
                          PRIORITY_COLORS[deadline.priority],
                          isPast 
                            ? 'bg-muted/30 opacity-60' 
                            : isUrgent 
                            ? 'bg-red-50/50 shadow-sm' 
                            : 'bg-card hover:shadow-sm'
                        )}
                      >
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <Badge variant="outline" className="text-xs">
                                {DEADLINE_LABELS[deadline.type] || deadline.type}
                              </Badge>
                              {isToday && (
                                <Badge className="bg-red-500 text-white text-xs animate-pulse">
                                  TODAY
                                </Badge>
                              )}
                              {isUrgent && !isToday && (
                                <Badge className="bg-amber-500 text-white text-xs">
                                  {daysUntil} days left
                                </Badge>
                              )}
                              {isPast && (
                                <Badge variant="secondary" className="text-xs">
                                  Passed
                                </Badge>
                              )}
                            </div>
                            <Link
                              href={`/university/${deadline.universityId}`}
                              className="font-medium hover:text-primary transition-colors block truncate"
                            >
                              {deadline.universityName}
                            </Link>
                          </div>
                          
                          <div className={cn(
                            'text-right shrink-0',
                            isToday ? 'text-red-600 font-bold' :
                            isUrgent ? 'text-amber-600' :
                            isPast ? 'text-muted-foreground' :
                            'text-foreground'
                          )}>
                            <div className="flex items-center gap-1 justify-end">
                              {isPast ? (
                                <CheckCircle className="w-4 h-4" />
                              ) : isUrgent ? (
                                <Clock className="w-4 h-4" />
                              ) : null}
                              <span className="font-medium">
                                {deadline.date.toLocaleDateString('en-US', {
                                  weekday: 'short',
                                  month: 'short',
                                  day: 'numeric',
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
