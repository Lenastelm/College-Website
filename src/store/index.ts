import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SearchFilters, UserProfile, VibeProfile, DealBreakers } from '@/lib/validators'
import type { 
  CoreStory, 
  CoreStoryWizardData, 
  EvidenceItem, 
  EssayDocument, 
  ResumeDocument,
  StoryPillar 
} from '@/types'

// Application Types (defined here to avoid circular imports)
export interface ApplicationChecklist {
  essays: boolean
  transcripts: boolean
  letters: boolean
  testScores: boolean
  portfolio?: boolean
  fafsa?: boolean
  cssProfile?: boolean
}

export interface ApplicationDeadline {
  type: 'ED' | 'ED2' | 'EA' | 'REA' | 'RD' | 'scholarship' | 'other'
  date: string
  label?: string
}

export type ApplicationStatusType = 
  | 'researching' 
  | 'not_started' 
  | 'in_progress' 
  | 'submitted' 
  | 'accepted' 
  | 'rejected' 
  | 'waitlisted'
  | 'enrolled' 
  | 'withdrawn'

export interface ApplicationEntry {
  universityId: string
  universityName: string
  status: ApplicationStatusType
  checklist: ApplicationChecklist
  deadlines: ApplicationDeadline[]
  notes: string
  essayDraft?: string
  supplementDrafts?: Record<string, string>
  essayIdeas?: string[]
  whyThisSchool?: string
  priority: 'reach' | 'match' | 'safety'
  round?: 'ED' | 'ED2' | 'EA' | 'REA' | 'RD'
  aidAmount?: number
  addedAt: string
  updatedAt: string
}

interface AppState {
  // User profile
  profile: UserProfile | null
  setProfile: (profile: UserProfile | null) => void
  updateProfile: (updates: Partial<UserProfile>) => void
  
  // Vibe profile (from quiz)
  vibeProfile: VibeProfile | null
  setVibeProfile: (vibe: VibeProfile | null) => void
  hasCompletedVibeQuiz: boolean
  resetVibeQuiz: () => void
  
  // Deal breakers
  dealBreakers: DealBreakers | null
  setDealBreakers: (breakers: DealBreakers | null) => void
  updateDealBreakers: (updates: Partial<DealBreakers>) => void
  
  // Search filters
  filters: SearchFilters
  setFilters: (filters: SearchFilters) => void
  updateFilters: (updates: Partial<SearchFilters>) => void
  resetFilters: () => void
  
  // Compare list
  compareList: string[]
  addToCompare: (id: string) => void
  removeFromCompare: (id: string) => void
  clearCompare: () => void
  
  // Saved universities
  savedUniversities: string[]
  saveUniversity: (id: string) => void
  unsaveUniversity: (id: string) => void
  
  // Application Tracker
  applications: ApplicationEntry[]
  addApplication: (universityId: string, universityName: string, priority?: 'reach' | 'match' | 'safety') => void
  removeApplication: (universityId: string) => void
  updateApplicationStatus: (universityId: string, status: ApplicationStatusType) => void
  updateApplicationChecklist: (universityId: string, checklist: Partial<ApplicationChecklist>) => void
  updateApplicationField: (universityId: string, updates: Partial<ApplicationEntry>) => void
  addDeadline: (universityId: string, deadline: ApplicationDeadline) => void
  removeDeadline: (universityId: string, deadlineIndex: number) => void
  
  // Essay Builder data (legacy)
  personalFacts: string[]
  setPersonalFacts: (facts: string[]) => void
  addPersonalFact: (fact: string) => void
  removePersonalFact: (index: number) => void
  intendedMajor: string | null
  setIntendedMajor: (major: string | null) => void
  activities: string[]
  setActivities: (activities: string[]) => void
  
  // ============================================
  // CORE STORY SYSTEM
  // ============================================
  
  // Core Story
  coreStory: CoreStory | null
  setCoreStory: (story: CoreStory | null) => void
  updateCoreStory: (updates: Partial<CoreStory>) => void
  hasCoreStory: boolean
  
  // Wizard progress
  wizardData: CoreStoryWizardData
  setWizardData: (data: CoreStoryWizardData) => void
  updateWizardData: (updates: Partial<CoreStoryWizardData>) => void
  resetWizard: () => void
  
  // Evidence Items
  evidenceItems: EvidenceItem[]
  addEvidenceItem: (item: EvidenceItem) => void
  updateEvidenceItem: (id: string, updates: Partial<EvidenceItem>) => void
  removeEvidenceItem: (id: string) => void
  reorderEvidenceItems: (items: EvidenceItem[]) => void
  
  // Essays
  essays: EssayDocument[]
  addEssay: (essay: EssayDocument) => void
  updateEssay: (id: string, updates: Partial<EssayDocument>) => void
  removeEssay: (id: string) => void
  
  // Resume
  resume: ResumeDocument | null
  setResume: (resume: ResumeDocument | null) => void
  updateResume: (updates: Partial<ResumeDocument>) => void
  
  // Theme Lock
  themeLockEnabled: boolean
  setThemeLockEnabled: (enabled: boolean) => void
  
