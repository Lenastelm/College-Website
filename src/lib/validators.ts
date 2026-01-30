import { z } from 'zod'

export const searchFiltersSchema = z.object({
  query: z.string().optional(),
  states: z.array(z.string()).optional(),
  regions: z.array(z.string()).optional(),
  climate: z.string().optional(),
  budgetMin: z.number().min(0).optional().nullable(),
  budgetMax: z.number().min(0).optional().nullable(),
  acceptanceRateMin: z.number().min(0).max(1).optional().nullable(),
  acceptanceRateMax: z.number().min(0).max(1).optional().nullable(),
  sizeCategory: z.string().optional().nullable(),
  campusType: z.string().optional().nullable(),
  institutionType: z.string().optional().nullable(),
  programs: z.array(z.string()).optional(),
  // User profile for matching
  gpa: z.number().min(0).max(4).optional().nullable(),
  satScore: z.number().min(400).max(1600).optional().nullable(),
  actScore: z.number().min(1).max(36).optional().nullable(),
  // Sorting
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  // Pagination
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(100).optional(),
  // Priorities (weights 0-1)
  priorities: z.object({
    cost: z.number().min(0).max(1).optional(),
    acceptance: z.number().min(0).max(1).optional(),
    weather: z.number().min(0).max(1).optional(),
    safety: z.number().min(0).max(1).optional(),
    outcomes: z.number().min(0).max(1).optional(),
    size: z.number().min(0).max(1).optional(),
    location: z.number().min(0).max(1).optional(),
    programs: z.number().min(0).max(1).optional(),
    socialLife: z.number().min(0).max(1).optional(),
    research: z.number().min(0).max(1).optional(),
    internships: z.number().min(0).max(1).optional(),
  }).optional(),
  // NEW: Deal Breakers
  dealBreakers: z.object({
    noColdWinters: z.boolean().optional(),
    noRural: z.boolean().optional(),
    noSmallCampus: z.boolean().optional(),
    noLargeCampus: z.boolean().optional(),
    noLowAcceptance: z.boolean().optional(),
    acceptanceMinimum: z.number().optional(),
    noReligious: z.boolean().optional(),
    noGreekLife: z.boolean().optional(),
  }).optional(),
}).passthrough()

export type SearchFilters = z.infer<typeof searchFiltersSchema>

// NEW: Vibe Profile from quiz
export const vibeProfileSchema = z.object({
  // Lifestyle preferences (0-1 scale)
  cityVibe: z.number().min(0).max(1).default(0.5),        // 0=campus bubble, 1=city life
  socialLife: z.number().min(0).max(1).default(0.5),      // 0=quiet/study, 1=active social
  weatherPref: z.enum(['warm', 'mild', 'cold', 'any']).default('any'),
  
  // Focus areas
  academicIntensity: z.number().min(0).max(1).default(0.5), // 0=balanced, 1=intense
  careerFocus: z.enum(['internships', 'research', 'creative', 'balanced']).default('balanced'),
  
  // Campus culture
  diversityImportance: z.number().min(0).max(1).default(0.5),
  athleticsInterest: z.number().min(0).max(1).default(0.5),
  artsInterest: z.number().min(0).max(1).default(0.5),
  
  // Personality
  isIntrovert: z.boolean().optional(),
  prefersSmallClasses: z.boolean().default(true),
})

export type VibeProfile = z.infer<typeof vibeProfileSchema>

// NEW: Deal Breakers
export const dealBreakersSchema = z.object({
  noColdWinters: z.boolean().default(false),
  noHotSummers: z.boolean().default(false),
  noRural: z.boolean().default(false),
  noUrban: z.boolean().default(false),
  noSmallCampus: z.boolean().default(false),     // <3k students
  noLargeCampus: z.boolean().default(false),     // >20k students
  noLowAcceptance: z.boolean().default(false),   // <10%
  acceptanceMinimum: z.number().min(0).max(1).optional(),
  noReligious: z.boolean().default(false),
  noGreekLife: z.boolean().default(false),       // If Greek life dominant
  noTestRequired: z.boolean().default(false),    // Only test-optional/free
  maxDistance: z.number().optional(),            // Miles from home
  homeZipCode: z.string().optional(),
})

export type DealBreakers = z.infer<typeof dealBreakersSchema>

