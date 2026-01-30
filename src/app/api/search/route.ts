import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { searchFiltersSchema, type DealBreakers } from '@/lib/validators'
import { calculateScore, type UserCriteria } from '@/lib/scoring'
import type { University, Prisma } from '@prisma/client'

// Build Prisma filters from deal breakers
function buildDealBreakerFilters(dealBreakers: DealBreakers | undefined): Prisma.UniversityWhereInput[] {
  if (!dealBreakers) return []
  
  const filters: Prisma.UniversityWhereInput[] = []
  
  // No cold winters
  if (dealBreakers.noColdWinters) {
    filters.push({ climateTag: { not: 'cold' } })
  }
  
  // No hot summers
  if (dealBreakers.noHotSummers) {
    filters.push({ climateTag: { not: 'warm' } })
  }
  
  // No rural campuses
  if (dealBreakers.noRural) {
    filters.push({ campusType: { not: 'rural' } })
  }
  
  // No urban campuses
  if (dealBreakers.noUrban) {
    filters.push({ campusType: { not: 'urban' } })
  }
  
  // No small schools (<3k students)
  if (dealBreakers.noSmallCampus) {
    filters.push({
      OR: [
        { undergradSize: { gte: 3000 } },
        { undergradSize: null },
      ]
    })
  }
  
  // No large schools (>20k students)
  if (dealBreakers.noLargeCampus) {
    filters.push({
      OR: [
        { undergradSize: { lte: 20000 } },
        { undergradSize: null },
      ]
    })
  }
  
  // No super selective (<10% acceptance)
  if (dealBreakers.noLowAcceptance) {
    filters.push({
      OR: [
        { acceptanceRate: { gte: 0.10 } },
        { acceptanceRate: null },
      ]
    })
  }
  
  // Custom acceptance minimum
  if (dealBreakers.acceptanceMinimum != null) {
    filters.push({
      OR: [
        { acceptanceRate: { gte: dealBreakers.acceptanceMinimum } },
        { acceptanceRate: null },
      ]
    })
  }
  
  // No religious affiliation
  if (dealBreakers.noReligious) {
    filters.push({
      OR: [
        { religiousAffil: null },
        { religiousAffil: '' },
      ]
    })
  }
  
  return filters
}

export const dynamic = 'force-dynamic'

// Common university abbreviations and nicknames
const UNIVERSITY_ALIASES: Record<string, string[]> = {
  'usc': ['Southern California', 'USC'],
  'ucla': ['California, Los Angeles', 'UCLA'],
  'ucb': ['California, Berkeley', 'Berkeley'],
  'berkeley': ['California, Berkeley', 'Berkeley'],
  'mit': ['Massachusetts Institute of Technology', 'MIT'],
  'caltech': ['California Institute of Technology', 'Caltech'],
  'nyu': ['New York University', 'NYU'],
  'umiami': ['Miami', 'University of Miami'],
  'uf': ['Florida', 'University of Florida'],
  'fsu': ['Florida State'],
  'osu': ['Ohio State'],
  'psu': ['Penn State', 'Pennsylvania State'],
  'upenn': ['Pennsylvania', 'UPenn', 'Wharton'],
  'umich': ['Michigan', 'Ann Arbor'],
  'ut': ['Texas', 'Austin'],
  'unc': ['North Carolina', 'Chapel Hill'],
  'duke': ['Duke'],
  'stanford': ['Stanford'],
  'harvard': ['Harvard'],
  'yale': ['Yale'],
  'princeton': ['Princeton'],
  'columbia': ['Columbia'],
  'brown': ['Brown'],
  'dartmouth': ['Dartmouth'],
  'cornell': ['Cornell'],
  'gt': ['Georgia Tech', 'Georgia Institute'],
  'gatech': ['Georgia Tech', 'Georgia Institute'],
  'bu': ['Boston University'],
  'bc': ['Boston College'],
  'uva': ['Virginia', 'UVA'],
  'uw': ['Washington', 'UW'],
  'cu': ['Colorado', 'CU Boulder'],
  'cmu': ['Carnegie Mellon'],
  'jhu': ['Johns Hopkins'],
  'northwestern': ['Northwestern'],
  'notre dame': ['Notre Dame'],
  'nd': ['Notre Dame'],
  'rice': ['Rice'],
  'vanderbilt': ['Vanderbilt'],
  'emory': ['Emory'],
  'georgetown': ['Georgetown'],
  'wustl': ['Washington University', 'St. Louis'],
  'washu': ['Washington University', 'St. Louis'],
}

