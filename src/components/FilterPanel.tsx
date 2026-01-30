'use client'

import { useState } from 'react'
import { Filter, X, RotateCcw, ChevronDown, AlertTriangle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { cn, formatCurrency } from '@/lib/utils'
import { US_STATES, REGIONS, PROGRAM_TAGS, QUICK_PRESETS } from '@/lib/validators'
import type { SearchFilters, DealBreakers } from '@/lib/validators'
import { useAppStore } from '@/store'

interface FilterPanelProps {
  filters: SearchFilters
  onFiltersChange: (filters: SearchFilters) => void
  onReset: () => void
  className?: string
}

export function FilterPanel({
  filters,
  onFiltersChange,
  onReset,
  className,
}: FilterPanelProps) {
  const { 
    dealBreakers, 
    updateDealBreakers, 
    hasCompletedVibeQuiz, 
    setShowVibeQuiz 
  } = useAppStore()
  
  const [openSections, setOpenSections] = useState<string[]>([
    'presets',
    'profile',
    'dealbreakers',
    'location',
    'cost',
    'academics',
  ])

  const updateFilter = <K extends keyof SearchFilters>(
    key: K,
    value: SearchFilters[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value })
  }

  const toggleArrayFilter = <K extends keyof SearchFilters>(
    key: K,
    value: string
  ) => {
    const currentArray = (filters[key] as string[] | undefined) ?? []
    const newArray = currentArray.includes(value)
      ? currentArray.filter((v) => v !== value)
      : [...currentArray, value]
    updateFilter(key, newArray as SearchFilters[K])
  }

  const applyPreset = (presetKey: string) => {
    const preset = QUICK_PRESETS[presetKey as keyof typeof QUICK_PRESETS]
    if (preset) {
      onFiltersChange({
        ...filters,
        ...preset.filters,
      })
    }
  }

  const activeFiltersCount = [
    filters.states?.length,
    filters.regions?.length,
    filters.climate,
    filters.budgetMax,
    filters.acceptanceRateMin || filters.acceptanceRateMax,
    filters.sizeCategory,
    filters.campusType,
    filters.institutionType,
    filters.programs?.length,
    filters.gpa,
    filters.satScore,
    filters.actScore,
  ].filter(Boolean).length

  return (
    <div className={cn('bg-card border rounded-lg', className)}>
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5" />
          <h2 className="font-semibold">Filters</h2>
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {activeFiltersCount}
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw className="w-4 h-4 mr-1" />
          Reset
        </Button>
      </div>

      {/* Filter sections */}
      <div className="p-4 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
        <Accordion
          type="multiple"
          value={openSections}
          onValueChange={setOpenSections}
          className="space-y-2"
        >
          {/* Vibe Quiz CTA */}
          {!hasCompletedVibeQuiz && (
            <div className="p-3 bg-gradient-to-r from-violet-50 to-purple-50 rounded-lg border border-violet-200 mb-2">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4 text-violet-600" />
                <span className="text-sm font-medium text-violet-800">Take the Vibe Quiz</span>
              </div>
              <p className="text-xs text-violet-600 mb-2">
                30-second quiz to personalize your matches
              </p>
              <Button 
                size="sm" 
                variant="outline" 
                className="w-full border-violet-300 text-violet-700 hover:bg-violet-100"
                onClick={() => setShowVibeQuiz(true)}
              >
                Start Quiz
              </Button>
            </div>
          )}

          {/* Quick Presets */}
          <AccordionItem value="presets" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              Quick Presets
            </AccordionTrigger>
            <AccordionContent>
              <div className="grid grid-cols-2 gap-2 pb-3">
                {Object.entries(QUICK_PRESETS).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant="outline"
                    size="sm"
                    className="justify-start text-xs h-auto py-2"
                    onClick={() => applyPreset(key)}
                  >
                    {preset.name}
                  </Button>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Deal Breakers */}
          <AccordionItem value="dealbreakers" className="border rounded-lg px-3 border-red-200 bg-red-50/30">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                Deal Breakers
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-3 pb-3">
              <p className="text-xs text-muted-foreground">
                Schools with these traits will be hidden
              </p>
              
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noColdWinters || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noColdWinters: !!checked })
                    }
                  />
                  <span className="text-sm">❄️ No cold winters</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noRural || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noRural: !!checked })
                    }
                  />
                  <span className="text-sm">🌾 No rural campuses</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noUrban || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noUrban: !!checked })
                    }
                  />
                  <span className="text-sm">🏙️ No big city campuses</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noSmallCampus || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noSmallCampus: !!checked })
                    }
                  />
                  <span className="text-sm">🏡 No tiny schools (&lt;3k)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noLargeCampus || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noLargeCampus: !!checked })
                    }
                  />
                  <span className="text-sm">🏛️ No huge schools (&gt;20k)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noLowAcceptance || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noLowAcceptance: !!checked })
                    }
                  />
                  <span className="text-sm">🎯 No super selective (&lt;10%)</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <Checkbox 
                    checked={dealBreakers?.noReligious || false}
                    onCheckedChange={(checked) => 
                      updateDealBreakers({ noReligious: !!checked })
                    }
                  />
                  <span className="text-sm">⛪ No religious affiliation</span>
                </label>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Your Profile - Important for Reach/Match/Safety */}
          <AccordionItem value="profile" className="border rounded-lg px-3 border-violet-200 bg-violet-50/30">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <span className="text-lg">📊</span>
                Your Stats
                {(filters.gpa || filters.satScore || filters.actScore) && (
                  <Badge variant="match" className="text-xs">Active</Badge>
                )}
              </span>
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pb-3">
              <p className="text-xs text-violet-600 font-medium">
                Enter your stats to see Reach / Match / Safety categories
              </p>
              
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="gpa" className="text-xs font-medium">
                    GPA
                  </Label>
                  <Input
                    id="gpa"
                    type="number"
                    min={0}
                    max={4}
                    step={0.1}
                    placeholder="3.5"
                    value={filters.gpa ?? ''}
                    onChange={(e) =>
                      updateFilter(
                        'gpa',
                        e.target.value ? parseFloat(e.target.value) : undefined
                      )
                    }
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="sat" className="text-xs font-medium">
                    SAT
                  </Label>
                  <Input
                    id="sat"
                    type="number"
                    min={400}
                    max={1600}
                    step={10}
                    placeholder="1200"
                    value={filters.satScore ?? ''}
                    onChange={(e) =>
                      updateFilter(
                        'satScore',
                        e.target.value ? parseInt(e.target.value) : undefined
                      )
                    }
                    className="h-9"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="act" className="text-xs font-medium">
                    ACT
                  </Label>
                  <Input
                    id="act"
                    type="number"
                    min={1}
                    max={36}
                    placeholder="28"
                    value={filters.actScore ?? ''}
                    onChange={(e) =>
                      updateFilter(
                        'actScore',
                        e.target.value ? parseInt(e.target.value) : undefined
                      )
                    }
                    className="h-9"
                  />
                </div>
              </div>
              
              <div className="flex gap-2 text-xs">
                <span className="px-2 py-1 rounded bg-orange-100 text-orange-700">🎯 Reach</span>
                <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-700">✓ Match</span>
                <span className="px-2 py-1 rounded bg-blue-100 text-blue-700">🛡️ Safety</span>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Location */}
          <AccordionItem value="location" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              Location
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pb-3">
              <div className="space-y-2">
                <Label className="text-xs">Region</Label>
                <div className="flex flex-wrap gap-2">
                  {REGIONS.map((region) => (
                    <Badge
                      key={region}
                      variant={
                        filters.regions?.includes(region)
                          ? 'default'
                          : 'outline'
                      }
                      className="cursor-pointer"
                      onClick={() => toggleArrayFilter('regions', region)}
                    >
                      {region}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Climate</Label>
                <Select
                  value={filters.climate ?? ''}
                  onValueChange={(v) =>
                    updateFilter('climate', v as SearchFilters['climate'] || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any climate" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="warm">☀️ Warm</SelectItem>
                    <SelectItem value="mild">🌤️ Mild</SelectItem>
                    <SelectItem value="cold">❄️ Cold</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Campus Type</Label>
                <Select
                  value={filters.campusType ?? ''}
                  onValueChange={(v) =>
                    updateFilter('campusType', v as SearchFilters['campusType'] || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any campus type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="urban">🏙️ Urban</SelectItem>
                    <SelectItem value="suburban">🏡 Suburban</SelectItem>
                    <SelectItem value="rural">🌾 Rural</SelectItem>
                    <SelectItem value="college_town">🎓 College Town</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Cost */}
          <AccordionItem value="cost" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              Cost & Budget
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pb-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Max Budget</Label>
                  <span className="text-xs text-muted-foreground">
                    {filters.budgetMax
                      ? formatCurrency(filters.budgetMax)
                      : 'No limit'}
                  </span>
                </div>
                <Slider
                  value={[filters.budgetMax ?? 100000]}
                  onValueChange={([v]) => updateFilter('budgetMax', v)}
                  max={100000}
                  min={5000}
                  step={5000}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>$5k</span>
                  <span>$100k</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Institution Type</Label>
                <Select
                  value={filters.institutionType ?? ''}
                  onValueChange={(v) =>
                    updateFilter('institutionType', v as SearchFilters['institutionType'] || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public</SelectItem>
                    <SelectItem value="private_nonprofit">
                      Private Non-Profit
                    </SelectItem>
                    <SelectItem value="private_forprofit">
                      Private For-Profit
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Academics */}
          <AccordionItem value="academics" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              Academics
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pb-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Acceptance Rate</Label>
                  <span className="text-xs text-muted-foreground">
                    {filters.acceptanceRateMin
                      ? `${Math.round((filters.acceptanceRateMin ?? 0) * 100)}%`
                      : '0%'}{' '}
                    -{' '}
                    {filters.acceptanceRateMax
                      ? `${Math.round((filters.acceptanceRateMax ?? 1) * 100)}%`
                      : '100%'}
                  </span>
                </div>
                <div className="pt-2">
                  <Slider
                    value={[
                      (filters.acceptanceRateMin ?? 0) * 100,
                      (filters.acceptanceRateMax ?? 1) * 100,
                    ]}
                    onValueChange={([min, max]) => {
                      updateFilter('acceptanceRateMin', min / 100)
                      updateFilter('acceptanceRateMax', max / 100)
                    }}
                    max={100}
                    min={0}
                    step={5}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">School Size</Label>
                <Select
                  value={filters.sizeCategory ?? ''}
                  onValueChange={(v) =>
                    updateFilter('sizeCategory', v as SearchFilters['sizeCategory'] || undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Any size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small (&lt;5,000)</SelectItem>
                    <SelectItem value="medium">Medium (5,000-15,000)</SelectItem>
                    <SelectItem value="large">Large (&gt;15,000)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Programs of Interest</Label>
                <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                  {PROGRAM_TAGS.map((program) => (
                    <Badge
                      key={program}
                      variant={
                        filters.programs?.includes(program)
                          ? 'default'
                          : 'outline'
                      }
                      className="cursor-pointer text-xs"
                      onClick={() => toggleArrayFilter('programs', program)}
                    >
                      {program}
                    </Badge>
                  ))}
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>

          {/* Priorities */}
          <AccordionItem value="priorities" className="border rounded-lg px-3">
            <AccordionTrigger className="text-sm font-medium py-3 hover:no-underline">
              Priorities (Weights)
            </AccordionTrigger>
            <AccordionContent className="space-y-4 pb-3">
              <p className="text-xs text-muted-foreground mb-2">
                Adjust how much each factor matters in your match score.
              </p>
              {[
                { key: 'cost', label: '💰 Cost' },
                { key: 'acceptance', label: '📊 Acceptance Rate' },
                { key: 'weather', label: '🌡️ Weather' },
                { key: 'safety', label: '🛡️ Safety' },
                { key: 'outcomes', label: '📈 Outcomes' },
                { key: 'location', label: '📍 Location' },
                { key: 'programs', label: '📚 Programs' },
              ].map(({ key, label }) => (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">{label}</Label>
                    <span className="text-xs text-muted-foreground">
                      {Math.round(
                        ((filters.priorities?.[key as keyof typeof filters.priorities] ?? 0.15) * 100)
                      )}%
                    </span>
                  </div>
                  <Slider
                    value={[
                      (filters.priorities?.[key as keyof typeof filters.priorities] ?? 0.15) * 100,
                    ]}
                    onValueChange={([v]) =>
                      updateFilter('priorities', {
                        ...filters.priorities,
                        [key]: v / 100,
                      })
                    }
                    max={50}
                    min={0}
                    step={5}
                  />
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </div>
  )
}
