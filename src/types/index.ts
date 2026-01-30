import type { University, MajorProgram, ApplicationTracker } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'

export type { University, MajorProgram, ApplicationTracker } from '@prisma/client'
export type { ScoreBreakdown, UserCriteria } from '@/lib/scoring'
export type { SearchFilters, UserProfile, AIRecommendRequest, CompareRequest, VibeProfile, DealBreakers } from '@/lib/validators'

export interface UniversityWithScore {
  university: University
  score: ScoreBreakdown
}

export interface SearchResponse {
  universities: UniversityWithScore[]
  total: number
  page: number
  totalPages: number
  hasMore: boolean
}

export interface AIRecommendation {
  universities: {
    reach: UniversityWithScore[]
    match: UniversityWithScore[]
    safety: UniversityWithScore[]
  }
  explanation: string
  advice: string[]
  disclaimer: string
}

export interface CompareResult {
  universities: University[]
  comparison: {
    field: string
    label: string
    values: (string | number | null)[]
    winner?: number // index of best value
  }[]
}

export interface WeatherData {
  temp: number
  description: string
  icon: string
}

export interface DataSource {
  name: string
  url: string
  lastUpdated: string
}

// Vibe Quiz Types
export interface VibeQuizAnswer {
  questionId: string
  value: string | number
}

export interface VibeQuizQuestion {
  id: string
  text: string
  subtext?: string
  type: 'single' | 'slider' | 'multi'
  options?: { value: string; label: string; emoji?: string }[]
  min?: number
  max?: number
  step?: number
  labels?: { left: string; right: string }
}

// Major Fit Types
export interface MajorFitScore {
  overall: number
  components: {
    programStrength: number
    internshipAccess: number
    researchOpportunities: number
    industryConnections: number
    careerOutcomes: number
    relatedClubs: number
  }
  badges: string[]
  highlights: string[]
}

// Application Research / Dossier Types
export interface UniversityDossier {
  universityId: string
  universityName: string
  majorName?: string
  
  whatTheyValue: {
    quality: string
    importance: 'high' | 'medium' | 'low'
    source: string
  }[]
  
  majorHighlights?: {
    courses: string[]
    labs: string[]
    clubs: string[]
    internships: string[]
    outcomes: string[]
  }
  
  essayAngles: {
    angle: string
    whyItWorks: string
  }[]
  
  standoutChecklist: {
    action: string
    category: 'club' | 'project' | 'portfolio' | 'competition' | 'volunteer' | 'networking' | 'research' | 'other'
    priority: 'must' | 'should' | 'nice'
  }[]
  
  requirements: {
    deadline?: string
    deadlineType?: string
    tests: string[]
    essays: string[]
    portfolio?: boolean
    interview?: boolean
    applicationFee?: number
  }
  
  matchCategory: 'reach' | 'match' | 'safety' | null
}

// Application Plan Types
export interface ApplicationPlan {
  universityIds: string[]
  major: string
  weeks: {
    weekNumber: number
    startDate: string
    endDate: string
    tasks: {
      id: string
      title: string
      description?: string
      category: 'essay' | 'research' | 'test' | 'document' | 'networking' | 'visit'
      universityId?: string
      completed: boolean
    }[]
  }[]
}

// Essay Builder Types
export interface EssayBuilderInput {
  facts: string[]
  major: string
  universities: string[]
  activities?: string[]
}

export interface EssayBuilderOutput {
  personalStatementIdeas: {
    narrative: string
    angle: string
    hook: string
  }[]
  
  supplementalIdeas: {
    universityId: string
    universityName: string
    essays: {
      prompt: string
      idea: string
      keyPoints: string[]
    }[]
  }[]
  
  activitiesRewrite: {
    original: string
    improved: string
    tips: string[]
  }[]
  
  redFlags: string[]
}

// Tracker Types
export interface TrackerTask {
  id: string
  name: string
  category: 'essay' | 'transcript' | 'letters' | 'tests' | 'portfolio' | 'fafsa' | 'css' | 'scholarship' | 'other'
  completed: boolean
  dueDate?: string
}

