'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Bookmark, Plus, ArrowLeft, Trash2, ClipboardList } from 'lucide-react'
import { Header } from '@/components/Header'
import { UniversityCard, UniversityCardSkeleton } from '@/components/UniversityCard'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'

export default function SavedPage() {
  const { savedUniversities, profile, unsaveUniversity, applications, addApplication } = useAppStore()
  const [universities, setUniversities] = useState<Array<{
    university: University
    score: ScoreBreakdown
  }>>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    async function fetchUniversities() {
      if (savedUniversities.length === 0) {
        setUniversities([])
        return
      }

      setIsLoading(true)
      try {
        const params = new URLSearchParams()
        if (profile?.gpa) params.set('gpa', profile.gpa.toString())
        if (profile?.satScore) params.set('satScore', profile.satScore.toString())
        if (profile?.actScore) params.set('actScore', profile.actScore.toString())
        if (profile?.budget) params.set('budgetMax', profile.budget.toString())

        const response = await fetch(`/api/compare?${params.toString()}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ universityIds: savedUniversities }),
        })

        if (response.ok) {
          const data = await response.json()
          setUniversities(data.universities)
        }
      } catch (error) {
        console.error('Failed to fetch universities:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchUniversities()
  }, [savedUniversities, profile])

  const handleClearAll = () => {
    savedUniversities.forEach((id) => unsaveUniversity(id))
  }

  const handleAddAllToTracker = () => {
    universities.forEach(({ university }) => {
      if (!applications.some(a => a.universityId === university.id)) {
        // Determine priority based on acceptance rate
        let priority: 'reach' | 'match' | 'safety' = 'match'
        if (university.acceptanceRate) {
          if (university.acceptanceRate < 0.2) priority = 'reach'
          else if (university.acceptanceRate > 0.5) priority = 'safety'
        }
        addApplication(university.id, university.name, priority)
      }
    })
  }

  const untrackedCount = universities.filter(
    ({ university }) => !applications.some(a => a.universityId === university.id)
  ).length

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container py-6">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Search
            </Button>
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                <Bookmark className="w-8 h-8" />
                Saved Universities
              </h1>
              <p className="text-muted-foreground mt-1">
                Your saved universities for later review
              </p>
            </div>
            {savedUniversities.length > 0 && (
              <div className="flex items-center gap-2">
                {untrackedCount > 0 && (
                  <Button variant="default" size="sm" onClick={handleAddAllToTracker}>
                    <ClipboardList className="w-4 h-4 mr-2" />
                    Add All to Tracker ({untrackedCount})
                  </Button>
                )}
                <Link href="/tracker">
                  <Button variant="outline" size="sm">
                    <ClipboardList className="w-4 h-4 mr-2" />
                    View Tracker
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={handleClearAll}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              </div>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <UniversityCardSkeleton key={i} />
            ))}
          </div>
        ) : savedUniversities.length === 0 ? (
          <div className="text-center py-16 border rounded-lg bg-muted/30">
            <Bookmark className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Saved Universities</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Save universities you&apos;re interested in by clicking the "Save" button
              on any university card.
            </p>
            <Link href="/">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Find Universities
              </Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {universities.map(({ university, score }) => (
                <UniversityCard
                  key={university.id}
                  university={university}
                  score={score}
                  showScore
                />
              ))}
            </div>
            
            {savedUniversities.length >= 2 && (
              <div className="mt-8 text-center">
                <Link href="/compare">
                  <Button>
                    Compare Saved Universities
                  </Button>
                </Link>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
