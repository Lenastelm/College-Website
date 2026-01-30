'use client'

import { useState, useEffect } from 'react'
import { useCoreStory } from '@/store'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { University, UniversityThemeHooks } from '@/types'

interface Props {
  university: University
  className?: string
}

export function UniversityThemeMatch({ university, className }: Props) {
  const coreStory = useCoreStory()
  const [themeHooks, setThemeHooks] = useState<UniversityThemeHooks | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  
  // Generate theme hooks when university or core story changes
  useEffect(() => {
    if (coreStory && university) {
      generateThemeHooks()
    }
  }, [university.id, coreStory?.theme])
  
  const generateThemeHooks = async () => {
    if (!coreStory) return
    
    setIsLoading(true)
    try {
      // Try to generate theme-specific hooks
      // For now, generate locally based on university data
      const hooks = generateLocalHooks()
      setThemeHooks(hooks)
    } catch (error) {
      console.error('Error generating theme hooks:', error)
    } finally {
      setIsLoading(false)
    }
  }
  
  const generateLocalHooks = (): UniversityThemeHooks => {
    if (!coreStory) {
      return {
        universityId: university.id,
        universityName: university.name,
        programHooks: { courses: [], professors: [], labs: [], clubs: [], internships: [] },
        howItSupportsTheme: '',
        whySchoolAngles: []
      }
    }
    
    // Generate course hooks based on major
    const courses: string[] = []
    const clubs: string[] = []
    const internships: string[] = []
    
    if (university.programs?.length) {
      // Match programs to user's majors
      const matchingPrograms = university.programs.filter(p => 
        coreStory.majors.some(m => 
          p.toLowerCase().includes(m.toLowerCase()) || 
          m.toLowerCase().includes(p.toLowerCase())
        )
      )
      
      if (matchingPrograms.length > 0) {
        courses.push(`${matchingPrograms[0]} program curriculum`)
        courses.push(`Advanced ${matchingPrograms[0]} seminar`)
      }
    }
    
    // Generate club suggestions based on pillars
    coreStory.pillars.forEach(pillar => {
      if (pillar.name.toLowerCase().includes('leader')) {
        clubs.push('Student Government', 'Leadership Council')
      }
      if (pillar.name.toLowerCase().includes('commun')) {
        clubs.push('Community Service Organization', 'Volunteer Network')
      }
      if (pillar.name.toLowerCase().includes('creat') || pillar.name.toLowerCase().includes('innov')) {
        clubs.push('Entrepreneurship Club', 'Innovation Lab')
      }
    })
    
    // Location-based internship opportunities
    if (university.campusType === 'urban' || university.region) {
      internships.push(`${university.city} area internships`)
      if (coreStory.majors[0]) {
        internships.push(`${coreStory.majors[0]} internships in ${university.state}`)
      }
    }
    
    // Generate "how it supports theme" statement
    const themeMatch = `${university.name}'s emphasis on ${university.programs?.[0] || 'academic excellence'} aligns with your "${coreStory.theme}" theme. `
    const locationMatch = university.campusType === 'urban' 
      ? `The urban campus provides access to industry connections for ${coreStory.majors[0] || 'your field'}.`
      : `The ${university.campusType || 'campus'} environment fosters deep focus and community building.`
    
    const howItSupportsTheme = themeMatch + locationMatch
    
    // Generate Why School angles
    const whySchoolAngles = coreStory.pillars.slice(0, 3).map((pillar, idx) => ({
      angle: `Connect ${pillar.name} to specific ${university.name} resources`,
      pillarConnection: pillar.name,
      specificEvidence: [
        `Reference ${pillar.name.toLowerCase()} in your ${university.name} essay`,
        `Find specific ${university.name} programs that support ${pillar.name.toLowerCase()}`
      ]
    }))
    
    return {
      universityId: university.id,
      universityName: university.name,
      programHooks: {
        courses: courses.slice(0, 3),
        professors: [],
        labs: [],
        clubs: Array.from(new Set(clubs)).slice(0, 3),
        internships: internships.slice(0, 2)
      },
      howItSupportsTheme,
      whySchoolAngles
    }
  }
  
  if (!coreStory) {
    return (
      <Card className={`border-dashed border-gray-300 bg-white ${className}`}>
        <CardContent className="py-6 text-center">
          <p className="text-gray-500 text-sm">
            Complete your Core Story to see how this school matches your theme
          </p>
          <Button 
            size="sm" 
            variant="outline" 
            className="mt-2"
            onClick={() => window.location.href = '/story-builder'}
          >
            Build Core Story
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  return (
    <Card className={`bg-gradient-to-br from-violet-50 to-purple-50 border-violet-200 shadow-sm ${className}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            🎯 Theme Match
          </CardTitle>
          <Button 
            size="sm" 
            variant="ghost"
            onClick={generateThemeHooks}
            disabled={isLoading}
          >
            {isLoading ? '...' : '🔄'}
          </Button>
        </div>
        <CardDescription>
          How {university.name} supports your story
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Your Theme */}
        <div className="p-3 bg-emerald-900/20 rounded-lg border border-emerald-500/30">
          <p className="text-xs text-gray-500 mb-1">Your Theme</p>
          <p className="text-violet-600 font-medium">{coreStory.theme}</p>
        </div>
        
        {/* How It Supports */}
        {themeHooks?.howItSupportsTheme && (
          <div>
            <h4 className="text-sm font-medium text-gray-500 mb-2">How This School Supports You</h4>
            <p className="text-sm text-gray-600">{themeHooks.howItSupportsTheme}</p>
          </div>
        )}
        
        {/* Program Hooks */}
        {themeHooks?.programHooks && (
          <div className="space-y-3">
            {themeHooks.programHooks.courses.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-gray-500 mb-1">📚 Relevant Courses</h4>
                <div className="flex flex-wrap gap-1">
                  {themeHooks.programHooks.courses.map((course, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {course}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {themeHooks.programHooks.clubs.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-gray-500 mb-1">🏛️ Related Clubs</h4>
                <div className="flex flex-wrap gap-1">
                  {themeHooks.programHooks.clubs.map((club, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {club}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            
            {themeHooks.programHooks.internships.length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-gray-500 mb-1">💼 Internship Access</h4>
                <div className="flex flex-wrap gap-1">
                  {themeHooks.programHooks.internships.map((intern, i) => (
                    <Badge key={i} variant="outline" className="text-xs">
                      {intern}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Why School Angles */}
        {themeHooks?.whySchoolAngles && themeHooks.whySchoolAngles.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-gray-500 mb-2">Why {university.name} Angles</h4>
            <div className="space-y-2">
              {themeHooks.whySchoolAngles.map((angle, idx) => {
                const pillar = coreStory.pillars.find(p => p.name === angle.pillarConnection)
                return (
                  <div 
                    key={idx}
                    className="p-2 rounded-lg bg-white border border-gray-200 border-l-4 shadow-sm"
                    style={{ borderColor: pillar?.color || '#666' }}
                  >
                    <p className="text-sm text-gray-600">{angle.angle}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Connects to: <span style={{ color: pillar?.color }}>{angle.pillarConnection}</span>
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        )}
        
        {/* Action Button */}
        <Button 
          className="w-full bg-gradient-to-r from-purple-600 to-indigo-600"
          onClick={() => {
            // Open essay editor with this school pre-selected
            window.location.href = `/essay-editor?university=${university.id}`
          }}
        >
          ✍️ Write Why {university.name.split(' ')[0]} Essay
        </Button>
      </CardContent>
    </Card>
  )
}
