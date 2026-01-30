import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const batchSchema = z.object({
  universityIds: z.array(z.string()).min(1).max(20),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = batchSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const { universityIds } = validation.data

    const universities = await prisma.university.findMany({
      where: {
        id: { in: universityIds },
      },
    })

    return NextResponse.json({ universities })
  } catch (error) {
    console.error('Batch fetch error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
