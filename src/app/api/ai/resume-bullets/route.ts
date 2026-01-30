import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { EvidenceItem, StoryPillar } from '@/types'

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

interface ResumeBulletsRequest {
  evidence: EvidenceItem
  pillar?: StoryPillar
  targetStyle: 'action' | 'achievement' | 'skill'
}

interface BulletVersion {
  text: string
  style: 'action' | 'achievement' | 'skill'
  hasMetric: boolean
  metricPlaceholder?: string
}

interface ResumeBulletsResponse {
  bullets: BulletVersion[]
}

export async function POST(request: NextRequest) {
  try {
    const body: ResumeBulletsRequest = await request.json()
    
    if (!body.evidence) {
      return NextResponse.json(
        { error: 'Missing evidence' },
        { status: 400 }
      )
    }
    
    let result: ResumeBulletsResponse
    
    if (openai) {
      try {
        result = await generateWithAI(body)
      } catch (error) {
        console.error('AI bullet generation failed:', error)
        result = generateFallback(body)
      }
    } else {
      result = generateFallback(body)
    }
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('Resume bullets error:', error)
    return NextResponse.json(
      { error: 'Failed to generate bullets' },
      { status: 500 }
    )
  }
}

async function generateWithAI(input: ResumeBulletsRequest): Promise<ResumeBulletsResponse> {
  const { evidence, pillar, targetStyle } = input
  
  const prompt = `Generate 3 resume bullet points for this activity/experience.

EVIDENCE:
Type: ${evidence.type}
Title: ${evidence.title}
Organization: ${evidence.organization || 'N/A'}
Role: ${evidence.role || 'N/A'}
Description: ${evidence.shortDesc || evidence.longDesc || 'N/A'}
${evidence.metrics ? `Metrics: ${JSON.stringify(evidence.metrics)}` : ''}

${pillar ? `CONNECT TO PILLAR: ${pillar.name} - ${pillar.description}` : ''}

RULES:
1. Start each bullet with a strong ACTION VERB (led, built, launched, created, developed, etc.)
2. Include IMPACT where possible
3. If no specific metrics are provided, add a placeholder like [X people] or [$X raised]
4. Keep each bullet under 100 characters
5. DO NOT invent facts - only rephrase what's given
6. Make it sound professional and achievement-oriented

Generate 3 versions:
1. Action-focused (emphasize what they DID)
2. Achievement-focused (emphasize RESULTS)
3. Skill-focused (emphasize ABILITIES demonstrated)

Return JSON:
{
  "bullets": [
    {"text": "string", "style": "action", "hasMetric": boolean, "metricPlaceholder": "optional string if metric is placeholder"},
    {"text": "string", "style": "achievement", "hasMetric": boolean, "metricPlaceholder": "optional"},
    {"text": "string", "style": "skill", "hasMetric": boolean, "metricPlaceholder": "optional"}
  ]
}`

  const response = await openai!.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  })
  
  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('No response')
  
  return JSON.parse(content)
}

function generateFallback(input: ResumeBulletsRequest): ResumeBulletsResponse {
  const { evidence } = input
  
  const title = evidence.title || 'Activity'
  const org = evidence.organization || 'Organization'
  const role = evidence.role || 'Member'
  const desc = evidence.shortDesc || evidence.longDesc || ''
  
  // Extract action verbs from description or use defaults
  const actionVerbs = ['Led', 'Developed', 'Created', 'Organized', 'Built']
  const verb = actionVerbs[Math.floor(Math.random() * actionVerbs.length)]
  
  const bullets: BulletVersion[] = [
    {
      text: `${verb} ${title.toLowerCase()} initiatives at ${org}, ${desc.slice(0, 50)}...`,
      style: 'action',
      hasMetric: false,
      metricPlaceholder: 'Add: [X] people impacted'
    },
    {
      text: `Achieved [X] outcomes through ${role.toLowerCase()} position, driving measurable impact`,
      style: 'achievement', 
      hasMetric: false,
      metricPlaceholder: 'Add specific metric'
    },
    {
      text: `Demonstrated ${evidence.impactType || 'leadership'} skills through ${title.toLowerCase()} experience`,
      style: 'skill',
      hasMetric: true
    }
  ]
  
  return { bullets }
}
