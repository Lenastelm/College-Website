'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Scale, Plus, ArrowLeft, Trophy, Lightbulb, TrendingUp, DollarSign, GraduationCap, MapPin, Users, Thermometer, X } from 'lucide-react'
import { Header } from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAppStore } from '@/store'
import { cn, formatCurrency, formatPercent } from '@/lib/utils'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'

interface CompareData {
  university: University
  score: ScoreBreakdown
}

interface CategoryComparison {
  id: string
  label: string
  icon: React.ElementType
  getValue: (u: University) => string | number | null
  getNumericValue: (u: University) => number
  higherIsBetter: boolean
}

const CATEGORIES: CategoryComparison[] = [
  {
    id: 'cost',
    label: 'Net Cost',
    icon: DollarSign,
    getValue: (u) => u.avgNetPrice ? formatCurrency(u.avgNetPrice) : 'N/A',
    getNumericValue: (u) => u.avgNetPrice ?? 100000,
    higherIsBetter: false,
  },
  {
    id: 'acceptance',
    label: 'Acceptance Rate',
    icon: GraduationCap,
    getValue: (u) => formatPercent(u.acceptanceRate),
    getNumericValue: (u) => u.acceptanceRate ?? 0,
    higherIsBetter: true,
  },
  {
    id: 'graduation',
    label: 'Graduation Rate',
    icon: TrendingUp,
    getValue: (u) => formatPercent(u.graduationRate6yr),
    getNumericValue: (u) => u.graduationRate6yr ?? 0,
    higherIsBetter: true,
  },
  {
    id: 'salary',
    label: 'Median Salary (10yr)',
    icon: DollarSign,
    getValue: (u) => u.medianEarnings10yr ? formatCurrency(u.medianEarnings10yr) : 'N/A',
    getNumericValue: (u) => u.medianEarnings10yr ?? 0,
    higherIsBetter: true,
  },
  {
    id: 'size',
    label: 'Student Body',
    icon: Users,
    getValue: (u) => u.undergradSize?.toLocaleString() ?? 'N/A',
    getNumericValue: (u) => u.undergradSize ?? 0,
    higherIsBetter: false, // neutral
  },
  {
    id: 'location',
    label: 'Location',
    icon: MapPin,
    getValue: (u) => `${u.city}, ${u.state}`,
    getNumericValue: () => 0,
    higherIsBetter: false,
  },
]

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare, profile } = useAppStore()
  const [universities, setUniversities] = useState<CompareData[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    async function fetchUniversities() {
      if (compareList.length === 0) {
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
          body: JSON.stringify({ universityIds: compareList }),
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
  }, [compareList, profile])

  const getWinner = (category: CategoryComparison): number | null => {
    if (universities.length < 2 || category.id === 'location' || category.id === 'size') return null
    
    let bestIdx = 0
    let bestValue = category.getNumericValue(universities[0].university)
    
    universities.forEach((u, i) => {
      const value = category.getNumericValue(u.university)
      if (category.higherIsBetter) {
        if (value > bestValue) {
          bestValue = value
          bestIdx = i
        }
      } else {
        if (value < bestValue && value > 0) {
          bestValue = value
          bestIdx = i
        }
      }
    })
    
    return bestIdx
  }

  const generateConsultantAdvice = (): { ifYouCareAbout: string; choose: string; reason: string }[] => {
    if (universities.length < 2) return []
    
    const advice: { ifYouCareAbout: string; choose: string; reason: string }[] = []
    
    // Find best for cost
    const lowestCost = universities.reduce((prev, curr) => 
      (curr.university.avgNetPrice ?? 100000) < (prev.university.avgNetPrice ?? 100000) ? curr : prev
    )
    advice.push({
      ifYouCareAbout: 'Affordability',
      choose: lowestCost.university.name,
      reason: `Lowest net cost at ${formatCurrency(lowestCost.university.avgNetPrice)}`
    })
    
    // Find best for outcomes
    const bestOutcomes = universities.reduce((prev, curr) => 
      (curr.university.medianEarnings10yr ?? 0) > (prev.university.medianEarnings10yr ?? 0) ? curr : prev
    )
    advice.push({
      ifYouCareAbout: 'Career Outcomes',
      choose: bestOutcomes.university.name,
      reason: `Highest median salary at ${formatCurrency(bestOutcomes.university.medianEarnings10yr)}`
    })
    
    // Find best acceptance chances
    const bestChances = universities.reduce((prev, curr) => 
      (curr.university.acceptanceRate ?? 0) > (prev.university.acceptanceRate ?? 0) ? curr : prev
    )
    advice.push({
      ifYouCareAbout: 'Higher Acceptance Chances',
      choose: bestChances.university.name,
      reason: `Highest acceptance rate at ${formatPercent(bestChances.university.acceptanceRate)}`
    })
    
    // Find best for graduation
    const bestGradRate = universities.reduce((prev, curr) => 
      (curr.university.graduationRate6yr ?? 0) > (prev.university.graduationRate6yr ?? 0) ? curr : prev
    )
    advice.push({
      ifYouCareAbout: 'Graduation Success',
      choose: bestGradRate.university.name,
      reason: `Highest 6-year graduation rate at ${formatPercent(bestGradRate.university.graduationRate6yr)}`
    })
    
    return advice
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-blue-50/50 to-background">
      <Header />

      <main className="flex-1 container py-6">
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Search
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
              <Scale className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Compare Like a Consultant</h1>
          </div>
          <p className="text-muted-foreground">
            Side-by-side comparison with winner highlights and personalized advice
          </p>
        </div>

        {isLoading ? (
          <div className="animate-pulse">
            <div className="h-96 bg-muted rounded-lg" />
          </div>
        ) : compareList.length === 0 ? (
          <div className="text-center py-16 border rounded-lg bg-muted/30">
            <Scale className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Universities to Compare</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Add universities to your compare list by clicking the &quot;Compare&quot; button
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
          <Tabs defaultValue="table" className="space-y-6">
            <TabsList>
              <TabsTrigger value="table">📊 Comparison Table</TabsTrigger>
              <TabsTrigger value="advice">💡 Consultant Advice</TabsTrigger>
              <TabsTrigger value="visual">📈 Visual Compare</TabsTrigger>
            </TabsList>

            <TabsContent value="table">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <th className="text-left p-4 bg-muted/50 rounded-tl-lg">Category</th>
                      {universities.map((u, i) => (
                        <th key={u.university.id} className={cn(
                          'p-4 bg-muted/50 min-w-[200px]',
                          i === universities.length - 1 && 'rounded-tr-lg'
                        )}>
                          <div className="flex flex-col items-center gap-2">
                            <Badge variant={u.score.matchCategory} className="capitalize">
                              {u.score.matchCategory}
                            </Badge>
                            <span className="font-semibold text-center">{u.university.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {u.university.city}, {u.university.state}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs text-muted-foreground hover:text-destructive"
                              onClick={() => removeFromCompare(u.university.id)}
                            >
                              <X className="w-3 h-3 mr-1" />
                              Remove
                            </Button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* Match Score Row */}
                    <tr className="border-t bg-gradient-to-r from-violet-50 to-purple-50">
                      <td className="p-4 font-medium">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-violet-500" />
                          Match Score
                        </div>
                      </td>
                      {universities.map((u) => {
                        const isHighest = universities.every(
                          other => u.score.total >= other.score.total
                        )
                        return (
                          <td key={u.university.id} className="p-4 text-center">
                            <div className={cn(
                              'inline-flex items-center justify-center w-14 h-14 rounded-full text-lg font-bold',
                              isHighest 
                                ? 'bg-gradient-to-br from-violet-500 to-purple-600 text-white' 
                                : 'bg-muted'
                            )}>
                              {u.score.total}
                            </div>
                            {isHighest && universities.length > 1 && (
                              <p className="text-xs text-violet-600 mt-1">Best Match</p>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                    
                    {/* Category Rows */}
                    {CATEGORIES.map((category) => {
                      const winner = getWinner(category)
                      const Icon = category.icon
                      return (
                        <tr key={category.id} className="border-t hover:bg-muted/30">
                          <td className="p-4 font-medium">
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4 text-muted-foreground" />
                              {category.label}
                            </div>
                          </td>
                          {universities.map((u, i) => (
                            <td key={u.university.id} className={cn(
                              'p-4 text-center',
                              winner === i && 'bg-green-50'
                            )}>
                              <span className={cn(
                                'font-medium',
                                winner === i && 'text-green-700'
                              )}>
                                {category.getValue(u.university)}
                              </span>
                              {winner === i && (
                                <span className="block text-xs text-green-600 mt-1">
                                  ✓ Best
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      )
                    })}

                    {/* Climate Row */}
                    <tr className="border-t hover:bg-muted/30">
                      <td className="p-4 font-medium">
                        <div className="flex items-center gap-2">
                          <Thermometer className="w-4 h-4 text-muted-foreground" />
                          Climate
                        </div>
                      </td>
                      {universities.map((u) => (
                        <td key={u.university.id} className="p-4 text-center">
                          <Badge variant="outline" className="capitalize">
                            {u.university.climateTag === 'warm' ? '☀️' : 
                             u.university.climateTag === 'cold' ? '❄️' : '🌤️'}{' '}
                            {u.university.climateTag || 'Unknown'}
                          </Badge>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {universities.length > 0 && universities.length < 5 && (
                <div className="mt-6 text-center">
                  <Link href="/">
                    <Button variant="outline">
                      <Plus className="w-4 h-4 mr-2" />
                      Add More ({5 - universities.length} slots left)
                    </Button>
                  </Link>
                </div>
              )}
            </TabsContent>

            <TabsContent value="advice">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-amber-500" />
                    If You Care Most About...
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    {generateConsultantAdvice().map((advice, i) => (
                      <div 
                        key={i} 
                        className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100"
                      >
                        <p className="text-sm text-amber-700 mb-2">
                          If you care most about <strong>{advice.ifYouCareAbout}</strong>...
                        </p>
                        <p className="text-lg font-bold text-amber-900 mb-1">
                          → Choose {advice.choose}
                        </p>
                        <p className="text-sm text-amber-600">
                          {advice.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 p-4 bg-muted/50 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      💡 <strong>Pro tip:</strong> The best choice depends on YOUR priorities. 
                      Consider what matters most for your 4-year experience and career goals.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="visual">
              <Card>
                <CardHeader>
                  <CardTitle>Visual Comparison</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-6">
                    {/* Cost Bar Chart */}
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <DollarSign className="w-4 h-4" />
                        Net Cost Comparison
                      </h4>
                      <div className="space-y-2">
                        {universities.map((u, i) => {
                          const maxCost = Math.max(...universities.map(x => x.university.avgNetPrice ?? 0))
                          const percent = maxCost > 0 ? ((u.university.avgNetPrice ?? 0) / maxCost) * 100 : 0
                          return (
                            <div key={u.university.id} className="flex items-center gap-3">
                              <span className="w-32 text-sm truncate">{u.university.name}</span>
                              <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                                <div 
                                  className={cn(
                                    'h-full rounded-full transition-all duration-500',
                                    i === 0 ? 'bg-blue-500' : 
                                    i === 1 ? 'bg-green-500' : 
                                    i === 2 ? 'bg-amber-500' : 
                                    i === 3 ? 'bg-purple-500' : 'bg-pink-500'
                                  )}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                              <span className="w-24 text-sm font-medium text-right">
                                {formatCurrency(u.university.avgNetPrice)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Outcomes Bar Chart */}
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        Median Salary (10 years after)
                      </h4>
                      <div className="space-y-2">
                        {universities.map((u, i) => {
                          const maxSalary = Math.max(...universities.map(x => x.university.medianEarnings10yr ?? 0))
                          const percent = maxSalary > 0 ? ((u.university.medianEarnings10yr ?? 0) / maxSalary) * 100 : 0
                          return (
                            <div key={u.university.id} className="flex items-center gap-3">
                              <span className="w-32 text-sm truncate">{u.university.name}</span>
                              <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                                <div 
                                  className={cn(
                                    'h-full rounded-full transition-all duration-500',
                                    i === 0 ? 'bg-blue-500' : 
                                    i === 1 ? 'bg-green-500' : 
                                    i === 2 ? 'bg-amber-500' : 
                                    i === 3 ? 'bg-purple-500' : 'bg-pink-500'
                                  )}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                              <span className="w-24 text-sm font-medium text-right">
                                {formatCurrency(u.university.medianEarnings10yr)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Acceptance Rate Bar Chart */}
                    <div>
                      <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                        <GraduationCap className="w-4 h-4" />
                        Acceptance Rate
                      </h4>
                      <div className="space-y-2">
                        {universities.map((u, i) => {
                          const percent = (u.university.acceptanceRate ?? 0) * 100
                          return (
                            <div key={u.university.id} className="flex items-center gap-3">
                              <span className="w-32 text-sm truncate">{u.university.name}</span>
                              <div className="flex-1 h-8 bg-muted rounded-full overflow-hidden">
                                <div 
                                  className={cn(
                                    'h-full rounded-full transition-all duration-500',
                                    i === 0 ? 'bg-blue-500' : 
                                    i === 1 ? 'bg-green-500' : 
                                    i === 2 ? 'bg-amber-500' : 
                                    i === 3 ? 'bg-purple-500' : 'bg-pink-500'
                                  )}
                                  style={{ width: `${percent}%` }}
                                />
                              </div>
                              <span className="w-24 text-sm font-medium text-right">
                                {formatPercent(u.university.acceptanceRate)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {compareList.length > 0 && (
          <div className="mt-6 flex justify-center">
            <Button variant="outline" onClick={clearCompare}>
              Clear All
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
