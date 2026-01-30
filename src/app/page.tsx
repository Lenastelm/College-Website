'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, Sparkles, AlertCircle, SlidersHorizontal, X, Zap, CheckCircle2, RotateCcw } from 'lucide-react'
import { Header } from '@/components/Header'
import { FilterPanel } from '@/components/FilterPanel'
import { UniversityCard, UniversityCardSkeleton } from '@/components/UniversityCard'
import { AIResults } from '@/components/AIResults'
import VibeQuiz from '@/components/VibeQuiz'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAppStore } from '@/store'
import type { SearchFilters } from '@/lib/validators'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'
import { debounce } from '@/lib/utils'

interface SearchResponse {
  universities: Array<{ university: University; score: ScoreBreakdown }>
  total: number
  page: number
  totalPages: number
  hasMore: boolean
}

export default function HomePage() {
  const searchParams = useSearchParams()
  const { 
    filters, 
    updateFilters, 
    resetFilters, 
    profile,
    vibeProfile,
    hasCompletedVibeQuiz,
    resetVibeQuiz,
    showVibeQuiz,
    setShowVibeQuiz,
    dealBreakers,
  } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [results, setResults] = useState<SearchResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('search')
  const [showMobileFilters, setShowMobileFilters] = useState(false)

  // Open quiz if ?quiz=true query param is present
  useEffect(() => {
    if (searchParams.get('quiz') === 'true') {
      setShowVibeQuiz(true)
    }
  }, [searchParams, setShowVibeQuiz])

  // Handle quiz completion - VibeQuiz now handles profile setting internally
  const handleQuizComplete = () => {
    setShowVibeQuiz(false)
  }

  // Reset quiz and filters
  const handleResetQuiz = () => {
    resetVibeQuiz()
    resetFilters()
  }

  const fetchUniversities = useCallback(async (
    currentFilters: SearchFilters, 
    query: string,
    currentVibeProfile: typeof vibeProfile,
    currentDealBreakers: typeof dealBreakers
  ) => {
    setIsLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams()
      
      if (query) params.set('query', query)
      if (currentFilters.states?.length) params.set('states', currentFilters.states.join(','))
      if (currentFilters.regions?.length) params.set('regions', currentFilters.regions.join(','))
      if (currentFilters.climate) params.set('climate', currentFilters.climate)
      if (currentFilters.budgetMax) params.set('budgetMax', currentFilters.budgetMax.toString())
      if (currentFilters.acceptanceRateMin) params.set('acceptanceRateMin', currentFilters.acceptanceRateMin.toString())
      if (currentFilters.acceptanceRateMax) params.set('acceptanceRateMax', currentFilters.acceptanceRateMax.toString())
      if (currentFilters.sizeCategory) params.set('sizeCategory', currentFilters.sizeCategory)
      if (currentFilters.campusType) params.set('campusType', currentFilters.campusType)
      if (currentFilters.institutionType) params.set('institutionType', currentFilters.institutionType)
      if (currentFilters.programs?.length) params.set('programs', currentFilters.programs.join(','))
      if (currentFilters.gpa) params.set('gpa', currentFilters.gpa.toString())
      if (currentFilters.satScore) params.set('satScore', currentFilters.satScore.toString())
      if (currentFilters.actScore) params.set('actScore', currentFilters.actScore.toString())
      if (currentFilters.sortBy) params.set('sortBy', currentFilters.sortBy)
      if (currentFilters.sortOrder) params.set('sortOrder', currentFilters.sortOrder)
      if (currentFilters.page) params.set('page', currentFilters.page.toString())
      if (currentFilters.limit) params.set('limit', currentFilters.limit.toString())
      if (currentFilters.priorities) params.set('priorities', JSON.stringify(currentFilters.priorities))
      
      // Add vibe profile for personalized scoring
      if (currentVibeProfile) {
        params.set('vibeProfile', JSON.stringify(currentVibeProfile))
      }
      
      // Add deal breakers
      if (currentDealBreakers && Object.values(currentDealBreakers).some(v => v)) {
        params.set('dealBreakers', JSON.stringify(currentDealBreakers))
      }

      const response = await fetch(`/api/search?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error('Failed to fetch universities')
      }

      const data = await response.json()
      setResults(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((
      currentFilters: SearchFilters, 
      query: string,
      vibe: typeof vibeProfile,
      breaks: typeof dealBreakers
    ) => {
      fetchUniversities(currentFilters, query, vibe, breaks)
    }, 300),
    [fetchUniversities]
  )

  // Initial load and filter changes (including when vibe quiz is completed or deal breakers change)
  useEffect(() => {
    debouncedSearch(filters, searchQuery, vibeProfile, dealBreakers)
  }, [filters, searchQuery, debouncedSearch, vibeProfile, dealBreakers])

  const handleFiltersChange = (newFilters: SearchFilters) => {
    updateFilters({ ...newFilters, page: 1 })
  }

  const handleReset = () => {
    resetFilters()
    setSearchQuery('')
  }

  const handleLoadMore = () => {
    if (results?.hasMore) {
      updateFilters({ page: (filters.page ?? 1) + 1 })
    }
  }

  const handleGetAIRecommendations = async () => {
    try {
      const response = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': useAppStore.getState().sessionId,
        },
        body: JSON.stringify({
          criteria: filters,
          profile,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to get AI recommendations')
      }

      return response.json()
    } catch (err) {
      console.error('AI Recommendations error:', err)
      throw err
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1 container py-6">
        {/* Vibe Quiz CTA */}
        {!hasCompletedVibeQuiz ? (
          <div className="mb-8 relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 p-6 text-white shadow-xl">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-pink-400/20 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
            
            <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h2 className="text-xl font-bold">Find Your Perfect Match in 30 Seconds</h2>
                </div>
                <p className="text-white/80 max-w-lg">
                  Answer a few quick questions about your ideal campus vibe, and we'll personalize your search with smart filters and priority weights.
                </p>
              </div>
              <Button
                onClick={() => setShowVibeQuiz(true)}
                className="shrink-0 bg-white text-violet-700 hover:bg-white/90 font-semibold px-6 py-5 text-base shadow-lg hover:shadow-xl transition-all"
              >
                <Zap className="w-5 h-5 mr-2" />
                Take the Vibe Quiz
              </Button>
            </div>
          </div>
        ) : (
          <div className="mb-6 flex items-center justify-between p-4 rounded-xl bg-violet-50 border border-violet-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <p className="font-medium text-violet-900">Your vibe preferences are active!</p>
                <p className="text-sm text-violet-600">
                  Results are personalized based on your quiz answers.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowVibeQuiz(true)}
                className="border-violet-300 text-violet-700 hover:bg-violet-100"
              >
                <RotateCcw className="w-4 h-4 mr-1" />
                Retake Quiz
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetQuiz}
                className="text-violet-600 hover:bg-violet-100"
              >
                Clear
              </Button>
            </div>
          </div>
        )}

        {/* Page Header */}
        <div className="mb-6 space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Find Your University</h1>
          <p className="text-muted-foreground">
            Discover the perfect university match based on your criteria
          </p>
        </div>

        {/* Search Bar */}
        <div className="flex gap-2 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, city, or state..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          <Button
            variant="outline"
            className="md:hidden"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
          >
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>

        <div className="flex gap-6">
          {/* Desktop Filters */}
          <aside className="hidden md:block w-80 shrink-0">
            <FilterPanel
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onReset={handleReset}
            />
          </aside>

          {/* Mobile Filters */}
          {showMobileFilters && (
            <div className="fixed inset-0 z-50 bg-background md:hidden">
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between p-4 border-b">
                  <h2 className="font-semibold">Filters</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowMobileFilters(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                  <FilterPanel
                    filters={filters}
                    onFiltersChange={handleFiltersChange}
                    onReset={handleReset}
                  />
                </div>
                <div className="p-4 border-t">
                  <Button
                    className="w-full"
                    onClick={() => setShowMobileFilters(false)}
                  >
                    Show {results?.total ?? 0} Results
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          <div className="flex-1 min-w-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <TabsList>
                  <TabsTrigger value="search" className="gap-2">
                    <Search className="w-4 h-4" />
                    Search Results
                  </TabsTrigger>
                  <TabsTrigger value="ai" className="gap-2">
                    <Sparkles className="w-4 h-4" />
                    AI Match
                  </TabsTrigger>
                </TabsList>

                {results && (
                  <Badge variant="secondary" className="hidden sm:flex">
                    {results.total.toLocaleString()} universities found
                  </Badge>
                )}
              </div>

              <TabsContent value="search" className="space-y-4">
                {error && (
                  <div className="flex items-center gap-2 p-4 text-sm text-destructive bg-destructive/10 rounded-lg">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                  </div>
                )}

                {isLoading && !results ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    {[...Array(6)].map((_, i) => (
                      <UniversityCardSkeleton key={i} />
                    ))}
                  </div>
                ) : results?.universities.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">
                      No universities found matching your criteria.
                    </p>
                    <Button variant="link" onClick={handleReset}>
                      Clear filters
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      {results?.universities.map(({ university, score }, index) => (
                        <div
                          key={university.id}
                          className="animate-in"
                          style={{ animationDelay: `${index * 50}ms` }}
                        >
                          <UniversityCard
                            university={university}
                            score={score}
                            showScore
                          />
                        </div>
                      ))}
                    </div>

                    {results?.hasMore && (
                      <div className="flex justify-center pt-4">
                        <Button
                          variant="outline"
                          onClick={handleLoadMore}
                          disabled={isLoading}
                        >
                          {isLoading ? 'Loading...' : 'Load More'}
                        </Button>
                      </div>
                    )}
                  </>
                )}
              </TabsContent>

              <TabsContent value="ai">
                <AIResults
                  filters={filters}
                  onGetRecommendations={handleGetAIRecommendations}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6">
        <div className="container text-center text-sm text-muted-foreground">
          <p>
            Data from{' '}
            <a
              href="https://collegescorecard.ed.gov/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              College Scorecard
            </a>{' '}
            and{' '}
            <a
              href="https://openweathermap.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              OpenWeather
            </a>
            .
          </p>
          <p className="mt-1 text-xs">
            Disclaimer: Data is approximate and for informational purposes only.
            Always verify with official sources.
          </p>
        </div>
      </footer>

      {/* Vibe Quiz Modal */}
      {showVibeQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-auto bg-background rounded-2xl shadow-2xl">
            <VibeQuiz
              onComplete={handleQuizComplete}
              onClose={() => setShowVibeQuiz(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
