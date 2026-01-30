import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { prisma } from '@/lib/prisma'
import { aiRecommendRequestSchema } from '@/lib/validators'
import { calculateScore, getTopRecommendations, type UserCriteria } from '@/lib/scoring'

// Simple in-memory rate limiting (disabled for development)
const rateLimit = new Map<string, { count: number; resetAt: number }>()
const RATE_LIMIT = 1000 // requests per window (high limit for dev)
const RATE_WINDOW = 60 * 1000 // 1 minute

function checkRateLimit(ip: string): boolean {
  // Disabled for development
  return true
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown'
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    console.log('AI Recommend request body:', JSON.stringify(body, null, 2))
    
    const validationResult = aiRecommendRequestSchema.safeParse(body)
    
    if (!validationResult.success) {
      console.error('Validation error:', JSON.stringify(validationResult.error.flatten(), null, 2))
      return NextResponse.json(
        { error: 'Invalid request', details: validationResult.error.flatten() },
        { status: 400 }
      )
    }

    const { criteria, profile, question } = validationResult.data

    // Build user criteria
    const userCriteria: UserCriteria = {
      gpa: profile?.gpa ?? criteria.gpa,
      satScore: profile?.satScore ?? criteria.satScore,
      actScore: profile?.actScore ?? criteria.actScore,
      budgetMax: profile?.budget ?? criteria.budgetMax,
      preferredStates: criteria.states,
      preferredRegions: criteria.regions,
      preferredClimate: (criteria.climate ?? profile?.preferences?.climate) as 'warm' | 'mild' | 'cold' | null | undefined,
      sizePreference: (criteria.sizeCategory ?? profile?.preferences?.size) as 'small' | 'medium' | 'large' | null | undefined,
      campusTypePreference: (criteria.campusType ?? profile?.preferences?.campusType) as 'urban' | 'suburban' | 'rural' | null | undefined,
      acceptanceRateMin: criteria.acceptanceRateMin,
      acceptanceRateMax: criteria.acceptanceRateMax,
      preferredPrograms: criteria.programs ?? profile?.preferences?.programs,
      priorities: criteria.priorities ?? profile?.preferences?.priorities,
    }

    // Fetch universities matching basic criteria
    const universities = await prisma.university.findMany({
      where: {
        AND: [
          criteria.states?.length ? { state: { in: criteria.states } } : {},
          criteria.regions?.length ? { region: { in: criteria.regions } } : {},
          criteria.climate ? { climateTag: criteria.climate } : {},
          criteria.budgetMax
            ? {
                OR: [
                  { avgNetPrice: { lte: criteria.budgetMax } },
                  { tuitionOutState: { lte: criteria.budgetMax } },
                ],
              }
            : {},
          criteria.sizeCategory ? { sizeCategory: criteria.sizeCategory } : {},
          criteria.programs?.length
            ? { programs: { hasSome: criteria.programs } }
            : {},
        ],
      },
      take: 100, // Get top 100 for scoring
    })

    if (universities.length === 0) {
      return NextResponse.json({
        universities: { reach: [], match: [], safety: [] },
        explanation: 'No universities found matching your criteria. Try broadening your search filters.',
        advice: ['Consider expanding your budget range', 'Try removing some location restrictions', 'Explore more program options'],
        disclaimer: 'Disclaimer: These recommendations are based on available data and should be used as a starting point for your research.',
      })
    }

    // Calculate scores for all universities
    const scoredUniversities = universities.map((uni) => ({
      university: uni,
      score: calculateScore(uni, userCriteria),
    }))

    // Get top recommendations categorized
    const recommendations = getTopRecommendations(scoredUniversities, 10)

    // Generate AI explanation if OpenAI is configured
    let explanation = ''
    let advice: string[] = []
    
    if (process.env.OPENAI_API_KEY) {
      try {
        const openai = new OpenAI({
          apiKey: process.env.OPENAI_API_KEY,
        })

        const topMatches = [
          ...recommendations.reach.slice(0, 2),
          ...recommendations.match.slice(0, 2),
          ...recommendations.safety.slice(0, 2),
        ]

        const prompt = `You are a college admissions counselor. Based on the following student profile and university matches, provide a brief explanation (2-3 sentences) of why these universities are good fits, followed by 3 actionable advice items for the application process.

Student Profile:
- GPA: ${userCriteria.gpa ?? 'Not provided'}
- SAT: ${userCriteria.satScore ?? 'Not provided'}
- ACT: ${userCriteria.actScore ?? 'Not provided'}
- Budget: ${userCriteria.budgetMax ? `$${userCriteria.budgetMax.toLocaleString()}` : 'Not specified'}
- Preferred Climate: ${userCriteria.preferredClimate ?? 'Any'}
- Preferred Programs: ${userCriteria.preferredPrograms?.join(', ') || 'Not specified'}

Top Matches:
${topMatches.map((m) => `- ${m.university.name} (${m.university.city}, ${m.university.state}) - Score: ${m.score.total}, Category: ${m.score.matchCategory}, Acceptance: ${m.university.acceptanceRate ? Math.round(m.university.acceptanceRate * 100) + '%' : 'N/A'}`).join('\n')}

${question ? `Student's question: ${question}` : ''}

Respond in JSON format:
{
  "explanation": "Your 2-3 sentence explanation here",
  "advice": ["First advice", "Second advice", "Third advice"]
}

Important: Only reference actual data. If data is missing, acknowledge it. Be encouraging but realistic.`

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
          max_tokens: 500,
          temperature: 0.7,
        })

        const aiResponse = JSON.parse(completion.choices[0].message.content || '{}')
        explanation = aiResponse.explanation || ''
        advice = aiResponse.advice || []
      } catch (aiError) {
        console.error('OpenAI error:', aiError)
        // Fall back to generic explanation
        explanation = generateFallbackExplanation(userCriteria, recommendations)
        advice = generateFallbackAdvice(userCriteria)
      }
    } else {
      // No OpenAI configured - use fallback
      explanation = generateFallbackExplanation(userCriteria, recommendations)
      advice = generateFallbackAdvice(userCriteria)
    }

    // Log recommendation for analytics (optional)
    try {
      await prisma.aIRecommendation.create({
        data: {
          sessionId: request.headers.get('x-session-id') || 'anonymous',
          query: JSON.stringify(criteria),
          response: {
            universityCounts: {
              reach: recommendations.reach.length,
              match: recommendations.match.length,
              safety: recommendations.safety.length,
            },
            explanation,
          },
        },
      })
    } catch {
      // Ignore logging errors
    }

    return NextResponse.json({
      universities: recommendations,
      explanation,
      advice,
      disclaimer: 'Disclaimer: These recommendations are approximate and based on available data. Actual admission outcomes depend on many factors. Always verify information directly with universities.',
    })
  } catch (error) {
    console.error('AI recommendation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function generateFallbackExplanation(
  criteria: UserCriteria,
  recommendations: ReturnType<typeof getTopRecommendations>
): string {
  const parts: string[] = []
  
  const totalCount = recommendations.reach.length + recommendations.match.length + recommendations.safety.length
  parts.push(`Based on your criteria, we found ${totalCount} universities that could be a good fit.`)
  
  if (recommendations.match.length > 0) {
    const topMatch = recommendations.match[0]
    parts.push(`${topMatch.university.name} is a strong match with a score of ${topMatch.score.total}/100.`)
  }
  
  if (criteria.preferredClimate) {
    parts.push(`We prioritized schools in ${criteria.preferredClimate} climates as you requested.`)
  }
  
  if (criteria.budgetMax) {
    parts.push(`All recommendations are within your budget of $${criteria.budgetMax.toLocaleString()}.`)
  }

  return parts.slice(0, 3).join(' ')
}

function generateFallbackAdvice(criteria: UserCriteria): string[] {
  const advice: string[] = []
  
  if (!criteria.gpa && !criteria.satScore && !criteria.actScore) {
    advice.push('Add your academic stats (GPA, SAT/ACT) for more accurate reach/match/safety categorization.')
  }
  
  advice.push('Research each school\'s specific program strengths and campus culture.')
  advice.push('Start your applications early and pay attention to each school\'s unique essay prompts.')
  advice.push('Visit campuses virtually or in-person to get a feel for the environment.')
  
  return advice.slice(0, 3)
}
