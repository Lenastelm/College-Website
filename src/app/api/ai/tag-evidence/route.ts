import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import type { EvidenceItem, StoryPillar } from '@/types'

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

interface TagEvidenceRequest {
  evidence: EvidenceItem
  coreStory: {
    theme: string
    pillars: StoryPillar[]
    majors: string[]
  }
}

interface TagEvidenceResponse {
  pillarTags: string[]
  relevanceToMajor: 0 | 1 | 2 | 3
  impactType: 'leadership' | 'community' | 'academic' | 'creative' | 'business'
  suggestedMetrics: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body: TagEvidenceRequest = await request.json()
    
    if (!body.evidence || !body.coreStory) {
      return NextResponse.json(
        { error: 'Missing evidence or coreStory' },
        { status: 400 }
      )
    }
    
    let result: TagEvidenceResponse
    
    if (openai) {
      try {
        result = await tagWithAI(body)
      } catch (error) {
        console.error('AI tagging failed:', error)
        result = tagFallback(body)
      }
    } else {
      result = tagFallback(body)
    }
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('Tag evidence error:', error)
    return NextResponse.json(
      { error: 'Failed to tag evidence' },
      { status: 500 }
    )
  }
}

async function tagWithAI(input: TagEvidenceRequest): Promise<TagEvidenceResponse> {
  const { evidence, coreStory } = input
  
  const prompt = `Analyze this student activity/evidence and determine how it connects to their Core Story.

CORE STORY:
Theme: ${coreStory.theme}
Pillars: ${coreStory.pillars.map(p => `${p.id}: ${p.name} - ${p.description}`).join('\n')}
Majors: ${coreStory.majors.join(', ')}

EVIDENCE TO ANALYZE:
Type: ${evidence.type}
Title: ${evidence.title}
Organization: ${evidence.organization || 'N/A'}
Role: ${evidence.role || 'N/A'}
Description: ${evidence.shortDesc || evidence.longDesc || 'N/A'}

Analyze and return JSON:
{
  "pillarTags": ["pillar-1" or "pillar-2" or "pillar-3"], // Which pillars this evidence supports (use exact IDs)
  "relevanceToMajor": 0-3, // 0=no connection, 1=tangential, 2=related, 3=directly relevant
  "impactType": "leadership" | "community" | "academic" | "creative" | "business", // Primary impact type
  "suggestedMetrics": ["people reached", "money raised", etc.] // Suggest 2-3 specific metrics they should add
}

Be specific about which pillars this evidence supports. If it doesn't clearly support a pillar, don't include it.`

  const response = await openai!.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  })
  
  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('No response')
  
  return JSON.parse(content)
}

function tagFallback(input: TagEvidenceRequest): TagEvidenceResponse {
  const { evidence, coreStory } = input
  
  // Simple keyword matching for pillars
  const text = `${evidence.title} ${evidence.shortDesc || ''} ${evidence.longDesc || ''}`.toLowerCase()
  
  const pillarTags: string[] = []
  coreStory.pillars.forEach(pillar => {
    const pillarKeywords = pillar.name.toLowerCase().split(/\s+/)
    if (pillarKeywords.some(kw => text.includes(kw))) {
      pillarTags.push(pillar.id)
    }
  })
  
  // If no matches, assign to first pillar as default
  if (pillarTags.length === 0) {
    pillarTags.push(coreStory.pillars[0]?.id || 'pillar-1')
  }
  
  // Determine relevance to major
  const majorKeywords = coreStory.majors.join(' ').toLowerCase()
  let relevanceToMajor: 0 | 1 | 2 | 3 = 1
  if (majorKeywords.split(/\s+/).some(kw => text.includes(kw))) {
    relevanceToMajor = 3
  }
  
  // Determine impact type
  let impactType: TagEvidenceResponse['impactType'] = 'leadership'
  if (text.includes('volunt') || text.includes('community') || text.includes('service')) {
    impactType = 'community'
  } else if (text.includes('research') || text.includes('academic') || text.includes('study')) {
    impactType = 'academic'
  } else if (text.includes('art') || text.includes('design') || text.includes('creative')) {
    impactType = 'creative'
  } else if (text.includes('business') || text.includes('entrepre') || text.includes('startup')) {
    impactType = 'business'
  }
  
  // Suggest metrics based on type
  const suggestedMetrics: string[] = []
  switch (evidence.type) {
    case 'activity':
      suggestedMetrics.push('members in the organization', 'events organized', 'people reached')
      break
    case 'project':
      suggestedMetrics.push('users/customers reached', 'revenue generated', 'features built')
      break
    case 'volunteer':
      suggestedMetrics.push('hours volunteered', 'people served', 'funds raised')
      break
    case 'work':
      suggestedMetrics.push('revenue impact', 'team size managed', 'projects completed')
      break
    case 'honor':
      suggestedMetrics.push('number of applicants/competitors', 'selection rate', 'award value')
      break
  }
  
  return {
    pillarTags,
    relevanceToMajor,
    impactType,
    suggestedMetrics: suggestedMetrics.slice(0, 3),
  }
}
