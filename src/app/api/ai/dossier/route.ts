import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { prisma } from '@/lib/prisma'
import { dossierRequestSchema } from '@/lib/validators'
import { calculateScore, type UserCriteria } from '@/lib/scoring'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validation = dossierRequestSchema.safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: validation.error.flatten() },
        { status: 400 }
      )
    }

    const { universityIds, major, userProfile } = validation.data

    // Fetch universities
    const universities = await prisma.university.findMany({
      where: { id: { in: universityIds } },
    })

    if (universities.length === 0) {
      return NextResponse.json(
        { error: 'No universities found' },
        { status: 404 }
      )
    }

    // Calculate scores for each university to determine match category
    const userCriteria: UserCriteria = {
      gpa: userProfile?.gpa,
      satScore: userProfile?.satScore,
      actScore: userProfile?.actScore,
      budgetMax: userProfile?.budget,
      preferredPrograms: [major],
    }

    const dossiers = await Promise.all(
      universities.map(async (uni) => {
        const score = calculateScore(uni, userCriteria)
        
        // Generate AI content for each university
        const dossierContent = await generateDossierContent(uni, major, score.matchCategory)
        
        return {
          university: uni,
          matchCategory: score.matchCategory,
          ...dossierContent,
        }
      })
    )

    return NextResponse.json({ dossiers })
  } catch (error) {
    console.error('Dossier generation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function generateDossierContent(
  university: {
    name: string
    city: string
    state: string
    programs: string[]
    institutionType: string | null
    acceptanceRate: number | null
  },
  major: string,
  matchCategory: 'reach' | 'match' | 'safety' | null
) {
  // Check if we have OpenAI configured
  if (process.env.OPENAI_API_KEY) {
    try {
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

      const prompt = `You are a college admissions consultant. Generate a detailed research dossier for a student interested in ${major} at ${university.name}.

University Info:
- Name: ${university.name}
- Location: ${university.city}, ${university.state}
- Type: ${university.institutionType || 'Unknown'}
- Acceptance Rate: ${university.acceptanceRate ? Math.round(university.acceptanceRate * 100) + '%' : 'Unknown'}
- Available Programs: ${university.programs?.join(', ') || 'Various'}
- Match Category for this student: ${matchCategory}

Generate a JSON response with this structure:
{
  "whatTheyValue": [
    { "quality": "Leadership in community", "importance": "high", "source": "Based on mission and values" },
    { "quality": "Academic curiosity", "importance": "high", "source": "Admission requirements emphasis" },
    { "quality": "Diverse perspectives", "importance": "medium", "source": "Campus culture" },
    { "quality": "Initiative and entrepreneurship", "importance": "medium", "source": "Student organizations" },
    { "quality": "Service and giving back", "importance": "low", "source": "Volunteer programs" }
  ],
  "majorHighlights": {
    "courses": ["Course 1", "Course 2", "Course 3"],
    "labs": ["Research Lab 1", "Lab 2"],
    "clubs": ["Club 1", "Club 2", "Club 3"],
    "internships": ["Company 1", "Company 2"],
    "outcomes": ["Common career path 1", "Graduate school pathway"]
  },
  "essayAngles": [
    { "angle": "Essay angle idea 1", "whyItWorks": "Why this angle fits this school" },
    { "angle": "Essay angle idea 2", "whyItWorks": "Connection to school values" },
    { "angle": "Essay angle idea 3", "whyItWorks": "Shows relevant qualities" }
  ],
  "standoutChecklist": [
    { "action": "Specific action to take", "category": "club", "priority": "must" },
    { "action": "Another action", "category": "project", "priority": "should" },
    { "action": "Optional but helpful", "category": "volunteer", "priority": "nice" }
  ]
}

Categories for standoutChecklist: club, project, portfolio, competition, volunteer, networking, research, other
Priorities: must (critical), should (important), nice (bonus)
Importance for whatTheyValue: high, medium, low

Be specific to ${major} and ${university.name}. Make essay angles unique to this combination.`

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        max_tokens: 2000,
        temperature: 0.7,
      })

      const content = JSON.parse(completion.choices[0].message.content || '{}')
      
      return {
        whatTheyValue: content.whatTheyValue || getDefaultWhatTheyValue(),
        majorHighlights: content.majorHighlights || getDefaultMajorHighlights(major),
        essayAngles: content.essayAngles || getDefaultEssayAngles(major, university.name),
        standoutChecklist: content.standoutChecklist || getDefaultChecklist(major),
        requirements: getRequirements(),
      }
    } catch (aiError) {
      console.error('OpenAI error:', aiError)
    }
  }

  // Fallback to generated content without AI
  return {
    whatTheyValue: getDefaultWhatTheyValue(),
    majorHighlights: getDefaultMajorHighlights(major),
    essayAngles: getDefaultEssayAngles(major, university.name),
    standoutChecklist: getDefaultChecklist(major),
    requirements: getRequirements(),
  }
}

