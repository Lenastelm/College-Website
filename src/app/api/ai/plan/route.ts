import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { prisma } from '@/lib/prisma'
import { planRequestSchema } from '@/lib/validators'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = planRequestSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const { universityIds, major, weeksCount = 8 } = validation.data

    // Fetch universities
    const universities = await prisma.university.findMany({
      where: { id: { in: universityIds } },
      select: { id: true, name: true, applicationDeadlineRD: true },
    })

    if (universities.length === 0) {
      return NextResponse.json(
        { error: 'No universities found' },
        { status: 404 }
      )
    }

    // Generate application plan
    const weeks = await generateApplicationPlan(universities, major, weeksCount)

    return NextResponse.json({ weeks })
  } catch (error) {
    console.error('Plan generation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

interface University {
  id: string
  name: string
  applicationDeadlineRD?: Date | null
}

async function generateApplicationPlan(
  universities: University[],
  major: string,
  weeksCount: number
) {
  const universityNames = universities.map(u => u.name).join(', ')

  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

      const prompt = `You are a college admissions consultant. Create a ${weeksCount}-week application action plan for a student applying to: ${universityNames} for ${major}.

Generate a JSON response with this structure:
{
  "weeks": [
    {
      "weekNumber": 1,
      "theme": "Research & Foundation",
      "tasks": [
        {
          "id": "task-1-1",
          "title": "Research each school's values",
          "description": "Visit admissions pages and note what each school emphasizes",
          "category": "research"
        }
      ]
    }
  ]
}

Categories: essay, research, test, document, networking

Create a realistic, actionable plan with:
- Week 1-2: Research and brainstorming
- Week 3-4: Essay drafting
- Week 5-6: Revisions and feedback
- Week 7-8: Final polish and submission prep

Include 3-5 tasks per week. Be specific and actionable.`

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_tokens: 2000,
        temperature: 0.7,
      })

      const content = JSON.parse(completion.choices[0].message.content || '{}')
      return content.weeks || generateDefaultPlan(universities, major, weeksCount)
    } catch (aiError) {
      console.error('OpenAI error:', aiError)
    }
  }

  return generateDefaultPlan(universities, major, weeksCount)
}

