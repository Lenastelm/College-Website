'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, ChevronLeft, Sparkles, Check, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import { VIBE_QUIZ_QUESTIONS } from '@/lib/validators'
import type { VibeProfile } from '@/lib/validators'

interface VibeQuizProps {
  onComplete?: (profile: VibeProfile) => void
  onClose?: () => void
}

export function VibeQuiz({ onComplete, onClose }: VibeQuizProps) {
  const { setVibeProfile } = useAppStore()
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string | number | string[]>>({})
  const [isComplete, setIsComplete] = useState(false)

  const questions = VIBE_QUIZ_QUESTIONS
  const question = questions[currentQuestion]
  const progress = ((currentQuestion + 1) / questions.length) * 100

  const handleSingleAnswer = useCallback((value: string) => {
    setAnswers(prev => ({ ...prev, [question.id]: value }))
    // Auto-advance after brief delay
    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(prev => prev + 1)
      }
    }, 300)
  }, [currentQuestion, question.id, questions.length])

  const handleSliderChange = useCallback((value: number[]) => {
    setAnswers(prev => ({ ...prev, [question.id]: value[0] }))
  }, [question.id])

  const handleMultiAnswer = useCallback((value: string) => {
    setAnswers(prev => {
      const current = (prev[question.id] as string[]) || []
      if (current.includes(value)) {
        return { ...prev, [question.id]: current.filter(v => v !== value) }
      }
      return { ...prev, [question.id]: [...current, value] }
    })
  }, [question.id])

  const goNext = useCallback(() => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1)
    } else {
      // Complete quiz and convert answers to profile
      const profile = convertAnswersToProfile(answers)
      setVibeProfile(profile)
      
      // Get priority weights from vibe profile
      const filterUpdates = convertVibeToFilters(profile)
      
      // Use setFilters to completely replace filters (not merge)
      // This clears all hard filters and applies only soft priorities
      const { setFilters } = useAppStore.getState()
      setFilters({
        sortBy: 'score',
        sortOrder: 'desc',
        page: 1,
        limit: 20,
        // Only priorities - no hard filters that would block results
        priorities: filterUpdates.priorities as Record<string, number>,
      })
      
      setIsComplete(true)
      onComplete?.(profile)
    }
  }, [currentQuestion, questions.length, answers, setVibeProfile, onComplete])

  const goPrev = useCallback(() => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1)
    }
  }, [currentQuestion])

  const resetQuiz = useCallback(() => {
    setCurrentQuestion(0)
    setAnswers({})
    setIsComplete(false)
  }, [])

  if (isComplete) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-cyan-500/10 rounded-2xl p-8 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-full mx-auto flex items-center justify-center mb-6"
        >
          <Check className="w-10 h-10 text-white" />
        </motion.div>
        
        <h3 className="text-2xl font-bold mb-2">Your Vibe is Set! ✨</h3>
        <p className="text-muted-foreground mb-6">
          We&apos;ll now show you universities that match your personality and preferences.
        </p>
        
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={resetQuiz}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Retake Quiz
          </Button>
          <Button onClick={onClose}>
            <Sparkles className="w-4 h-4 mr-2" />
            See My Matches
          </Button>
        </div>
      </motion.div>
    )
  }

  return (
    <div className="bg-gradient-to-br from-violet-500/5 via-purple-500/5 to-fuchsia-500/5 rounded-2xl overflow-hidden">
      {/* Progress bar */}
      <div className="h-1.5 bg-muted">
        <motion.div
          className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <div className="p-6 md:p-8">
        {/* Question counter */}
        <div className="flex items-center justify-between mb-6">
          <span className="text-sm text-muted-foreground">
            Question {currentQuestion + 1} of {questions.length}
          </span>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              Skip for now
            </Button>
          )}
        </div>

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={question.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-2">{question.text}</h2>
            {question.subtext && (
              <p className="text-muted-foreground mb-6">{question.subtext}</p>
            )}

            {/* Single choice options */}
            {question.type === 'single' && question.options && (
              <div className="grid gap-3 md:grid-cols-2">
                {question.options.map((option, idx) => (
                  <motion.button
                    key={option.value}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    onClick={() => handleSingleAnswer(option.value)}
                    className={cn(
                      'p-4 rounded-xl border-2 text-left transition-all duration-200',
                      'hover:border-primary hover:bg-primary/5',
                      'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                      answers[question.id] === option.value
                        ? 'border-primary bg-primary/10'
                        : 'border-muted bg-card'
                    )}
                  >
                    <span className="text-2xl mr-3">{option.emoji}</span>
                    <span className="font-medium">{option.label}</span>
                  </motion.button>
                ))}
              </div>
            )}

            {/* Multi choice options */}
            {question.type === 'multi' && question.options && (
              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                {question.options.map((option, idx) => {
                  const selected = ((answers[question.id] as string[]) || []).includes(option.value)
                  return (
                    <motion.button
                      key={option.value}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => handleMultiAnswer(option.value)}
                      className={cn(
                        'relative p-3 rounded-xl border-2 text-center transition-all duration-200',
                        'hover:border-primary hover:bg-primary/5',
                        'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
                        selected
                          ? 'border-primary bg-primary/10'
                          : 'border-muted bg-card'
                      )}
                    >
                      <span className="text-2xl block mb-1">{option.emoji}</span>
                      <span className="text-sm font-medium">{option.label}</span>
                      {selected && (
                        <span className="absolute top-1 right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            )}

            {/* Slider */}
            {question.type === 'slider' && (
              <div className="py-8">
                <div className="flex justify-between text-sm text-muted-foreground mb-4">
                  <span>{question.labels?.left}</span>
                  <span>{question.labels?.right}</span>
                </div>
                <Slider
                  value={[typeof answers[question.id] === 'number' ? answers[question.id] as number : 50]}
                  onValueChange={handleSliderChange}
                  max={question.max ?? 100}
                  min={question.min ?? 0}
                  step={question.step ?? 10}
                  className="w-full"
                />
                <div className="text-center mt-4">
                  <Badge variant="outline" className="text-lg px-4 py-1">
                    {typeof answers[question.id] === 'number' 
                      ? (answers[question.id] as number) <= 30 
                        ? question.labels?.left 
                        : (answers[question.id] as number) >= 70 
                          ? question.labels?.right 
                          : 'Balanced'
                      : 'Balanced'}
                  </Badge>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between mt-8">
          <Button
            variant="ghost"
            onClick={goPrev}
            disabled={currentQuestion === 0}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>

          <Button
            onClick={goNext}
            disabled={!answers[question.id] && question.type !== 'slider'}
          >
            {currentQuestion === questions.length - 1 ? (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                See Results
              </>
            ) : (
              <>
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

// Convert quiz answers to VibeProfile
function convertAnswersToProfile(answers: Record<string, string | number | string[]>): VibeProfile {
  const profile: VibeProfile = {
    cityVibe: 0.5,
    socialLife: 0.5,
    weatherPref: 'any',
    academicIntensity: 0.5,
    careerFocus: 'balanced',
    diversityImportance: 0.5,
    athleticsInterest: 0.5,
    artsInterest: 0.5,
    prefersSmallClasses: true,
  }

  // Location preference
  switch (answers.location) {
    case 'city': profile.cityVibe = 0.9; break
    case 'campus': profile.cityVibe = 0.2; break
    case 'nature': profile.cityVibe = 0.1; break
    case 'mixed': profile.cityVibe = 0.5; break
  }

  // Weather preference
  switch (answers.weather) {
    case 'essential': profile.weatherPref = 'warm'; break
    case 'preferred': profile.weatherPref = 'mild'; break
    case 'neutral': profile.weatherPref = 'any'; break
    case 'love-cold': profile.weatherPref = 'cold'; break
  }

  // Social life
  switch (answers.social) {
    case 'active': profile.socialLife = 0.9; break
    case 'moderate': profile.socialLife = 0.6; break
    case 'chill': profile.socialLife = 0.4; break
    case 'focused': profile.socialLife = 0.2; profile.academicIntensity = 0.8; break
  }

  // Career focus
  switch (answers.focus) {
    case 'internships': profile.careerFocus = 'internships'; break
    case 'research': profile.careerFocus = 'research'; profile.academicIntensity = 0.7; break
    case 'creative': profile.careerFocus = 'creative'; profile.artsInterest = 0.8; break
    case 'network': profile.careerFocus = 'balanced'; break
  }

  // Size preference affects class size preference
  switch (answers.size) {
    case 'small': profile.prefersSmallClasses = true; break
    case 'large': profile.prefersSmallClasses = false; break
  }

  // Priorities slider (Price vs Prestige)
  if (typeof answers.priorities === 'number') {
    // Lower = price focus, Higher = prestige focus
    // We'll use this for filter weights
  }

  // Activities
  const activities = (answers.activities as string[]) || []
  if (activities.includes('sports')) profile.athleticsInterest = 0.8
  if (activities.includes('arts')) profile.artsInterest = 0.8
  if (activities.includes('research')) profile.academicIntensity = 0.7

  // Personality
  if (answers.personality === 'introvert') {
    profile.socialLife = Math.max(0.2, profile.socialLife - 0.2)
    profile.prefersSmallClasses = true
  } else if (answers.personality === 'extrovert') {
    profile.socialLife = Math.min(1, profile.socialLife + 0.2)
  }

  return profile
}

// Convert VibeProfile to search filter updates
// NOTE: We only set PRIORITIES (soft preferences), not hard filters
// This ensures universities are always shown, just ranked by preference match
function convertVibeToFilters(profile: VibeProfile): Record<string, unknown> {
  // Build priority weights based on profile - these affect scoring, not filtering
  const priorities: Record<string, number> = {
    outcomes: 0.15,
    cost: 0.15,
    location: 0.1,
    weather: 0.1,
    safety: 0.1,
    size: 0.1,
    programs: 0.1,
  }

  // Adjust weights based on city vibe preference
  if (profile.cityVibe > 0.7) {
    priorities.location = 0.25 // Urban preference - location matters more
  } else if (profile.cityVibe < 0.3) {
    priorities.safety = 0.2 // Rural preference - safety/quiet matters more
  }

  // Weather preference affects weather priority
  if (profile.weatherPref !== 'any') {
    priorities.weather = 0.25
  }

  // Academic intensity affects outcomes priority
  if (profile.academicIntensity > 0.6) {
    priorities.outcomes = 0.3
    priorities.programs = 0.2
  }

  // Career focus adjustments
  if (profile.careerFocus === 'internships') {
    priorities.outcomes = 0.3
    priorities.location = 0.2 // Cities have more internships
  } else if (profile.careerFocus === 'research') {
    priorities.outcomes = 0.25
    priorities.programs = 0.2
  } else if (profile.careerFocus === 'creative') {
    priorities.programs = 0.25
  }

  // Size preference
  if (profile.prefersSmallClasses) {
    priorities.size = 0.2
  }

  // Social life affects size priority (larger = more social options)
  if (profile.socialLife > 0.7) {
    priorities.size = 0.15
  }

  // Normalize priorities to not exceed 1.0 total weight impact
  const totalWeight = Object.values(priorities).reduce((a, b) => a + b, 0)
  if (totalWeight > 1) {
    Object.keys(priorities).forEach(key => {
      priorities[key] = priorities[key] / totalWeight
    })
  }

  return {
    priorities,
    // NO hard filters - all universities shown, just ranked differently
  }
}

export default VibeQuiz