  // UI state
  isFilterPanelOpen: boolean
  toggleFilterPanel: () => void
  showVibeQuiz: boolean
  setShowVibeQuiz: (show: boolean) => void
  showCoreStoryWizard: boolean
  setShowCoreStoryWizard: (show: boolean) => void
  activeTab: string
  setActiveTab: (tab: string) => void
  
  // Session
  sessionId: string
}

const DEFAULT_FILTERS: SearchFilters = {
  sortBy: 'score',
  sortOrder: 'desc',
  page: 1,
  limit: 20,
}

const DEFAULT_WIZARD_DATA: CoreStoryWizardData = {
  step: 0,
  majors: [],
  lifeEvents: [],
  values: [],
  problems: [],
  strengths: [],
  impactGoal: '',
}

function generateSessionId(): string {
  return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // User profile
      profile: null,
      setProfile: (profile) => set({ profile }),
      updateProfile: (updates) => set((state) => ({
        profile: state.profile ? { ...state.profile, ...updates } : updates as UserProfile,
      })),
      
      // Vibe profile
      vibeProfile: null,
      setVibeProfile: (vibe) => set({ vibeProfile: vibe, hasCompletedVibeQuiz: !!vibe }),
      hasCompletedVibeQuiz: false,
      resetVibeQuiz: () => set({ vibeProfile: null, hasCompletedVibeQuiz: false }),
      
      // Deal breakers
      dealBreakers: null,
      setDealBreakers: (breakers) => set({ dealBreakers: breakers }),
      updateDealBreakers: (updates) => set((state) => ({
        dealBreakers: state.dealBreakers 
          ? { ...state.dealBreakers, ...updates } 
          : updates as DealBreakers,
      })),
      
      // Search filters
      filters: DEFAULT_FILTERS,
      setFilters: (filters) => set({ filters }),
      updateFilters: (updates) => set((state) => ({
        filters: { ...state.filters, ...updates },
      })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),
      
      // Compare list
      compareList: [],
      addToCompare: (id) => set((state) => {
        if (state.compareList.includes(id) || state.compareList.length >= 5) {
          return state
        }
        return { compareList: [...state.compareList, id] }
      }),
      removeFromCompare: (id) => set((state) => ({
        compareList: state.compareList.filter((i) => i !== id),
      })),
      clearCompare: () => set({ compareList: [] }),
      
      // Saved universities
      savedUniversities: [],
      saveUniversity: (id) => set((state) => {
        if (state.savedUniversities.includes(id)) return state
        return { savedUniversities: [...state.savedUniversities, id] }
      }),
      unsaveUniversity: (id) => set((state) => ({
        savedUniversities: state.savedUniversities.filter((i) => i !== id),
      })),
      
      // Application Tracker
      applications: [],
      addApplication: (universityId, universityName, priority = 'match') => set((state) => {
        if (state.applications.find(a => a.universityId === universityId)) return state
        const now = new Date().toISOString()
        const newApp: ApplicationEntry = {
          universityId,
          universityName,
          status: 'researching',
          checklist: {
            essays: false,
            transcripts: false,
            letters: false,
            testScores: false,
          },
          deadlines: [],
          notes: '',
          priority,
          addedAt: now,
          updatedAt: now,
        }
        return { applications: [...state.applications, newApp] }
      }),
      removeApplication: (universityId) => set((state) => ({
        applications: state.applications.filter(a => a.universityId !== universityId),
      })),
      updateApplicationStatus: (universityId, status) => set((state) => ({
        applications: state.applications.map(app =>
          app.universityId === universityId
            ? { ...app, status, updatedAt: new Date().toISOString() }
            : app
        ),
      })),
      updateApplicationChecklist: (universityId, checklist) => set((state) => ({
        applications: state.applications.map(app =>
          app.universityId === universityId
            ? { ...app, checklist: { ...app.checklist, ...checklist }, updatedAt: new Date().toISOString() }
            : app
        ),
      })),
      updateApplicationField: (universityId, updates) => set((state) => ({
        applications: state.applications.map(app =>
          app.universityId === universityId
            ? { ...app, ...updates, updatedAt: new Date().toISOString() }
            : app
        ),
      })),
      addDeadline: (universityId, deadline) => set((state) => ({
        applications: state.applications.map(app =>
          app.universityId === universityId
            ? { ...app, deadlines: [...app.deadlines, deadline], updatedAt: new Date().toISOString() }
            : app
        ),
      })),
      removeDeadline: (universityId, deadlineIndex) => set((state) => ({
        applications: state.applications.map(app =>
          app.universityId === universityId
            ? { ...app, deadlines: app.deadlines.filter((_, i) => i !== deadlineIndex), updatedAt: new Date().toISOString() }
            : app
        ),
      })),
      
      // Essay Builder data (legacy)
      personalFacts: [],
      setPersonalFacts: (facts) => set({ personalFacts: facts }),
      addPersonalFact: (fact) => set((state) => ({
        personalFacts: [...state.personalFacts, fact].slice(0, 10),
      })),
      removePersonalFact: (index) => set((state) => ({
        personalFacts: state.personalFacts.filter((_, i) => i !== index),
      })),
      intendedMajor: null,
      setIntendedMajor: (major) => set({ intendedMajor: major }),
      activities: [],
      setActivities: (activities) => set({ activities }),
      
      // ============================================
      // CORE STORY SYSTEM
      // ============================================
      
      // Core Story
      coreStory: null,
      setCoreStory: (story) => set({ coreStory: story, hasCoreStory: !!story }),
      updateCoreStory: (updates) => set((state) => ({
        coreStory: state.coreStory ? { ...state.coreStory, ...updates } : null,
      })),
      hasCoreStory: false,
      
      // Wizard progress
      wizardData: DEFAULT_WIZARD_DATA,
      setWizardData: (data) => set({ wizardData: data }),
      updateWizardData: (updates) => set((state) => ({
        wizardData: { ...state.wizardData, ...updates },
      })),
      resetWizard: () => set({ wizardData: DEFAULT_WIZARD_DATA }),
      
      // Evidence Items
      evidenceItems: [],
      addEvidenceItem: (item) => set((state) => ({
        evidenceItems: [...state.evidenceItems, item],
      })),
      updateEvidenceItem: (id, updates) => set((state) => ({
        evidenceItems: state.evidenceItems.map(item =>
          item.id === id ? { ...item, ...updates } : item
        ),
      })),
      removeEvidenceItem: (id) => set((state) => ({
        evidenceItems: state.evidenceItems.filter(item => item.id !== id),
      })),
      reorderEvidenceItems: (items) => set({ evidenceItems: items }),
      
      // Essays
      essays: [],
      addEssay: (essay) => set((state) => ({
        essays: [...state.essays, essay],
      })),
      updateEssay: (id, updates) => set((state) => ({
        essays: state.essays.map(essay =>
          essay.id === id ? { ...essay, ...updates } : essay
        ),
      })),
      removeEssay: (id) => set((state) => ({
        essays: state.essays.filter(essay => essay.id !== id),
      })),
      
      // Resume
      resume: null,
      setResume: (resume) => set({ resume }),
      updateResume: (updates) => set((state) => ({
        resume: state.resume ? { ...state.resume, ...updates } : null,
      })),
      
      // Theme Lock
      themeLockEnabled: true,
      setThemeLockEnabled: (enabled) => set({ themeLockEnabled: enabled }),
      
      // UI state
      isFilterPanelOpen: true,
      toggleFilterPanel: () => set((state) => ({
        isFilterPanelOpen: !state.isFilterPanelOpen,
      })),
      showVibeQuiz: false,
      setShowVibeQuiz: (show) => set({ showVibeQuiz: show }),
      showCoreStoryWizard: false,
      setShowCoreStoryWizard: (show) => set({ showCoreStoryWizard: show }),
      activeTab: 'search',
      setActiveTab: (tab) => set({ activeTab: tab }),
      
      // Session
      sessionId: generateSessionId(),
    }),
    {
      name: 'unifinder-storage',
      partialize: (state) => ({
        profile: state.profile,
        vibeProfile: state.vibeProfile,
        hasCompletedVibeQuiz: state.hasCompletedVibeQuiz,
        dealBreakers: state.dealBreakers,
        savedUniversities: state.savedUniversities,
        applications: state.applications,
        personalFacts: state.personalFacts,
        intendedMajor: state.intendedMajor,
        activities: state.activities,
        sessionId: state.sessionId,
        filters: state.filters,
        // Core Story System
        coreStory: state.coreStory,
        hasCoreStory: state.hasCoreStory,
        wizardData: state.wizardData,
        evidenceItems: state.evidenceItems,
        essays: state.essays,
        resume: state.resume,
        themeLockEnabled: state.themeLockEnabled,
      }),
    }
  )
)