function generateDefaultPlan(
  universities: University[],
  major: string,
  weeksCount: number
) {
  const weeks = []
  
  // Week 1: Research
  weeks.push({
    weekNumber: 1,
    theme: 'Deep Research Phase',
    tasks: [
      {
        id: 'task-1-1',
        title: 'Review each school\'s website',
        description: 'Visit admissions, academics, and student life pages',
        category: 'research',
      },
      {
        id: 'task-1-2',
        title: `Research ${major} department pages`,
        description: 'Note unique courses, research opportunities, and faculty',
        category: 'research',
      },
      {
        id: 'task-1-3',
        title: 'List supplemental essay prompts',
        description: 'Collect all required essays for each school',
        category: 'essay',
      },
      {
        id: 'task-1-4',
        title: 'Connect with current students/alumni',
        description: 'Reach out on LinkedIn or through school networks',
        category: 'networking',
      },
    ],
  })

  // Week 2: Brainstorming
  weeks.push({
    weekNumber: 2,
    theme: 'Brainstorming & Planning',
    tasks: [
      {
        id: 'task-2-1',
        title: 'Brainstorm personal statement topics',
        description: 'Write down 5-10 potential story angles',
        category: 'essay',
      },
      {
        id: 'task-2-2',
        title: 'Map activities to school values',
        description: 'Connect your experiences to what each school values',
        category: 'research',
      },
      {
        id: 'task-2-3',
        title: 'Outline "Why Us" essays',
        description: 'Create bullet points for each school-specific essay',
        category: 'essay',
      },
      {
        id: 'task-2-4',
        title: 'Request transcripts',
        description: 'Order official transcripts from your school',
        category: 'document',
      },
    ],
  })

  // Week 3: First Drafts
  weeks.push({
    weekNumber: 3,
    theme: 'First Draft Writing',
    tasks: [
      {
        id: 'task-3-1',
        title: 'Write personal statement first draft',
        description: 'Complete a full draft without editing',
        category: 'essay',
      },
      {
        id: 'task-3-2',
        title: 'Draft first "Why Us" essay',
        description: `Focus on ${universities[0]?.name || 'your top choice'}`,
        category: 'essay',
      },
      {
        id: 'task-3-3',
        title: 'Prepare test score strategy',
        description: 'Decide which scores to submit and order reports',
        category: 'test',
      },
    ],
  })

  // Week 4: More Drafts
  weeks.push({
    weekNumber: 4,
    theme: 'Complete All Drafts',
    tasks: [
      {
        id: 'task-4-1',
        title: 'Complete remaining supplemental essays',
        description: 'Finish drafts for all schools',
        category: 'essay',
      },
      {
        id: 'task-4-2',
        title: 'Revise personal statement',
        description: 'Take a break, then revise with fresh eyes',
        category: 'essay',
      },
      {
        id: 'task-4-3',
        title: 'Request recommendation letters',
        description: 'Provide recommenders with your resume and essay themes',
        category: 'document',
      },
    ],
  })

  // Week 5: Feedback
  weeks.push({
    weekNumber: 5,
    theme: 'Get Feedback',
    tasks: [
      {
        id: 'task-5-1',
        title: 'Share essays with trusted readers',
        description: 'Get feedback from teachers, counselors, or mentors',
        category: 'essay',
      },
      {
        id: 'task-5-2',
        title: 'Incorporate feedback thoughtfully',
        description: 'Revise based on patterns in feedback',
        category: 'essay',
      },
      {
        id: 'task-5-3',
        title: 'Check in with recommenders',
        description: 'Politely follow up on letter status',
        category: 'document',
      },
    ],
  })

  // Week 6: Second Revision
  weeks.push({
    weekNumber: 6,
    theme: 'Deep Revision',
    tasks: [
      {
        id: 'task-6-1',
        title: 'Read essays aloud',
        description: 'Catch awkward phrasing and improve flow',
        category: 'essay',
      },
      {
        id: 'task-6-2',
        title: 'Tighten and cut unnecessary words',
        description: 'Every sentence should add value',
        category: 'essay',
      },
      {
        id: 'task-6-3',
        title: 'Ensure essays show different facets of you',
        description: 'Avoid repetition across essays',
        category: 'essay',
      },
    ],
  })

  // Week 7: Polish
  weeks.push({
    weekNumber: 7,
    theme: 'Final Polish',
    tasks: [
      {
        id: 'task-7-1',
        title: 'Proofread everything carefully',
        description: 'Check for typos, grammar, and formatting',
        category: 'essay',
      },
      {
        id: 'task-7-2',
        title: 'Fill out Common App activities section',
        description: 'Use strong action verbs and specific numbers',
        category: 'document',
      },
      {
        id: 'task-7-3',
        title: 'Complete school-specific application sections',
        description: 'Double-check all additional info sections',
        category: 'document',
      },
      {
        id: 'task-7-4',
        title: 'Prepare fee waivers if needed',
        description: 'Request through counselor or schools directly',
        category: 'document',
      },
    ],
  })

  // Week 8: Submit
  weeks.push({
    weekNumber: 8,
    theme: 'Submission Week',
    tasks: [
      {
        id: 'task-8-1',
        title: 'Final read-through of all materials',
        description: 'Last check before hitting submit',
        category: 'essay',
      },
      {
        id: 'task-8-2',
        title: 'Submit applications!',
        description: 'Take screenshots of confirmation pages',
        category: 'document',
      },
      {
        id: 'task-8-3',
        title: 'Verify all materials received',
        description: 'Check application portals after a few days',
        category: 'document',
      },
      {
        id: 'task-8-4',
        title: 'Send thank you notes to recommenders',
        description: 'Express genuine gratitude',
        category: 'networking',
      },
    ],
  })

  return weeks.slice(0, weeksCount)
}
