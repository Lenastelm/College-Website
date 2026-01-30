import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { CoreStory, EvidenceItem, EssayOutline, EssayOutlineSection } from '@/types'

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

interface EssayOutlineRequest {
  essayType: 'personal_statement' | 'why_major' | 'why_school' | 'supplement' | 'transfer'
  coreStory: CoreStory
  evidenceItems: EvidenceItem[]
  universityName?: string
  universityId?: string
  prompt?: string
  wordLimit?: number
}

interface EssayOutlineResponse {
  outline: EssayOutline
  evidenceMapping: Record<string, string[]>
  themeAlignment: number
  tips: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body: EssayOutlineRequest = await request.json()
    
    if (!body.essayType || !body.coreStory) {
      return NextResponse.json(
        { error: 'Missing essayType or coreStory' },
        { status: 400 }
      )
    }
    
    let result: EssayOutlineResponse
    
    if (openai) {
      try {
        result = await generateWithAI(body)
      } catch (error) {
        console.error('AI outline generation failed:', error)
        result = generateFallback(body)
      }
    } else {
      result = generateFallback(body)
    }
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('Essay outline error:', error)
    return NextResponse.json(
      { error: 'Failed to generate outline' },
      { status: 500 }
    )
  }
}

async function generateWithAI(input: EssayOutlineRequest): Promise<EssayOutlineResponse> {
  const { essayType, coreStory, evidenceItems, universityName, prompt, wordLimit } = input
  
  const evidenceList = evidenceItems.slice(0, 10).map(e => 
    `- ${e.title} (${e.type}): ${e.shortDesc || e.longDesc?.slice(0, 100) || 'No description'}${e.metrics ? ` [Metrics: ${JSON.stringify(e.metrics)}]` : ''}`
  ).join('\n')
  
  const pillarsInfo = coreStory.pillars.map(p => 
    `- ${p.name}: ${p.description}`
  ).join('\n')
  
  let structureGuidance = ''
  switch (essayType) {
    case 'personal_statement':
      structureGuidance = `Create a Personal Statement outline (650 words total) with these sections:

1. HOOK / OPENING (~50-60 words)
   - Start with a pivotal moment, insight, or scene
   - Grab attention immediately with specific, vivid details
   - Hint at the theme without stating it directly

2. CHALLENGE / TENSION (~80-100 words)
   - What obstacle, question, or turning point shaped you?
   - Show the stakes and your emotional journey
   - Be vulnerable but not victimizing

3. INSIGHT / TRANSFORMATION (~80-100 words)
   - What did you learn or realize?
   - How did your perspective shift?
   - Connect to your core values and theme

4. ACTIVITIES / EVIDENCE (~150-180 words)
   - Select 2-3 relevant experiences to demonstrate growth
   - Use specific metrics and outcomes
   - Show proactive attitude and real-world application

5. FUTURE VISION (~80-100 words)
   - Where are you headed?
   - Connect to your major and career goals
   - Show how past experiences inform future ambitions

6. CLOSING (~30-40 words)
   - Bring it back to the opening
   - Leave a memorable final impression
   - Forward-looking, not summarizing`
      break

    case 'why_major':
      structureGuidance = `Create a Why Major outline (~400 words total) with these sections:

1. ORIGIN / HOOK (~40-50 words)
   - What specific moment sparked your interest?
   - A realization, experience, or discovery
   - Make it personal and specific

2. SKILLS & EXPERIENCE PROOF (~100-120 words)
   - 2-3 experiences that built your foundation
   - Specific achievements with metrics
   - Show you're already engaged in this field

3. WHAT YOU WANT TO EXPLORE (~80-100 words)
   - Specific topics, questions, or areas you want to study
   - Show intellectual curiosity
   - Connect to current trends or challenges in the field

4. WHY THIS MAJOR SPECIFICALLY (~80-100 words)
   - Connect to your pillars and theme
   - How does this major fit your long-term vision?
   - What unique perspective do you bring?

5. CLOSING (~30-40 words)
   - Tie back to your core theme
   - Express genuine excitement`
      break

    case 'why_school':
    case 'transfer':
      structureGuidance = `Create a Why ${universityName || 'This School'} / Transfer Essay outline (~400 words total) with these sections:

1. OPENING / HOOK (~30-40 words)
   - Briefly describe a pivotal moment or insight
   - Link that realization to your interest in ${universityName || 'this school'}
   - e.g., realizing that marketing isn't just about ads — it's about building communities

2. WHY YOU'RE TRANSFERRING / WHY THIS FIT (~60-70 words)
   - Acknowledge what you've gained so far
   - Point out the mismatch or what you're seeking
   - State what you need: specialized curriculum, global focus, research opportunities, etc.
   - Be honest but not negative about current school

3. ACTIVITIES DEMONSTRATING MOTIVATION (~90-100 words)
   - Select 2-3 relevant experiences showing preparedness
   - Use specific metrics: grew followers +130%, increased sales 10×, etc.
   - Show you're not just a student but someone who brings real value
   - Examples: leadership roles, internships, projects with measurable outcomes

4. WHY ${(universityName || 'THIS SCHOOL').toUpperCase()} - OPPORTUNITIES & FIT (~60-70 words)
   - Name SPECIFIC offerings: courses, professors, programs, research labs
   - Emphasize community/environment that matches your background
   - Show you've done deep research
   - Connect to your pillars

5. PERSONAL & FUTURE GOALS (~40-50 words)
   - Long-term aim: what you want to create/lead/change
   - How ${universityName || 'this school'} will help refine your skills
   - Connect to your impact goal and theme

6. CLOSING STATEMENT (~20-30 words)
   - Express excitement and readiness to contribute
   - Confidence in mutual fit
   - Forward-looking final statement`
      break

    case 'supplement':
      structureGuidance = `Create an outline for this prompt: "${prompt || 'Supplemental essay'}"
Break it into 4-5 logical sections that address the prompt while connecting to the student's Core Theme.
Each section should have suggested word count and clear purpose.`
      break
  }

  const aiPrompt = `You are an expert college essay consultant. Create a detailed essay outline based on the student's Core Story.

CORE STORY:
Theme: ${coreStory.theme}
North Star: ${coreStory.northStar}
Pillars:
${pillarsInfo}
Keywords: ${coreStory.keywords.join(', ')}
Major(s): ${coreStory.majors.join(', ')}
Impact Goal: ${coreStory.impactGoal || 'Not specified'}

AVAILABLE ACTIVITIES/EVIDENCE:
${evidenceList || 'No evidence items provided'}

${structureGuidance}

${wordLimit ? `Total word limit: ${wordLimit} words` : ''}

For each section, provide:
- name: Section name with word count (e.g., "Opening / Hook (~30-40 words)")
- content: Specific guidance on what to write (3-4 sentences)
- evidenceIds: Which activities to reference (use exact titles from the list)
- notes: Pro tips for this section

Return JSON:
{
  "outline": {
    "sections": [
      {"id": "section-1", "name": "string", "content": "string", "evidenceIds": ["activity title 1"], "notes": "string", "wordCount": "~30-40"},
      ...
    ]
  },
  "evidenceMapping": {"section-1": ["activity title 1"]},
  "themeAlignment": 0-100,
  "tips": ["tip1", "tip2", "tip3"]
}

Make the outline SPECIFIC to this student. Reference their actual activities and experiences. Use their metrics and achievements.`

  const response = await openai!.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: aiPrompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  })
  
  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('No response')
  
  return JSON.parse(content)
}