export const userProfileSchema = z.object({
  gpa: z.number().min(0).max(4).optional().nullable(),
  satScore: z.number().min(400).max(1600).optional().nullable(),
  actScore: z.number().min(1).max(36).optional().nullable(),
  budget: z.number().min(0).optional().nullable(),
  preferences: z.object({
    climate: z.enum(['warm', 'mild', 'cold']).optional(),
    size: z.enum(['small', 'medium', 'large']).optional(),
    campusType: z.enum(['urban', 'suburban', 'rural']).optional(),
    states: z.array(z.string()).optional(),
    programs: z.array(z.string()).optional(),
    priorities: z.object({
      cost: z.number().min(0).max(1).optional(),
      acceptance: z.number().min(0).max(1).optional(),
      weather: z.number().min(0).max(1).optional(),
      safety: z.number().min(0).max(1).optional(),
      outcomes: z.number().min(0).max(1).optional(),
      size: z.number().min(0).max(1).optional(),
      location: z.number().min(0).max(1).optional(),
      programs: z.number().min(0).max(1).optional(),
    }).optional(),
  }).optional().nullable(),
  vibeProfile: vibeProfileSchema.optional().nullable(),
  dealBreakers: dealBreakersSchema.optional().nullable(),
})

export type UserProfile = z.infer<typeof userProfileSchema>

export const aiRecommendRequestSchema = z.object({
  criteria: searchFiltersSchema,
  profile: userProfileSchema.optional().nullable(),
  question: z.string().optional(),
})

export type AIRecommendRequest = z.infer<typeof aiRecommendRequestSchema>

// NEW: Essay Builder request
export const essayBuilderRequestSchema = z.object({
  facts: z.array(z.string()).min(1).max(10),
  major: z.string(),
  universityIds: z.array(z.string()).min(1).max(5),
  activities: z.array(z.string()).optional(),
})

export type EssayBuilderRequest = z.infer<typeof essayBuilderRequestSchema>

// NEW: Application Dossier request
export const dossierRequestSchema = z.object({
  universityIds: z.array(z.string()).min(1).max(3),
  major: z.string(),
  userProfile: userProfileSchema.optional(),
})

export type DossierRequest = z.infer<typeof dossierRequestSchema>

// NEW: Application Plan request
export const planRequestSchema = z.object({
  universityIds: z.array(z.string()).min(1).max(5),
  major: z.string(),
  startDate: z.string().optional(), // ISO date
  weeksCount: z.number().min(4).max(12).default(8),
})

export type PlanRequest = z.infer<typeof planRequestSchema>

export const weatherUpdateSchema = z.object({
  secret: z.string(),
  universityIds: z.array(z.string()).optional(),
  batchSize: z.number().min(1).max(100).optional(),
})

export const compareSchema = z.object({
  universityIds: z.array(z.string()).min(2).max(5),
})

export type CompareRequest = z.infer<typeof compareSchema>

// Constants
export const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
] as const

export const REGIONS = ['Northeast', 'Southeast', 'Midwest', 'Southwest', 'West'] as const

export const PROGRAM_TAGS = [
  'Business',
  'Computer Science',
  'Engineering',
  'Nursing',
  'Biology',
  'Psychology',
  'Communications',
  'Education',
  'Art & Design',
  'Liberal Arts',
  'Pre-Med',
  'Pre-Law',
  'Economics',
  'Political Science',
  'Environmental Science',
  'Marketing',
  'Finance',
  'Data Science',
  'Music',
  'Film & Media',
  'Architecture',
  'Journalism',
  'International Relations',
  'Neuroscience',
  'Public Health',
  'Sports Management',
  'Hospitality',
  'Fashion',
  'Game Design',
  'Cybersecurity',
] as const

export const QUICK_PRESETS = {
  'budget-friendly': {
    name: '💰 Budget-Friendly',
    filters: {
      budgetMax: 25000,
      priorities: { cost: 0.4 },
    },
  },
  'warm-weather': {
    name: '☀️ Warm Weather',
    filters: {
      climate: 'warm' as const,
      priorities: { weather: 0.3 },
    },
  },
  'business-schools': {
    name: '📊 Business Schools',
    filters: {
      programs: ['Business', 'Marketing', 'Finance'],
      priorities: { programs: 0.3, outcomes: 0.3 },
    },
  },
  'big-city': {
    name: '🏙️ Big City Vibe',
    filters: {
      campusType: 'urban' as const,
      sizeCategory: 'large' as const,
      priorities: { location: 0.3 },
    },
  },
  'small-community': {
    name: '🏡 Small Community',
    filters: {
      sizeCategory: 'small' as const,
      priorities: { size: 0.3 },
    },
  },
  'tech-focused': {
    name: '💻 Tech & CS',
    filters: {
      programs: ['Computer Science', 'Data Science', 'Engineering'],
      priorities: { programs: 0.3, outcomes: 0.3 },
    },
  },
  'high-acceptance': {
    name: '✅ High Acceptance',
    filters: {
      acceptanceRateMin: 0.5,
      priorities: { acceptance: 0.4 },
    },
  },
  'top-outcomes': {
    name: '📈 Best Outcomes',
    filters: {
      priorities: { outcomes: 0.5 },
    },
  },
  'creative-arts': {
    name: '🎨 Creative & Arts',
    filters: {
      programs: ['Art & Design', 'Film & Media', 'Music', 'Fashion'],
      priorities: { programs: 0.4 },
    },
  },
  'research-focused': {
    name: '🔬 Research Universities',
    filters: {
      priorities: { outcomes: 0.3 },
      sizeCategory: 'large' as const,
    },
  },
}

