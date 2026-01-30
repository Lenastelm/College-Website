import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calculateScore, type UserCriteria } from '@/lib/scoring'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const searchParams = request.nextUrl.searchParams
    
    // Optional user criteria for score calculation
    const userCriteria: UserCriteria = {
      gpa: searchParams.get('gpa') ? parseFloat(searchParams.get('gpa')!) : undefined,
      satScore: searchParams.get('satScore') ? parseInt(searchParams.get('satScore')!) : undefined,
      actScore: searchParams.get('actScore') ? parseInt(searchParams.get('actScore')!) : undefined,
      budgetMax: searchParams.get('budgetMax') ? parseInt(searchParams.get('budgetMax')!) : undefined,
      preferredClimate: searchParams.get('climate') as 'warm' | 'mild' | 'cold' | undefined,
      sizePreference: searchParams.get('sizeCategory') as 'small' | 'medium' | 'large' | undefined,
      preferredPrograms: searchParams.get('programs')?.split(',').filter(Boolean),
    }

    const university = await prisma.university.findUnique({
      where: { id },
    })

    if (!university) {
      return NextResponse.json(
        { error: 'University not found' },
        { status: 404 }
      )
    }

    // Calculate score
    const score = calculateScore(university, userCriteria)

    // Get similar universities (same state, similar acceptance rate)
    const similar = await prisma.university.findMany({
      where: {
        AND: [
          { id: { not: id } },
          { state: university.state },
          university.acceptanceRate
            ? {
                acceptanceRate: {
                  gte: university.acceptanceRate - 0.15,
                  lte: university.acceptanceRate + 0.15,
                },
              }
            : {},
        ],
      },
      take: 5,
      orderBy: { acceptanceRate: 'asc' },
    })

    const similarWithScores = similar.map((uni) => ({
      university: uni,
      score: calculateScore(uni, userCriteria),
    }))

    return NextResponse.json({
      university,
      score,
      similar: similarWithScores,
    })
  } catch (error) {
    console.error('University fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