function generateFallback(input: EssayOutlineRequest): EssayOutlineResponse {
  const { essayType, coreStory, evidenceItems, universityName } = input
  
  let sections: EssayOutlineSection[] = []
  
  // Get relevant activities
  const leadershipActivities = evidenceItems.filter(e => e.impactType === 'leadership')
  const relevantActivities = evidenceItems.filter(e => e.relevanceToMajor >= 2)
  const topActivities = evidenceItems.slice(0, 3)
  
  switch (essayType) {
    case 'personal_statement':
      sections = [
        {
          id: 'hook',
          name: 'Opening / Hook (~50-60 words)',
          content: `Start with a pivotal moment that captures your essence. Consider: a realization, a challenging situation, or an unexpected discovery. Connect to your theme: "${coreStory.theme}".`,
          evidenceIds: [],
          notes: 'Make it specific and sensory. Avoid clichés like "Ever since I was young..." Start in the action.'
        },
        {
          id: 'tension',
          name: 'Challenge / Tension (~80-100 words)',
          content: `What obstacle, question, or turning point shaped you? Show the stakes. Connect to your values: ${coreStory.values.slice(0, 2).join(', ')}.`,
          evidenceIds: topActivities[0]?.title ? [topActivities[0].title] : [],
          notes: 'Be vulnerable but not victimizing. Show what you struggled with and why it mattered.'
        },
        {
          id: 'insight',
          name: 'Insight / Transformation (~80-100 words)',
          content: `What did you learn or realize? How did your perspective shift? This is the heart of your essay — the "so what" moment.`,
          evidenceIds: [],
          notes: 'Connect to your pillars: ' + coreStory.pillars.map(p => p.name).join(', ')
        },
        {
          id: 'activities',
          name: 'Activities / Evidence (~150-180 words)',
          content: `Demonstrate your growth through 2-3 specific experiences. Use metrics and outcomes. Show proactive attitude.`,
          evidenceIds: topActivities.slice(0, 3).map(e => e.title),
          notes: 'Select activities that best demonstrate your pillars. Use specific numbers and achievements.'
        },
        {
          id: 'future',
          name: 'Future Vision (~80-100 words)',
          content: `Where are you headed? Connect to your impact goal: "${coreStory.impactGoal || 'your aspirations'}". Show how past experiences inform future ambitions.`,
          evidenceIds: [],
          notes: 'Be specific about what you want to achieve. Connect to your major: ' + (coreStory.majors[0] || 'your field')
        },
        {
          id: 'closing',
          name: 'Closing (~30-40 words)',
          content: 'Bring it back to the opening. Leave a memorable final impression that reinforces your theme.',
          evidenceIds: [],
          notes: 'End with forward momentum, not a summary. Avoid "In conclusion..."'
        }
      ]
      break
      
    case 'why_major':
      sections = [
        {
          id: 'origin',
          name: 'Origin / Hook (~40-50 words)',
          content: `What specific moment sparked your interest in ${coreStory.majors[0] || 'this field'}? A realization, project, or experience that made you say "this is what I want to do."`,
          evidenceIds: [],
          notes: 'Be specific about the "aha" moment. Make it personal, not generic.'
        },
        {
          id: 'skills',
          name: 'Skills & Experience Proof (~100-120 words)',
          content: `What experiences built your foundation? Show you're already engaged in this field through specific achievements.`,
          evidenceIds: relevantActivities.slice(0, 2).map(e => e.title),
          notes: 'Use your strengths: ' + coreStory.strengths.join(', ') + '. Include metrics when possible.'
        },
        {
          id: 'explore',
          name: 'What You Want to Explore (~80-100 words)',
          content: 'What specific topics, questions, or problems do you want to study? Show intellectual curiosity and awareness of current trends.',
          evidenceIds: [],
          notes: 'Connect to problems you care about: ' + coreStory.problems.slice(0, 2).join(', ')
        },
        {
          id: 'why-this',
          name: 'Why This Major (~80-100 words)',
          content: `How does this major fit your long-term vision? Connect to your pillars and theme: "${coreStory.theme}".`,
          evidenceIds: [],
          notes: 'Make it personal, not just "good career prospects".'
        },
        {
          id: 'closing',
          name: 'Closing (~30-40 words)',
          content: 'Tie back to your core theme. Express genuine excitement about this path.',
          evidenceIds: [],
          notes: 'End with forward momentum and enthusiasm.'
        }
      ]
      break
      
    case 'why_school':
    case 'transfer':
      sections = [
        {
          id: 'hook',
          name: 'Opening / Hook (~30-40 words)',
          content: `Briefly describe a pivotal moment or insight that connects to why ${universityName || 'this school'} is the right fit. What realization led you here?`,
          evidenceIds: [],
          notes: 'e.g., "Realizing that marketing isn\'t just about ads — it\'s about building communities..."'
        },
        {
          id: 'why-transfer',
          name: 'Why You\'re Transferring / Seeking This (~60-70 words)',
          content: 'Acknowledge what you\'ve gained, but explain the mismatch. What are you seeking that you can\'t find elsewhere? Be specific about your academic and fit needs.',
          evidenceIds: [],
          notes: 'Be honest but not negative. Focus on what you\'re moving toward, not away from.'
        },
        {
          id: 'activities',
          name: 'Activities Demonstrating Motivation (~90-100 words)',
          content: `Select 2-3 of your most relevant experiences to show preparedness and real-world application. Use specific metrics.`,
          evidenceIds: [...leadershipActivities.slice(0, 2), ...relevantActivities.slice(0, 1)].map(e => e.title).slice(0, 3),
          notes: 'Example: "Led digital strategy for Slavic Culture Club — grew followers +130%, increased membership" | "Internship at X — achieved 10× sales growth"'
        },
        {
          id: 'why-school',
          name: `Why ${universityName || 'This School'} - Opportunities & Fit (~60-70 words)`,
          content: `Identify SPECIFIC offerings: courses, professors, programs, research opportunities. Show you've done deep research. Explain how this matches your background.`,
          evidenceIds: [],
          notes: 'Name actual courses, professors, or programs. Connect to your pillars: ' + coreStory.pillars.map(p => p.name).join(', ')
        },
        {
          id: 'goals',
          name: 'Personal & Future Goals (~40-50 words)',
          content: `Explain your long-term aim. How will ${universityName || 'this school'} help you refine your skills and achieve your impact goal?`,
          evidenceIds: [],
          notes: 'Impact goal: ' + (coreStory.impactGoal || 'Connect to what you want to create/change')
        },
        {
          id: 'closing',
          name: 'Closing Statement (~20-30 words)',
          content: 'Express excitement and readiness to contribute. Belief in mutual fit.',
          evidenceIds: [],
          notes: 'End confidently: "At [school], I can grow from... to..."'
        }
      ]
      break
      
    default:
      sections = [
        {
          id: 'intro',
          name: 'Introduction (~50 words)',
          content: 'Open with a hook that connects to the prompt and your theme.',
          evidenceIds: [],
        },
        {
          id: 'body-1',
          name: 'Main Point 1 (~100 words)',
          content: 'First key point with supporting evidence.',
          evidenceIds: topActivities[0]?.title ? [topActivities[0].title] : [],
        },
        {
          id: 'body-2',
          name: 'Main Point 2 (~100 words)',
          content: 'Second key point with supporting evidence.',
          evidenceIds: topActivities[1]?.title ? [topActivities[1].title] : [],
        },
        {
          id: 'conclusion',
          name: 'Conclusion (~50 words)',
          content: 'Connect back to your Core Theme and look forward.',
          evidenceIds: [],
        }
      ]
  }
  
  // Build evidence mapping
  const evidenceMapping: Record<string, string[]> = {}
  sections.forEach(s => {
    evidenceMapping[s.id] = s.evidenceIds || []
  })
  
  return {
    outline: { sections },
    evidenceMapping,
    themeAlignment: 70,
    tips: [
      `Keep your theme "${coreStory.theme}" present throughout — use your keywords: ${coreStory.keywords.slice(0, 3).join(', ')}`,
      'Use specific details and metrics, not generalizations',
      'Show, don\'t tell — use scenes and concrete examples from your activities',
      `Connect to your pillars: ${coreStory.pillars.map(p => p.name).join(', ')}`
    ]
  }
}
