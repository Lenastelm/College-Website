import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { CoreStory, EvidenceItem, EssayOutline } from '@/types'

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

interface EssayDraftRequest {
  essayType: 'personal_statement' | 'why_major' | 'why_school' | 'supplement'
  outline: EssayOutline
  coreStory: CoreStory
  evidenceItems: EvidenceItem[]
  universityName?: string
  prompt?: string
  wordLimit?: number
  userFacts: string[] // Only facts the user has provided
}

interface EssayDraftResponse {
  draft: string
  wordCount: number
  specificityNotes: string[]
  themeAlignment: number
  warningsIfFactsInvented: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body: EssayDraftRequest = await request.json()
    
    if (!body.outline || !body.coreStory) {
      return NextResponse.json(
        { error: 'Missing outline or coreStory' },
        { status: 400 }
      )
    }
    
    let result: EssayDraftResponse
    
    if (openai) {
      try {
        result = await generateWithAI(body)
      } catch (error) {
        console.error('AI draft generation failed:', error)
        result = generateFallback(body)
      }
    } else {
      result = generateFallback(body)
    }
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('Essay draft error:', error)
    return NextResponse.json(
      { error: 'Failed to generate draft' },
      { status: 500 }
    )
  }
}

async function generateWithAI(input: EssayDraftRequest): Promise<EssayDraftResponse> {
  const { essayType, outline, coreStory, evidenceItems, universityName, prompt, wordLimit, userFacts } = input
  
  // Build outline text
  const outlineText = outline.sections.map((s, i) => 
    `${i + 1}. ${s.name}: ${s.content}${s.evidenceIds?.length ? ` [Use: ${s.evidenceIds.join(', ')}]` : ''}`
  ).join('\n')
  
  // Build evidence context
  const evidenceContext = evidenceItems.map(e => 
    `- ${e.title} (${e.type}): ${e.longDesc || e.shortDesc || 'No details'}${e.metrics ? ` Metrics: ${JSON.stringify(e.metrics)}` : ''}`
  ).join('\n')
  
  // Build user facts
  const factsContext = userFacts.length > 0 
    ? `\nALLOWED FACTS (only use these):\n${userFacts.map(f => `- ${f}`).join('\n')}`
    : ''

  const aiPrompt = `You are an expert college essay writer. Write a draft based on the approved outline.

ESSAY TYPE: ${essayType}
${universityName ? `UNIVERSITY: ${universityName}` : ''}
${prompt ? `PROMPT: ${prompt}` : ''}
WORD LIMIT: ${wordLimit || 650} words

CORE STORY:
Theme: ${coreStory.theme}
North Star: ${coreStory.northStar}
Keywords to use: ${coreStory.keywords.join(', ')}

APPROVED OUTLINE:
${outlineText}

EVIDENCE TO USE:
${evidenceContext || 'No specific evidence provided'}
${factsContext}

CRITICAL RULES:
1. ONLY use facts from the outline, evidence, and allowed facts list
2. DO NOT invent any new facts, achievements, or experiences
3. If you need a specific detail you don't have, write [ADD SPECIFIC: what's needed]
4. Use the student's voice - authentic, not generic
5. Incorporate their keywords naturally
6. Stay within word limit

Write the draft, then identify:
1. Places where more specifics are needed
2. Theme alignment score (0-100)
3. Any instances where you may have assumed facts not provided

Return JSON:
{
  "draft": "full essay text",
  "wordCount": number,
  "specificityNotes": ["add specific detail about...", ...],
  "themeAlignment": 0-100,
  "warningsIfFactsInvented": ["I assumed X but it wasn't provided", ...]
}`

  const response = await openai!.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: aiPrompt }],
    response_format: { type: 'json_object' },
    temperature: 0.8,
    max_tokens: 2000,
  })
  
  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('No response')
  
  return JSON.parse(content)
}

function generateFallback(input: EssayDraftRequest): EssayDraftResponse {
  const { outline, coreStory, evidenceItems, wordLimit } = input
  
  // Build a basic draft from outline sections
  const paragraphs = outline.sections.map((section, idx) => {
    let paragraph = ''
    
    // Use section content as guidance
    if (idx === 0) {
      // Hook
      paragraph = `[HOOK: Write an engaging opening scene here. Consider a moment that captures your essence as described in your North Star: "${coreStory.northStar.slice(0, 100)}..."]`
    } else {
      paragraph = `[${section.name.toUpperCase()}: ${section.content}]`
    }
    
    // Add evidence references
    if (section.evidenceIds && section.evidenceIds.length > 0) {
      const relevantEvidence = evidenceItems.find(e => 
        section.evidenceIds?.includes(e.title)
      )
      if (relevantEvidence) {
        paragraph += `\n\n[INSERT EVIDENCE: ${relevantEvidence.title} - ${relevantEvidence.shortDesc || 'Add details'}]`
      }
    }
    
    return paragraph
  })
  
  const draft = paragraphs.join('\n\n')
  
  return {
    draft,
    wordCount: draft.split(/\s+/).length,
    specificityNotes: [
      'Add a vivid opening scene with sensory details',
      'Include specific metrics from your activities',
      'Name specific courses, professors, or programs if writing Why School',
      'Add a personal anecdote that shows your values',
    ],
    themeAlignment: 50,
    warningsIfFactsInvented: [
      'This is a template draft - you need to add all specific details',
    ]
  }
}