// Selector hooks
export const useProfile = () => useAppStore((state) => state.profile)
export const useVibeProfile = () => useAppStore((state) => state.vibeProfile)
export const useDealBreakers = () => useAppStore((state) => state.dealBreakers)
export const useFilters = () => useAppStore((state) => state.filters)
export const useCompareList = () => useAppStore((state) => state.compareList)
export const useSavedUniversities = () => useAppStore((state) => state.savedUniversities)
export const useApplications = () => useAppStore((state) => state.applications)
export const usePersonalFacts = () => useAppStore((state) => state.personalFacts)
export const useIntendedMajor = () => useAppStore((state) => state.intendedMajor)
export const useHasCompletedVibeQuiz = () => useAppStore((state) => state.hasCompletedVibeQuiz)

// Core Story System selectors
export const useCoreStory = () => useAppStore((state) => state.coreStory)
export const useHasCoreStory = () => useAppStore((state) => state.hasCoreStory)
export const useWizardData = () => useAppStore((state) => state.wizardData)
export const useEvidenceItems = () => useAppStore((state) => state.evidenceItems)
export const useEssays = () => useAppStore((state) => state.essays)
export const useResume = () => useAppStore((state) => state.resume)
export const useThemeLockEnabled = () => useAppStore((state) => state.themeLockEnabled)