function expandSearchQuery(query: string): string[] {
  const normalized = query.toLowerCase().trim()
  const results = [query]
  
  // Check for aliases
  if (UNIVERSITY_ALIASES[normalized]) {
    results.push(...UNIVERSITY_ALIASES[normalized])
  }
  
  // Handle "U" prefix (UMiami -> Miami)
  if (normalized.startsWith('u') && normalized.length > 2) {
    results.push(normalized.slice(1))
  }
  
  return results
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const rawFilters = Object.fromEntries(searchParams.entries())
    
    // Safe JSON parse helper
    const safeJsonParse = (str: string | undefined) => {
      if (!str) return undefined
      try {
        return JSON.parse(str)
      } catch {
        return undefined
      }
    }

    // Parse array parameters
    const parsedFilters = {
      ...rawFilters,
      states: searchParams.get('states')?.split(',').filter(Boolean),
      regions: searchParams.get('regions')?.split(',').filter(Boolean),
      programs: searchParams.get('programs')?.split(',').filter(Boolean),
      gpa: rawFilters.gpa ? parseFloat(rawFilters.gpa) : undefined,
      satScore: rawFilters.satScore ? parseInt(rawFilters.satScore) : undefined,
      actScore: rawFilters.actScore ? parseInt(rawFilters.actScore) : undefined,
      budgetMin: rawFilters.budgetMin ? parseInt(rawFilters.budgetMin) : undefined,
      budgetMax: rawFilters.budgetMax ? parseInt(rawFilters.budgetMax) : undefined,
      acceptanceRateMin: rawFilters.acceptanceRateMin ? parseFloat(rawFilters.acceptanceRateMin) : undefined,
      acceptanceRateMax: rawFilters.acceptanceRateMax ? parseFloat(rawFilters.acceptanceRateMax) : undefined,
      page: rawFilters.page ? parseInt(rawFilters.page) : 1,
      limit: rawFilters.limit ? parseInt(rawFilters.limit) : 20,
      priorities: safeJsonParse(rawFilters.priorities),
      vibeProfile: safeJsonParse(rawFilters.vibeProfile),
      dealBreakers: safeJsonParse(rawFilters.dealBreakers),
    }

    const validationResult = searchFiltersSchema.safeParse(parsedFilters)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid filters', details: validationResult.error.flatten() },
        { status: 400 }
      )
    }

    const filters = validationResult.data
    const page = filters.page ?? 1
    const limit = Math.min(filters.limit ?? 20, 100)
    const skip = (page - 1) * limit

    // Build Prisma where clause - make filters more flexible
    const where: Prisma.UniversityWhereInput = {
      AND: [
        // Text search - flexible with abbreviations and aliases
        filters.query
          ? {
              OR: expandSearchQuery(filters.query).flatMap(term => [
                { name: { contains: term, mode: 'insensitive' as const } },
                { city: { contains: term, mode: 'insensitive' as const } },
                { state: { contains: term, mode: 'insensitive' as const } },
                { alias: { contains: term, mode: 'insensitive' as const } },
              ]),
            }
          : {},
        // State filter
        filters.states?.length ? { state: { in: filters.states } } : {},
        // Region filter
        filters.regions?.length ? { region: { in: filters.regions } } : {},
        // Climate filter - SOFT: don't exclude, just use for scoring
        // filters.climate ? { climateTag: filters.climate } : {},
        // Budget filter - allow 20% over budget
        filters.budgetMax
          ? {
              OR: [
                { avgNetPrice: { lte: Math.round(filters.budgetMax * 1.2) } },
                { tuitionOutState: { lte: Math.round(filters.budgetMax * 1.2) } },
                { avgNetPrice: null }, // Include universities without price data
              ],
            }
          : {},
        // Acceptance rate filter - SOFT: wider range
        filters.acceptanceRateMin
          ? { acceptanceRate: { gte: Math.max(0, filters.acceptanceRateMin - 0.1) } }
          : {},
        filters.acceptanceRateMax
          ? { acceptanceRate: { lte: Math.min(1, filters.acceptanceRateMax + 0.1) } }
          : {},
        // Size filter - SOFT: don't exclude
        // filters.sizeCategory ? { sizeCategory: filters.sizeCategory } : {},
        // Campus type filter - SOFT: don't exclude
        // filters.campusType ? { campusType: filters.campusType } : {},
        // Institution type filter
        filters.institutionType ? { institutionType: filters.institutionType } : {},
        // Programs filter - SOFT: don't exclude, use for scoring
        // Universities without programs listed will still show
        
        // Deal Breakers - these ARE strict filters
        ...buildDealBreakerFilters((filters as Record<string, unknown>).dealBreakers as DealBreakers | undefined),
      ],
    }

    // Get total count
    const total = await prisma.university.count({ where })

    // Get universities
    const universities = await prisma.university.findMany({
      where,
      skip,
      take: limit,
      orderBy: filters.sortBy === 'name'
        ? { name: filters.sortOrder ?? 'asc' }
        : filters.sortBy === 'cost'
        ? { avgNetPrice: filters.sortOrder ?? 'asc' }
        : filters.sortBy === 'acceptance'
        ? { acceptanceRate: filters.sortOrder ?? 'desc' }
        : filters.sortBy === 'size'
        ? { undergradSize: filters.sortOrder ?? 'desc' }
        : undefined, // Will sort by score after
    })

    // Calculate scores
    const userCriteria: UserCriteria = {
      gpa: filters.gpa,
      satScore: filters.satScore,
      actScore: filters.actScore,
      budgetMax: filters.budgetMax,
      preferredStates: filters.states,
      preferredRegions: filters.regions,
      preferredClimate: filters.climate as 'warm' | 'mild' | 'cold' | null | undefined,
      sizePreference: filters.sizeCategory as 'small' | 'medium' | 'large' | null | undefined,
      campusTypePreference: filters.campusType as 'urban' | 'suburban' | 'rural' | null | undefined,
      acceptanceRateMin: filters.acceptanceRateMin,
      acceptanceRateMax: filters.acceptanceRateMax,
      preferredPrograms: filters.programs,
      priorities: filters.priorities,
      vibeProfile: (filters as Record<string, unknown>).vibeProfile as UserCriteria['vibeProfile'],
    }

    const universitiesWithScores = universities.map((university) => ({
      university,
      score: calculateScore(university, userCriteria),
    }))

    // Sort by score if needed
    if (filters.sortBy === 'score' || !filters.sortBy) {
      universitiesWithScores.sort((a, b) =>
        filters.sortOrder === 'asc'
          ? a.score.total - b.score.total
          : b.score.total - a.score.total
      )
    }

    return NextResponse.json({
      universities: universitiesWithScores,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + universities.length < total,
    })
  } catch (error) {
    console.error('Search error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
