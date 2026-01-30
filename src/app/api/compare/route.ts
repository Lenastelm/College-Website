import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { compareSchema } from '@/lib/validators'
import { calculateScore, type UserCriteria } from '@/lib/scoring'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validationResult = compareSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validationResult.error.flatten() },
        { status: 400 }
      )
    }

    const { universityIds } = validationResult.data

    // Optional user criteria from query params
    const searchParams = request.nextUrl.searchParams
    const userCriteria: UserCriteria = {
      gpa: searchParams.get('gpa') ? parseFloat(searchParams.get('gpa')!) : undefined,
      satScore: searchParams.get('satScore') ? parseInt(searchParams.get('satScore')!) : undefined,
      actScore: searchParams.get('actScore') ? parseInt(searchParams.get('actScore')!) : undefined,
      budgetMax: searchParams.get('budgetMax') ? parseInt(searchParams.get('budgetMax')!) : undefined,
      preferredClimate: searchParams.get('climate') as 'warm' | 'mild' | 'cold' | undefined,
    }

    const universities = await prisma.university.findMany({
      where: {
        id: { in: universityIds },
      },
    })

    if (universities.length === 0) {
      return NextResponse.json(
        { error: 'No universities found' },
        { status: 404 }
      )
    }

    // Maintain order from request
    const orderedUniversities = universityIds
      .map(id => universities.find(u => u.id === id))
      .filter(Boolean) as typeof universities

    // Calculate scores for each
    const universitiesWithScores = orderedUniversities.map((university) => ({
      university,
      score: calculateScore(university, userCriteria),
    }))

    return NextResponse.json({
      universities: universitiesWithScores,
    })
  } catch (error) {
    console.error('Compare error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