function getRequirements() {
  // Return default requirements since detailed deadline data may not be available
  return {
    deadline: 'Check official website',
    deadlineType: 'Regular Decision',
    tests: ['SAT or ACT (check policy)'],
    essays: ['Personal Statement', 'Why This School'],
    portfolio: false,
    interview: false,
    applicationFee: null,
  }
}

function getDefaultWhatTheyValue() {
  return [
    { quality: 'Academic excellence and intellectual curiosity', importance: 'high' as const, source: 'Common admission criteria' },
    { quality: 'Leadership and initiative', importance: 'high' as const, source: 'Application review process' },
    { quality: 'Community involvement and service', importance: 'medium' as const, source: 'Holistic review values' },
    { quality: 'Unique perspectives and diversity of thought', importance: 'medium' as const, source: 'Campus culture focus' },
    { quality: 'Passion and depth over breadth', importance: 'medium' as const, source: 'Admission essays emphasis' },
  ]
}

function getDefaultMajorHighlights(major: string) {
  const majorLower = major.toLowerCase()
  
  if (majorLower.includes('computer') || majorLower.includes('data')) {
    return {
      courses: ['Data Structures', 'Machine Learning', 'Software Engineering', 'Algorithms'],
      labs: ['AI Research Lab', 'Systems Lab'],
      clubs: ['ACM Chapter', 'Hackathon Club', 'Women in Tech'],
      internships: ['Tech companies', 'Startups', 'Research positions'],
      outcomes: ['Software Engineer', 'Data Scientist', 'Product Manager'],
    }
  }
  
  if (majorLower.includes('business') || majorLower.includes('finance') || majorLower.includes('marketing')) {
    return {
      courses: ['Financial Accounting', 'Marketing Strategy', 'Business Analytics', 'Entrepreneurship'],
      labs: ['Trading Lab', 'Analytics Center'],
      clubs: ['Investment Club', 'Consulting Club', 'Entrepreneurship Society'],
      internships: ['Investment banks', 'Consulting firms', 'Fortune 500'],
      outcomes: ['Analyst', 'Consultant', 'Marketing Manager'],
    }
  }

  // Default for other majors
  return {
    courses: ['Introduction to ' + major, 'Advanced ' + major, 'Research Methods'],
    labs: ['Department Research Labs'],
    clubs: [major + ' Society', 'Academic Club'],
    internships: ['Industry positions', 'Research internships'],
    outcomes: ['Industry professional', 'Graduate school', 'Research'],
  }
}

function getDefaultEssayAngles(major: string, universityName: string) {
  return [
    { 
      angle: `Connect your passion for ${major} to a personal story`, 
      whyItWorks: 'Shows authentic motivation and self-awareness' 
    },
    { 
      angle: `Discuss how you want to contribute to ${universityName}'s community`, 
      whyItWorks: 'Demonstrates research and fit with school culture' 
    },
    { 
      angle: `Describe a challenge you overcame that shaped your interest in ${major}`, 
      whyItWorks: 'Shows resilience and genuine interest' 
    },
    { 
      angle: 'Link an extracurricular to your academic interests', 
      whyItWorks: 'Demonstrates depth and integration of activities' 
    },
    { 
      angle: 'Share a unique perspective from your background', 
      whyItWorks: 'Adds diversity to the class and shows self-reflection' 
    },
  ]
}

function getDefaultChecklist(major: string) {
  return [
    { action: `Join or start a ${major}-related club at your school`, category: 'club', priority: 'must' as const },
    { action: 'Complete a personal project demonstrating your skills', category: 'project', priority: 'must' as const },
    { action: 'Reach out to current students or alumni for insights', category: 'networking', priority: 'should' as const },
    { action: 'Attend virtual info sessions and take notes', category: 'research', priority: 'should' as const },
    { action: `Enter a ${major}-related competition`, category: 'competition', priority: 'should' as const },
    { action: 'Volunteer with organizations related to your interests', category: 'volunteer', priority: 'should' as const },
    { action: 'Build an online portfolio or GitHub profile', category: 'portfolio', priority: 'should' as const },
    { action: 'Shadow a professional in your field of interest', category: 'networking', priority: 'nice' as const },
    { action: 'Take online courses to deepen knowledge', category: 'other', priority: 'nice' as const },
    { action: 'Write blog posts or create content about your interests', category: 'project', priority: 'nice' as const },
  ]
}
