import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { prisma } from '@/lib/prisma'
import { essayBuilderRequestSchema } from '@/lib/validators'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = essayBuilderRequestSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request: ' + JSON.stringify(validation.error.flatten().fieldErrors) },
        { status: 400 }
      )
    }

    const { facts, major, universityIds, activities } = validation.data

    // Fetch universities - only select fields that definitely exist
    let universities: University[] = []
    try {
      universities = await prisma.university.findMany({
        where: { id: { in: universityIds } },
        select: { 
          id: true, 
          name: true,
        },
      })
    } catch (dbError) {
      console.error('Database error:', dbError)
      // Continue with empty universities if there's a DB error
    }

    // Generate essay content even without university details
    const essayContent = await generateEssayContent(facts, major, universities, activities)

    return NextResponse.json(essayContent)
  } catch (error) {
    console.error('Essay builder error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: `Internal server error: ${errorMessage}` },
      { status: 500 }
    )
  }
}

interface University {
  id: string
  name: string
}

async function generateEssayContent(
  facts: string[],
  major: string,
  universities: University[],
  activities?: string[]
) {
  const factsText = facts.join('\n- ')
  const activitiesText = activities?.join('\n- ') || 'Not provided'
  const universityNames = universities.map(u => u.name).join(', ')

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

      const prompt = `You are an expert college admissions essay consultant. Based on the following information about a student, generate essay ideas and activity descriptions.

IMPORTANT: You must ONLY use the facts provided by the student. Do NOT make up or add any information that wasn't given. Your job is to help package and present what they've shared, not to invent new details.

Student Facts:
- ${factsText}

Intended Major: ${major}

Activities:
- ${activitiesText}

Target Schools: ${universityNames}

Generate a JSON response with this exact structure:
{
  "personalStatementIdeas": [
    {
      "narrative": "A one-paragraph narrative summary of this essay approach",
      "angle": "The main theme or angle",
      "hook": "A compelling opening line idea"
    }
  ],
  "supplementalIdeas": [
    {
      "universityName": "School Name",
      "essays": [
        {
          "prompt": "Why this school?",
          "idea": "Your specific angle for this essay",
          "keyPoints": ["Point 1 to include", "Point 2", "Point 3"]
        }
      ]
    }
  ],
  "activitiesRewrite": [
    {
      "original": "The original activity description",
      "improved": "A polished, impactful version using strong verbs and specific details",
      "tips": ["Improvement tip 1", "Tip 2"]
    }
  ],
  "redFlags": [
    "Any concerns or weak points to address"
  ]
}

Provide:
- 3 personalStatementIdeas with different angles
- Supplemental ideas for each university (2-3 essays each)
- Activity rewrites only for activities that were provided
- Red flags: things that sound generic or weak

Remember: ONLY use the student's actual facts. Be authentic and specific.`

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_tokens: 3000,
        temperature: 0.7,
      })

      const content = JSON.parse(completion.choices[0].message.content || '{}')
      return {
        personalStatementIdeas: content.personalStatementIdeas || [],
        supplementalIdeas: content.supplementalIdeas || [],
        activitiesRewrite: content.activitiesRewrite || [],
        redFlags: content.redFlags || [],
      }
    } catch (aiError) {
      console.error('OpenAI error:', aiError)
    }
  }

  // Fallback without AI
  return generateFallbackEssayContent(facts, major, universities, activities)
}

function generateFallbackEssayContent(
  facts: string[],
  major: string,
  universities: University[],
  activities?: string[]
) {
  // Extract themes from facts
  const themes = extractThemes(facts)

  const personalStatementIdeas = [
    {
      narrative: `Focus on your journey toward ${major}, highlighting the experiences and moments that shaped your interest. Use your personal background as a lens.`,
      angle: 'Origin Story',
      hook: 'Start with a specific moment that sparked your interest',
    },
    {
      narrative: `Explore how your challenges have strengthened your resolve and shaped your perspective on ${major}. Show growth and resilience.`,
      angle: 'Overcoming Obstacles',
      hook: 'Begin with the challenge itself, then show transformation',
    },
    {
      narrative: `Connect your diverse interests and experiences to show how they uniquely prepare you for ${major}. Emphasize interdisciplinary thinking.`,
      angle: 'Unique Intersection',
      hook: 'Start with an unexpected connection between two of your interests',
    },
  ]

  const supplementalIdeas = universities.map(uni => ({
    universityName: uni.name,
    essays: [
      {
        prompt: 'Why this school?',
        idea: `Connect your interest in ${major} to specific programs, professors, or opportunities at ${uni.name}`,
        keyPoints: [
          'Mention specific courses or research opportunities',
          'Reference campus culture elements that resonate with you',
          'Explain how you\'ll contribute to the community',
        ],
      },
      {
        prompt: 'What will you contribute?',
        idea: 'Draw from your unique background and experiences',
        keyPoints: [
          'Be specific about clubs or activities you\'d join',
          'Mention how your perspective adds diversity',
          'Show genuine interest in campus life',
        ],
      },
    ],
  }))

  const activitiesRewrite = activities?.map(activity => ({
    original: activity,
    improved: `Consider adding: specific metrics, leadership roles, impact, and outcomes. Use strong action verbs.`,
    tips: [
      'Start with an action verb',
      'Include numbers when possible (hours, people impacted, etc.)',
      'Show progression or growth',
    ],
  })) || []

  const redFlags = [
    'Make sure each essay shows something different about you',
    'Avoid generic phrases like "I\'ve always loved..." or "Since I was young..."',
    'Be specific - vague essays are forgettable',
    'Show, don\'t tell - use concrete examples',
  ]

  return {
    personalStatementIdeas,
    supplementalIdeas,
    activitiesRewrite,
    redFlags,
  }
}

function extractThemes(facts: string[]): string[] {
  const themes: string[] = []
  const factText = facts.join(' ').toLowerCase()

  if (factText.includes('lead') || factText.includes('captain') || factText.includes('president')) {
    themes.push('leadership')
  }
  if (factText.includes('research') || factText.includes('study') || factText.includes('experiment')) {
    themes.push('research')
  }
  if (factText.includes('volunteer') || factText.includes('community') || factText.includes('help')) {
    themes.push('service')
  }
  if (factText.includes('create') || factText.includes('design') || factText.includes('art')) {
    themes.push('creativity')
  }
  if (factText.includes('challenge') || factText.includes('struggle') || factText.includes('overcome')) {
    themes.push('resilience')
  }

  return themes
}