// Vibe Quiz Questions
export const VIBE_QUIZ_QUESTIONS = [
  {
    id: 'location',
    text: 'Where do you see yourself?',
    subtext: 'Think about your ideal daily life',
    type: 'single' as const,
    options: [
      { value: 'city', label: 'City life', emoji: '🏙️' },
      { value: 'campus', label: 'Campus bubble', emoji: '🎓' },
      { value: 'nature', label: 'Near nature', emoji: '🌲' },
      { value: 'mixed', label: 'Best of both', emoji: '🌆' },
    ],
  },
  {
    id: 'weather',
    text: 'How important is warm weather?',
    subtext: "Be honest about those cold winters",
    type: 'single' as const,
    options: [
      { value: 'essential', label: 'Essential', emoji: '☀️' },
      { value: 'preferred', label: 'Preferred', emoji: '🌤️' },
      { value: 'neutral', label: "Don't care", emoji: '🌡️' },
      { value: 'love-cold', label: 'Love cold!', emoji: '❄️' },
    ],
  },
  {
    id: 'social',
    text: "What's your ideal social scene?",
    type: 'single' as const,
    options: [
      { value: 'active', label: 'Very active', emoji: '🎉' },
      { value: 'moderate', label: 'Moderate', emoji: '👥' },
      { value: 'chill', label: 'Chill vibes', emoji: '☕' },
      { value: 'focused', label: 'Study-focused', emoji: '📚' },
    ],
  },
  {
    id: 'focus',
    text: 'What matters most for your career?',
    type: 'single' as const,
    options: [
      { value: 'internships', label: 'Internships & jobs', emoji: '💼' },
      { value: 'research', label: 'Research & labs', emoji: '🔬' },
      { value: 'creative', label: 'Creative expression', emoji: '🎨' },
      { value: 'network', label: 'Alumni network', emoji: '🤝' },
    ],
  },
  {
    id: 'size',
    text: 'Campus size preference?',
    type: 'single' as const,
    options: [
      { value: 'small', label: 'Small & tight-knit', emoji: '🏡' },
      { value: 'medium', label: 'Medium, balanced', emoji: '🏫' },
      { value: 'large', label: 'Large & diverse', emoji: '🏛️' },
      { value: 'any', label: 'No preference', emoji: '🤷' },
    ],
  },
  {
    id: 'priorities',
    text: 'Rank what matters most',
    subtext: 'Drag to reorder (top = most important)',
    type: 'slider' as const,
    min: 0,
    max: 100,
    step: 10,
    labels: { left: 'Price', right: 'Prestige' },
  },
  {
    id: 'activities',
    text: "What will you definitely do on campus?",
    subtext: 'Pick all that apply',
    type: 'multi' as const,
    options: [
      { value: 'clubs', label: 'Join clubs', emoji: '🎭' },
      { value: 'sports', label: 'Play sports', emoji: '⚽' },
      { value: 'greek', label: 'Greek life', emoji: '🏛️' },
      { value: 'research', label: 'Research', emoji: '🧪' },
      { value: 'volunteer', label: 'Volunteer', emoji: '🤲' },
      { value: 'startup', label: 'Start something', emoji: '🚀' },
      { value: 'arts', label: 'Arts/Music', emoji: '🎵' },
      { value: 'abroad', label: 'Study abroad', emoji: '✈️' },
    ],
  },
  {
    id: 'personality',
    text: 'One last thing...',
    subtext: 'How would friends describe you?',
    type: 'single' as const,
    options: [
      { value: 'introvert', label: 'Introvert', emoji: '🌙' },
      { value: 'extrovert', label: 'Extrovert', emoji: '☀️' },
      { value: 'ambivert', label: 'Depends on mood', emoji: '🌓' },
    ],
  },
]