export interface ApplicationStatus {
  universityId: string
  university: University
  status: 'researching' | 'applying' | 'submitted' | 'accepted' | 'rejected' | 'enrolled' | 'withdrawn'
  round?: 'ED' | 'ED2' | 'EA' | 'REA' | 'RD'
  deadline?: string
  tasks: TrackerTask[]
  notes?: string
  matchCategory: 'reach' | 'match' | 'safety' | null
}

// Compare Enhanced Types
export interface CompareCategory {
  id: string
  label: string
  icon: string
  winner?: number
  values: (string | number | null)[]
  details?: string[]
}

export interface ConsultantAdvice {
  ifYouCareAbout: string
  choose: string
  reason: string
}

// ============================================
// CORE STORY SYSTEM TYPES
// ============================================

// Pillar - one of 3 story pillars
export interface StoryPillar {
  id: string
  name: string
  description: string
  color: string // for UI display
}

// Core Story - the central theme
export interface CoreStory {
  id?: string
  theme: string // 3-7 words, e.g., "Community impact through marketing + storytelling"
  northStar: string // 1-2 sentences
  pillars: StoryPillar[]
  keywords: string[] // Bank of keywords for consistent tone
  
  // User inputs from wizard
  majors: string[]
  lifeEvents: string[] // 5-8 facts/turning points
  values: string[]
  problems: string[] // 3 problems they care about
  strengths: string[] // 3 key skills
  impactGoal: string // What they want to change/create
}

// Wizard step data
export interface CoreStoryWizardData {
  step: number
  majors: string[]
  lifeEvents: string[]
  values: string[]
  problems: string[]
  strengths: string[]
  impactGoal: string
}

// Evidence Item - activities, projects, honors
export interface EvidenceItem {
  id: string
  type: 'activity' | 'project' | 'honor' | 'award' | 'work' | 'volunteer'
  
  // Basic info
  title: string
  organization?: string
  role?: string
  location?: string
  
  // Descriptions
  shortDesc?: string // 150 chars for Common App
  longDesc?: string
  
  // Dates
  startDate?: string
  endDate?: string
  hoursPerWeek?: number
  weeksPerYear?: number
  ongoing?: boolean
  
  // Metrics
  metrics?: Record<string, string>
  metricPlaceholders?: string[] // Suggested metrics to add
  
  // Story Integration
  pillarTags: string[] // Which pillars this supports
  relevanceToMajor: 0 | 1 | 2 | 3
  impactType?: 'leadership' | 'community' | 'academic' | 'creative' | 'business'
  
  // Usage tracking
  usedIn?: {
    resume?: boolean
    personalStatement?: boolean
    whyMajor?: boolean
    whySchool?: string[] // university IDs
  }
  
  // Common App
  commonAppPosition?: number
}

// Essay with outline-first approach
export interface EssayDocument {
  id: string
  type: 'personal_statement' | 'why_major' | 'why_school' | 'additional_info' | 'supplement' | 'transfer'
  
  // For school-specific
  universityId?: string
  universityName?: string
  prompt?: string
  
  // Limits
  wordLimit?: number
  charLimit?: number
  
  // Outline (structured)
  outline?: EssayOutline
  outlineApproved: boolean
  
  // Content
  draft?: string
  finalVersion?: string
  
  // Evidence mapping
  evidenceUsed: string[] // IDs of EvidenceItems
  
  // Story alignment
  themeAlignmentScore?: number // 0-100
  pillarsUsed: string[]
  
  // Status
  status: 'outline' | 'draft' | 'review' | 'final'
  
  // AI suggestions
  aiSuggestions?: string[]
}

// Essay outline structure
export interface EssayOutline {
  sections: EssayOutlineSection[]
}

export interface EssayOutlineSection {
  id: string
  name: string // e.g., "Opening / Hook (~30-40 words)"
  content: string // AI guidance on what to write
  userContent?: string // User's actual written content
  evidenceIds: string[] // Which activities to reference here
  notes?: string // Pro tips for this section
  wordCount?: string // e.g., "~30-40"
}

// Resume
export interface ResumeDocument {
  id: string
  templateId: 'classic' | 'business' | 'creative'
  
  // Sections
  sections: ResumeSection[]
  
  // Summary from North Star
  includeSummary: boolean
  summary?: string
  
  // Generated bullets cache
  bulletCache?: Record<string, string[]> // evidenceId -> bullets
}

