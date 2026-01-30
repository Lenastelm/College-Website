import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { CoreStory, StoryPillar, CoreStoryAIResponse } from '@/types'

// Initialize OpenAI client
const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

// Pillar colors
const PILLAR_COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1']

interface CoreStoryRequest {
  majors: string[]
  lifeEvents: string[]
  values: string[]
  problems: string[]
  strengths: string[]
  impactGoal: string
}

export async function POST(request: NextRequest) {
  try {
    const body: CoreStoryRequest = await request.json()
    
    // Validate required fields
    if (!body.majors?.length || !body.values?.length || !body.impactGoal) {
      return NextResponse.json(
        { error: 'Missing required fields: majors, values, and impactGoal are required' },
        { status: 400 }
      )
    }
    
    // Try AI generation, fall back to algorithmic if OpenAI not available
    let story: CoreStory
    
    if (openai) {
      try {
        story = await generateWithAI(body)
      } catch (aiError) {
        console.error('AI generation failed, using fallback:', aiError)
        story = generateFallback(body)
      }
    } else {
      story = generateFallback(body)
    }
    
    return NextResponse.json({ story })
    
  } catch (error) {
    console.error('Core Story API error:', error)
    return NextResponse.json(
      { error: 'Failed to generate core story' },
      { status: 500 }
    )
  }
}

async function generateWithAI(input: CoreStoryRequest): Promise<CoreStory> {
  const prompt = `You are a TOP-TIER college admissions consultant from a prestigious firm. Create a polished, professional "Core Story" for this student.

STUDENT PROFILE:
- Target Majors: ${input.majors.join(', ')}
- Core Values: ${input.values.join(', ')}
- Key Strengths: ${input.strengths.join(', ')}
- Issues They're Passionate About: ${input.problems.join('; ')}
- Key Life Experiences: ${input.lifeEvents.join('; ')}
- Future Impact Vision: ${input.impactGoal}

CREATE A COMPELLING CORE STORY:

1. THEME (3-7 words): A memorable, sophisticated phrase that captures their unique narrative angle.
   - Should feel like a personal brand
   - Use professional language
   - Examples: "Empowering communities through data-driven storytelling", "Bridging technology and human connection", "Driving innovation for social equity"

2. NORTH STAR STATEMENT (2-3 polished sentences): An eloquent personal mission statement.
   - Write in first person
   - Professional, inspiring tone
   - Must be grammatically perfect
   - Clearly state: who they are, what drives them, and their future vision
   - Example: "I am a driven communicator passionate about leveraging marketing to amplify underrepresented voices. Through strategic storytelling and data analytics, I aim to build brands that create meaningful social impact."

3. THREE PILLARS: Three interconnected themes that support the core story.
   Each pillar needs:
   - A concise, powerful name (2-4 words)
   - A clear, well-written description (1 complete sentence)
   - Professional language, no typos

4. KEYWORDS BANK (8-10 words): Strong action verbs and descriptors for consistent messaging.
   - Only impactful verbs: spearhead, cultivate, architect, drive, empower, transform, champion, innovate
   - Avoid weak words: try, help, do, make

CRITICAL REQUIREMENTS:
✓ Perfect grammar and spelling - proofread everything
✓ Professional, polished language suitable for Ivy League applications
✓ Specific to THIS student's unique background
✓ Authentic voice - don't sound generic or AI-generated
✓ Each pillar description must be a complete, grammatical sentence

Return JSON:
{
  "theme": "string",
  "northStar": "string", 
  "pillars": [
    {"name": "string", "description": "string"},
    {"name": "string", "description": "string"},
    {"name": "string", "description": "string"}
  ],
  "keywords": ["string", "string", ...]
}`

  const response = await openai!.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.8,
  })
  
  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('No response from AI')
  
  const parsed: CoreStoryAIResponse = JSON.parse(content)
  
  // Add colors and IDs to pillars
  const pillars: StoryPillar[] = parsed.pillars.map((p, idx) => ({
    id: `pillar-${idx + 1}`,
    name: p.name,
    description: p.description,
    color: PILLAR_COLORS[idx]
  }))
  
  return {
    theme: parsed.theme,
    northStar: parsed.northStar,
    pillars,
    keywords: parsed.suggestedKeywords || parsed.keywords || [],
    majors: input.majors,
    lifeEvents: input.lifeEvents,
    values: input.values,
    problems: input.problems,
    strengths: input.strengths,
    impactGoal: input.impactGoal,
  }
}

function generateFallback(input: CoreStoryRequest): CoreStory {
  const { majors, values, problems, strengths, impactGoal, lifeEvents } = input
  
  // Format inputs properly
  const mainMajor = majors[0] || 'my chosen field'
  const mainValue = values[0] || 'excellence'
  const mainStrength = strengths[0] || 'analytical thinking'
  const secondStrength = strengths[1] || 'communication'
  const mainProblem = problems[0] || 'challenges in my community'
  
  // Create professional theme
  const theme = `Driving ${mainValue.toLowerCase()} through ${mainMajor.toLowerCase()} and ${mainStrength.toLowerCase()}`
  
  // Create polished North Star
  const northStar = `I am a driven student passionate about ${mainMajor.toLowerCase()}, combining ${mainStrength.toLowerCase()} with ${secondStrength.toLowerCase()} to address ${mainProblem.toLowerCase()}. ${impactGoal || 'My goal is to create meaningful, lasting impact in my field and community.'}`
  
  // Create 3 professional pillars
  const pillars: StoryPillar[] = [
    {
      id: 'pillar-1',
      name: `${values[0] || 'Core Values'} & Leadership`,
      description: `My commitment to ${(values[0] || 'excellence').toLowerCase()} serves as the foundation for all my endeavors and decisions.`,
      color: PILLAR_COLORS[0]
    },
    {
      id: 'pillar-2', 
      name: `${strengths[0] || 'Strategic'} Excellence`,
      description: `I leverage my ${(strengths[0] || 'skills').toLowerCase()} capabilities to drive innovation and deliver measurable results.`,
      color: PILLAR_COLORS[1]
    },
    {
      id: 'pillar-3',
      name: 'Community Impact',
      description: `I am dedicated to addressing ${mainProblem.toLowerCase()} through purposeful action and sustainable solutions.`,
      color: PILLAR_COLORS[2]
    },
  ]
  
  // Generate professional keywords
  const professionalVerbs = ['spearhead', 'cultivate', 'drive', 'transform', 'empower', 'champion']
  const keywords = [
    ...strengths.slice(0, 2).map(s => s.toLowerCase()),
    ...values.slice(0, 2).map(v => v.toLowerCase()),
    ...professionalVerbs.slice(0, 4)
  ].filter((kw, idx, arr) => arr.indexOf(kw) === idx).slice(0, 10)
  
  return {
    theme,
    northStar,
    pillars,
    keywords,
    majors,
    lifeEvents,
    values,
    problems,
    strengths,
    impactGoal,
  }
}