export interface ResumeSection {
  id: string
  type: 'summary' | 'education' | 'experience' | 'leadership' | 'projects' | 'honors' | 'skills' | 'custom'
  title: string
  items: ResumeBullet[]
  visible: boolean
  order: number
}

export interface ResumeBullet {
  id: string
  evidenceId?: string // Link to evidence item
  text: string
  pillarTags: string[]
  hasMetric: boolean
  metricPlaceholder?: string // If metric is missing
}

// Story Consistency
export interface StoryConsistency {
  score: number // 0-100
  issues: ConsistencyIssue[]
  pillarCoverage: Record<string, {
    resume: number
    essays: number
    evidenceCount: number
  }>
}

export interface ConsistencyIssue {
  type: 'missing_evidence' | 'unused_pillar' | 'no_metric' | 'theme_mismatch' | 'pillar_imbalance'
  message: string
  severity: 'error' | 'warning' | 'info'
  pillar?: string
  evidenceId?: string
  suggestion?: string
}

// AI Response types
export interface CoreStoryAIResponse {
  theme: string
  northStar: string
  pillars: StoryPillar[]
  suggestedKeywords?: string[]
  keywords?: string[]  // Alternative field name for keywords
  questionsToImprove?: string[]
}

export interface EvidenceTaggingAIResponse {
  evidenceId: string
  suggestedPillarTags: string[]
  suggestedMetrics: string[]
  relevanceToMajor: 0 | 1 | 2 | 3
  impactType: 'leadership' | 'community' | 'academic' | 'creative' | 'business'
}

export interface ResumeBulletAIResponse {
  bullets: {
    text: string
    style: 'action' | 'achievement' | 'skill'
    hasMetric: boolean
    metricPlaceholder?: string
  }[]
}

export interface EssayOutlineAIResponse {
  outline: EssayOutline
  evidenceMapping: Record<string, string[]> // sectionId -> evidenceIds
  themeAlignment: number
}

export interface EssayDraftAIResponse {
  draft: string
  wordCount: number
  specificityNotes: string[] // Where to add more specifics
  themeAlignment: number
}

// University hooks for Core Theme
export interface UniversityThemeHooks {
  universityId: string
  universityName: string
  programHooks: {
    courses: string[]
    professors: string[]
    labs: string[]
    clubs: string[]
    internships: string[]
  }
  howItSupportsTheme: string
  whySchoolAngles: {
    angle: string
    pillarConnection: string
    specificEvidence: string[]
  }[]
}

// Vibe Quiz Answers (comprehensive type for quiz storage)
export interface VibeQuizAnswers {
  // Step 1: Vibe questions
  environment?: 'city' | 'campus' | 'nature'
  weather?: 'warm' | 'any'
  socialLife?: 'active' | 'calm'
  focus?: 'internships' | 'research' | 'creative'
  personality?: 'introvert' | 'extrovert' | null

  // Step 2: Priority sliders (0-100, 50 = balanced)
  priceVsPrestige: number // 0 = price, 100 = prestige
  academicsVsSocial: number // 0 = academics, 100 = social
  warmthVsOpportunity: number // 0 = warm weather, 100 = opportunities
  bigCityVsSafety: number // 0 = big city, 100 = safety/quiet

  // Step 3: Deal-breakers
  noColdWinters: boolean
  noSmallCampus: boolean
  noRural: boolean
  minAcceptanceRate: number | null // null = no limit
}

// Application tracker types
export type ApplicationStatusValue = 'not_started' | 'in_progress' | 'submitted' | 'accepted' | 'rejected' | 'waitlisted' | 'deferred'

export interface ApplicationChecklist {
  essays: boolean
  transcripts: boolean
  letters: boolean
  testScores: boolean
}

export interface ApplicationDeadline {
  type: 'EA' | 'ED' | 'ED2' | 'REA' | 'RD' | 'Rolling' | 'Custom'
  date: string
  label?: string
}

export interface ApplicationEntry {
  universityId: string
  universityName: string
  status: ApplicationStatusValue
  checklist: ApplicationChecklist
  deadlines: ApplicationDeadline[]
  notes: string
  priority: 'reach' | 'match' | 'safety'
  addedAt: string
  updatedAt: string
}
