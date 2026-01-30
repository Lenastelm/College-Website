import type { University } from '@prisma/client'
import type { VibeProfile } from './validators'

export interface UserCriteria {
  gpa?: number | null
  satScore?: number | null
  actScore?: number | null
  budgetMax?: number | null
  preferredStates?: string[]
  preferredRegions?: string[]
  preferredClimate?: 'warm' | 'mild' | 'cold' | null
  sizePreference?: 'small' | 'medium' | 'large' | null
  campusTypePreference?: 'urban' | 'suburban' | 'rural' | null
  acceptanceRateMin?: number | null
  acceptanceRateMax?: number | null
  preferredPrograms?: string[]
  vibeProfile?: VibeProfile | null
  priorities?: {
    cost?: number       // 0-1 weight
    acceptance?: number // 0-1 weight
    weather?: number    // 0-1 weight
    safety?: number     // 0-1 weight
    outcomes?: number   // 0-1 weight
    size?: number       // 0-1 weight
    location?: number   // 0-1 weight
    programs?: number   // 0-1 weight
    vibe?: number       // 0-1 weight for vibe match
  }
}

export interface ScoreBreakdown {
  total: number
  components: {
    name: string
    score: number       // 0-100
    weight: number      // 0-1
    contribution: number // weighted score
    explanation: string
  }[]
  matchCategory: 'reach' | 'match' | 'safety' | null  // null if no user stats entered
  explanation: string
}

const DEFAULT_PRIORITIES = {
  cost: 0.15,
  acceptance: 0.10,
  weather: 0.08,
  safety: 0.07,
  outcomes: 0.15,
  size: 0.05,
  location: 0.10,
  programs: 0.10,
  vibe: 0.20, // Vibe profile is important when quiz is completed
}

// Calculate vibe match score based on quiz answers
function scoreVibe(uni: University, criteria: UserCriteria): { score: number; explanation: string; breakdown: string[] } {
  const vibe = criteria.vibeProfile
  if (!vibe) {
    return { score: 50, explanation: 'Take the Vibe Quiz for personalized matching', breakdown: [] }
  }

  let totalScore = 0
  let factors = 0
  const breakdown: string[] = []
  const matches: string[] = []
  const mismatches: string[] = []

  // 1. City vibe / Campus type (weight: high)
  const campusType = uni.campusType || 'suburban'
  if (vibe.cityVibe > 0.7) {
    // Prefers city
    if (campusType === 'urban') {
      totalScore += 100
      matches.push('urban campus')
    } else if (campusType === 'suburban') {
      totalScore += 50
    } else {
      totalScore += 20
      mismatches.push('not urban')
    }
  } else if (vibe.cityVibe < 0.3) {
    // Prefers quiet/rural
    if (campusType === 'rural') {
      totalScore += 100
      matches.push('rural campus')
    } else if (campusType === 'suburban') {
      totalScore += 70
      matches.push('suburban campus')
    } else {
      totalScore += 30
      mismatches.push('urban (you wanted quiet)')
    }
  } else {
    // Flexible - suburban is ideal
    if (campusType === 'suburban') {
      totalScore += 100
    } else {
      totalScore += 70
    }
  }
  factors++
  breakdown.push(`Location: ${campusType}`)

  // 2. Weather preference (weight: high if specified)
  if (vibe.weatherPref !== 'any') {
    const climate = uni.climateTag || 'mild'
    if (vibe.weatherPref === climate) {
      totalScore += 100
      matches.push(`${climate} climate`)
    } else if (vibe.weatherPref === 'warm' && climate === 'mild') {
      totalScore += 60
    } else if (vibe.weatherPref === 'cold' && climate === 'mild') {
      totalScore += 60
    } else {
      totalScore += 20
      mismatches.push(`${climate} climate (wanted ${vibe.weatherPref})`)
    }
    factors++
    breakdown.push(`Weather: ${climate}`)
  }

  // 3. Social life / School size (weight: high)
  const studentSize = uni.undergradSize || 10000
  if (vibe.socialLife > 0.7) {
    // Wants active social life - prefer larger schools
    if (studentSize > 20000) {
      totalScore += 100
      matches.push('large social scene')
    } else if (studentSize > 10000) {
      totalScore += 70
    } else if (studentSize > 5000) {
      totalScore += 40
    } else {
      totalScore += 20
      mismatches.push('small school (less social)')
    }
  } else if (vibe.socialLife < 0.4) {
    // Wants quieter environment - prefer smaller schools
    if (studentSize < 5000) {
      totalScore += 100
      matches.push('small community')
    } else if (studentSize < 10000) {
      totalScore += 70
    } else {
      totalScore += 40
    }
  } else {
    // Flexible - medium is ideal
    if (studentSize >= 5000 && studentSize <= 20000) {
      totalScore += 80
    } else {
      totalScore += 60
    }
  }
  factors++
  breakdown.push(`Size: ${studentSize.toLocaleString()} students`)

  // 4. Academic intensity (weight: medium)
  const acceptanceRate = uni.acceptanceRate || 0.5
  if (vibe.academicIntensity > 0.6) {
    // Wants rigorous academics
    if (acceptanceRate < 0.2) {
      totalScore += 100
      matches.push('highly selective')
    } else if (acceptanceRate < 0.4) {
      totalScore += 80
      matches.push('selective')
    } else if (acceptanceRate < 0.6) {
      totalScore += 50
    } else {
      totalScore += 30
    }
  } else if (vibe.academicIntensity < 0.4) {
    // Prefers less pressure
    if (acceptanceRate > 0.6) {
      totalScore += 90
      matches.push('relaxed admissions')
    } else if (acceptanceRate > 0.4) {
      totalScore += 70
    } else {
      totalScore += 40
    }
  } else {
    // Balanced - moderate selectivity preferred
    if (acceptanceRate >= 0.3 && acceptanceRate <= 0.6) {
      totalScore += 80
    } else {
      totalScore += 60
    }
  }
  factors++

  // 5. Career focus (weight: medium)
  const isResearchUni = uni.carnegieClass?.toLowerCase().includes('research') || 
                        uni.carnegieClass?.toLowerCase().includes('doctoral')
  const isUrban = campusType === 'urban'
  const hasArtPrograms = uni.programs?.some(p => 
    ['Art & Design', 'Music', 'Film & Media', 'Fashion', 'Theater'].some(art => p.includes(art))
  )

  if (vibe.careerFocus === 'internships') {
    if (isUrban) {
      totalScore += 100
      matches.push('urban for internships')
    } else if (campusType === 'suburban') {
      totalScore += 60
    } else {
      totalScore += 30
    }
    factors++
  } else if (vibe.careerFocus === 'research') {
    if (isResearchUni) {
      totalScore += 100
      matches.push('research university')
    } else {
      totalScore += 40
    }
    factors++
  } else if (vibe.careerFocus === 'creative') {
    if (hasArtPrograms) {
      totalScore += 100
      matches.push('arts programs')
    } else {
      totalScore += 40
    }
    factors++
  }

  // 6. Small classes preference
  if (vibe.prefersSmallClasses) {
    if (studentSize < 5000) {
      totalScore += 100
      matches.push('small classes')
    } else if (studentSize < 10000) {
      totalScore += 60
    } else {
      totalScore += 30
    }
    factors++
  }

  // 7. Athletics interest
  if (vibe.athleticsInterest > 0.6) {
    if (studentSize > 15000) {
      totalScore += 90
      matches.push('D1 athletics')
    } else if (studentSize > 5000) {
      totalScore += 60
    } else {
      totalScore += 30
    }
    factors++
  }

  // 8. Arts interest
  if (vibe.artsInterest > 0.6) {
    if (hasArtPrograms) {
      totalScore += 100
      matches.push('arts scene')
    } else {
      totalScore += 40
    }
    factors++
  }

  // Calculate final score
  const finalScore = factors > 0 ? Math.round(totalScore / factors) : 50
  
  // Generate explanation
  let explanation = ''
  if (matches.length > 0) {
    explanation = `✓ ${matches.slice(0, 3).join(', ')}`
    if (mismatches.length > 0) {
      explanation += ` • ✗ ${mismatches.slice(0, 2).join(', ')}`
    }
  } else if (mismatches.length > 0) {
    explanation = `✗ ${mismatches.join(', ')}`
  } else {
    explanation = 'Moderate vibe match'
  }

  return { score: finalScore, explanation, breakdown }
}

function normalize(value: number, min: number, max: number, invert = false): number {
  if (max === min) return 50
  const normalized = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100))
  return invert ? 100 - normalized : normalized
}

function scoreCost(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  const cost = uni.avgNetPrice ?? uni.tuitionOutState ?? uni.totalCostOutState
  if (cost == null) {
    return { score: 50, explanation: 'No cost data available' }
  }
  
  if (criteria.budgetMax) {
    if (cost <= criteria.budgetMax) {
      const score = normalize(cost, 0, criteria.budgetMax, true)
      return { 
        score: Math.max(70, score), 
        explanation: `Cost ($${cost.toLocaleString()}) is within your budget of $${criteria.budgetMax.toLocaleString()}` 
      }
    } else {
      const overBudget = ((cost - criteria.budgetMax) / criteria.budgetMax) * 100
      const score = Math.max(0, 50 - overBudget)
      return { 
        score, 
        explanation: `Cost ($${cost.toLocaleString()}) exceeds your budget by ${Math.round(overBudget)}%` 
      }
    }
  }
  
  // General scoring without budget: lower is better, typical range $10k-$80k
  const score = normalize(cost, 10000, 80000, true)
  return { score, explanation: `Annual cost: $${cost.toLocaleString()}` }
}

function scoreAcceptance(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  const rate = uni.acceptanceRate
  if (rate == null) {
    return { score: 50, explanation: 'No acceptance rate data available' }
  }
  
  const ratePercent = Math.round(rate * 100)
  
  // Check if within user's desired range
  if (criteria.acceptanceRateMin != null && rate < criteria.acceptanceRateMin) {
    return { 
      score: 30, 
      explanation: `Acceptance rate (${ratePercent}%) is below your minimum preference` 
    }
  }
  if (criteria.acceptanceRateMax != null && rate > criteria.acceptanceRateMax) {
    return { 
      score: 30, 
      explanation: `Acceptance rate (${ratePercent}%) exceeds your maximum preference` 
    }
  }
  
  // Higher acceptance = better chances, but also factor in user's academic profile
  if (criteria.gpa || criteria.satScore || criteria.actScore) {
    // Estimate match based on user stats
    const userStrength = estimateUserStrength(criteria)
    const uniSelectivity = 1 - rate
    const fit = 1 - Math.abs(userStrength - uniSelectivity)
    const score = fit * 100
    return { 
      score, 
      explanation: `${ratePercent}% acceptance rate - ${fit > 0.7 ? 'good match' : fit > 0.4 ? 'reasonable match' : 'may be challenging'} for your profile` 
    }
  }
  
  // Without user stats, moderate acceptance rates score highest (more realistic options)
  const idealRate = 0.4
  const distance = Math.abs(rate - idealRate)
  const score = (1 - distance) * 100
  return { score, explanation: `${ratePercent}% acceptance rate` }
}

function estimateUserStrength(criteria: UserCriteria): number {
  let strength = 0.5
  let factors = 0
  
  if (criteria.gpa) {
    const gpaScore = (criteria.gpa - 2.0) / 2.0 // 2.0-4.0 range
    strength += Math.max(0, Math.min(1, gpaScore))
    factors++
  }
  
  if (criteria.satScore) {
    const satScore = (criteria.satScore - 800) / 800 // 800-1600 range
    strength += Math.max(0, Math.min(1, satScore))
    factors++
  }
  
  if (criteria.actScore) {
    const actScore = (criteria.actScore - 12) / 24 // 12-36 range
    strength += Math.max(0, Math.min(1, actScore))
    factors++
  }
  
  return factors > 0 ? strength / factors : 0.5
}

// Calculate admission chance based on user stats vs university stats
function calculateAdmissionChance(uni: University, criteria: UserCriteria): number | null {
  let totalChance = 0
  let factors = 0
  
  // Compare SAT scores
  if (criteria.satScore && uni.satMath25 && uni.satMath75 && uni.satReading25 && uni.satReading75) {
    const uniSatMin = uni.satMath25 + uni.satReading25
    const uniSatMax = uni.satMath75 + uni.satReading75
    const uniSatMid = (uniSatMin + uniSatMax) / 2
    
    if (criteria.satScore >= uniSatMax) {
      // Above 75th percentile - very good chance
      totalChance += 0.85
    } else if (criteria.satScore >= uniSatMid) {
      // Above median - good chance
      totalChance += 0.65
    } else if (criteria.satScore >= uniSatMin) {
      // Between 25th and 50th percentile - moderate chance
      totalChance += 0.4
    } else {
      // Below 25th percentile - low chance
      const deficit = (uniSatMin - criteria.satScore) / uniSatMin
      totalChance += Math.max(0.1, 0.3 - deficit)
    }
    factors++
  }
  
  // Compare ACT scores
  if (criteria.actScore && uni.actComposite25 && uni.actComposite75) {
    const uniActMid = (uni.actComposite25 + uni.actComposite75) / 2
    
    if (criteria.actScore >= uni.actComposite75) {
      totalChance += 0.85
    } else if (criteria.actScore >= uniActMid) {
      totalChance += 0.65
    } else if (criteria.actScore >= uni.actComposite25) {
      totalChance += 0.4
    } else {
      totalChance += 0.15
    }
    factors++
  }
  
  // Compare GPA (estimate - most unis want 3.5+ for selective schools)
  if (criteria.gpa) {
    const acceptanceRate = uni.acceptanceRate ?? 0.5
    
    // More selective schools have higher GPA requirements
    const estimatedMinGPA = acceptanceRate < 0.15 ? 3.9 
      : acceptanceRate < 0.3 ? 3.7
      : acceptanceRate < 0.5 ? 3.3
      : 3.0
    
    if (criteria.gpa >= estimatedMinGPA + 0.2) {
      totalChance += 0.8
    } else if (criteria.gpa >= estimatedMinGPA) {
      totalChance += 0.6
    } else if (criteria.gpa >= estimatedMinGPA - 0.3) {
      totalChance += 0.35
    } else {
      totalChance += 0.15
    }
    factors++
  }
  
  // Factor in base acceptance rate
  if (uni.acceptanceRate != null && factors > 0) {
    // Weight the calculated chance with acceptance rate
    const calculatedChance = totalChance / factors
    // Blend: 70% user stats comparison, 30% acceptance rate
    return calculatedChance * 0.7 + uni.acceptanceRate * 0.3
  }
  
  return factors > 0 ? totalChance / factors : null
}

function scoreWeather(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  if (!criteria.preferredClimate || !uni.climateTag) {
    return { score: 50, explanation: 'No climate preference set' }
  }
  
  const climateMatch = uni.climateTag === criteria.preferredClimate
  if (climateMatch) {
    return { 
      score: 100, 
      explanation: `Climate matches your preference: ${uni.climateTag}` 
    }
  }
  
  // Partial match scoring
  const climateOrder = ['cold', 'mild', 'warm']
  const preferredIdx = climateOrder.indexOf(criteria.preferredClimate)
  const actualIdx = climateOrder.indexOf(uni.climateTag)
  const diff = Math.abs(preferredIdx - actualIdx)
  
  const score = diff === 1 ? 60 : 30
  return { 
    score, 
    explanation: `Climate is ${uni.climateTag} (you preferred ${criteria.preferredClimate})` 
  }
}

function scoreSafety(uni: University): { score: number; explanation: string } {
  if (uni.safetyScore != null) {
    return { 
      score: uni.safetyScore, 
      explanation: `Safety score: ${uni.safetyScore}/100` 
    }
  }
  
  if (uni.crimeRate != null) {
    const score = normalize(uni.crimeRate, 0, 50, true)
    return { 
      score, 
      explanation: `Campus crime rate: ${uni.crimeRate.toFixed(1)} per 1000 students` 
    }
  }
  
  return { score: 50, explanation: 'No safety data available' }
}

function scoreOutcomes(uni: University): { score: number; explanation: string } {
  let score = 50
  const factors: string[] = []
  let count = 0
  
  if (uni.graduationRate6yr != null) {
    const gradScore = uni.graduationRate6yr * 100
    score += gradScore
    factors.push(`${Math.round(uni.graduationRate6yr * 100)}% graduation rate`)
    count++
  }
  
  if (uni.medianEarnings10yr != null) {
    // Typical range $30k-$100k
    const earningsScore = normalize(uni.medianEarnings10yr, 30000, 100000)
    score += earningsScore
    factors.push(`$${uni.medianEarnings10yr.toLocaleString()} median salary`)
    count++
  }
  
  if (uni.retentionRate != null) {
    const retentionScore = uni.retentionRate * 100
    score += retentionScore
    factors.push(`${Math.round(uni.retentionRate * 100)}% retention`)
    count++
  }
  
  if (count > 0) {
    score = score / (count + 1) // +1 because we started at 50
    return { 
      score, 
      explanation: factors.join(', ') || 'Outcomes data available' 
    }
  }
  
  return { score: 50, explanation: 'Limited outcomes data' }
}

function scoreSize(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  if (!criteria.sizePreference || uni.undergradSize == null) {
    return { score: 50, explanation: 'No size preference set' }
  }
  
  const actualSize = uni.sizeCategory ?? (
    uni.undergradSize < 5000 ? 'small' : 
    uni.undergradSize < 15000 ? 'medium' : 'large'
  )
  
  if (actualSize === criteria.sizePreference) {
    return { 
      score: 100, 
      explanation: `${actualSize} campus (${uni.undergradSize?.toLocaleString()} students) matches your preference` 
    }
  }
  
  return { 
    score: 50, 
    explanation: `${actualSize} campus (${uni.undergradSize?.toLocaleString()} students)` 
  }
}

function scoreLocation(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  let score = 50
  const matches: string[] = []
  
  // State preference
  if (criteria.preferredStates?.length && criteria.preferredStates.includes(uni.state)) {
    score += 25
    matches.push(`in preferred state (${uni.state})`)
  }
  
  // Region preference
  if (criteria.preferredRegions?.length && uni.region && criteria.preferredRegions.includes(uni.region)) {
    score += 15
    matches.push(`in preferred region (${uni.region})`)
  }
  
  // Campus type
  if (criteria.campusTypePreference && uni.campusType === criteria.campusTypePreference) {
    score += 10
    matches.push(`${uni.campusType} campus`)
  }
  
  if (matches.length === 0) {
    return { 
      score: 50, 
      explanation: `Located in ${uni.city}, ${uni.state}` 
    }
  }
  
  return { 
    score: Math.min(100, score), 
    explanation: matches.join(', ') 
  }
}

function scorePrograms(uni: University, criteria: UserCriteria): { score: number; explanation: string } {
  if (!criteria.preferredPrograms?.length || !uni.programs?.length) {
    return { score: 50, explanation: 'No program preferences set' }
  }
  
  const matches = criteria.preferredPrograms.filter(p => 
    uni.programs.some(up => up.toLowerCase().includes(p.toLowerCase()))
  )
  
  if (matches.length === 0) {
    return { 
      score: 20, 
      explanation: `Does not offer your preferred programs` 
    }
  }
  
  const matchRatio = matches.length / criteria.preferredPrograms.length
  const score = 50 + (matchRatio * 50)
  
  return { 
    score, 
    explanation: `Offers: ${matches.join(', ')}` 
  }
}

export function calculateScore(uni: University, criteria: UserCriteria): ScoreBreakdown {
  const priorities = { ...DEFAULT_PRIORITIES, ...criteria.priorities }
  
  // Normalize priorities to sum to 1
  const totalWeight = Object.values(priorities).reduce((a, b) => a + b, 0)
  const normalizedPriorities = Object.fromEntries(
    Object.entries(priorities).map(([k, v]) => [k, v / totalWeight])
  ) as typeof priorities
  
  const components: ScoreBreakdown['components'] = []
  
  // Cost
  const costResult = scoreCost(uni, criteria)
  components.push({
    name: 'Cost',
    score: costResult.score,
    weight: normalizedPriorities.cost,
    contribution: costResult.score * normalizedPriorities.cost,
    explanation: costResult.explanation,
  })
  
  // Acceptance
  const acceptanceResult = scoreAcceptance(uni, criteria)
  components.push({
    name: 'Acceptance',
    score: acceptanceResult.score,
    weight: normalizedPriorities.acceptance,
    contribution: acceptanceResult.score * normalizedPriorities.acceptance,
    explanation: acceptanceResult.explanation,
  })
  
  // Weather
  const weatherResult = scoreWeather(uni, criteria)
  components.push({
    name: 'Weather',
    score: weatherResult.score,
    weight: normalizedPriorities.weather,
    contribution: weatherResult.score * normalizedPriorities.weather,
    explanation: weatherResult.explanation,
  })
  
  // Safety
  const safetyResult = scoreSafety(uni)
  components.push({
    name: 'Safety',
    score: safetyResult.score,
    weight: normalizedPriorities.safety,
    contribution: safetyResult.score * normalizedPriorities.safety,
    explanation: safetyResult.explanation,
  })
  
  // Outcomes
  const outcomesResult = scoreOutcomes(uni)
  components.push({
    name: 'Outcomes',
    score: outcomesResult.score,
    weight: normalizedPriorities.outcomes,
    contribution: outcomesResult.score * normalizedPriorities.outcomes,
    explanation: outcomesResult.explanation,
  })
  
  // Size
  const sizeResult = scoreSize(uni, criteria)
  components.push({
    name: 'Size',
    score: sizeResult.score,
    weight: normalizedPriorities.size,
    contribution: sizeResult.score * normalizedPriorities.size,
    explanation: sizeResult.explanation,
  })
  
  // Location
  const locationResult = scoreLocation(uni, criteria)
  components.push({
    name: 'Location',
    score: locationResult.score,
    weight: normalizedPriorities.location,
    contribution: locationResult.score * normalizedPriorities.location,
    explanation: locationResult.explanation,
  })
  
  // Programs
  const programsResult = scorePrograms(uni, criteria)
  components.push({
    name: 'Programs',
    score: programsResult.score,
    weight: normalizedPriorities.programs,
    contribution: programsResult.score * normalizedPriorities.programs,
    explanation: programsResult.explanation,
  })
  
  // Vibe Match (from quiz)
  const vibeResult = scoreVibe(uni, criteria)
  const vibeWeight = criteria.vibeProfile ? normalizedPriorities.vibe : 0
  if (criteria.vibeProfile) {
    components.push({
      name: 'Vibe Match',
      score: vibeResult.score,
      weight: vibeWeight,
      contribution: vibeResult.score * vibeWeight,
      explanation: vibeResult.explanation,
    })
  }
  
  const total = Math.round(components.reduce((sum, c) => sum + c.contribution, 0))
  
  // Determine match category based on user stats vs university stats
  // Only show Reach/Match/Safety if user has entered their stats
  let matchCategory: 'reach' | 'match' | 'safety' | null = null
  
  const hasUserStats = !!(criteria.gpa || criteria.satScore || criteria.actScore)
  
  if (hasUserStats) {
    const admissionChance = calculateAdmissionChance(uni, criteria)
    
    if (admissionChance !== null) {
      // Use calculated admission chance
      if (admissionChance < 0.3) {
        matchCategory = 'reach'
      } else if (admissionChance > 0.7) {
        matchCategory = 'safety'
      } else {
        matchCategory = 'match'
      }
    }
  }
  // If no user stats, matchCategory stays null - no Reach/Match/Safety shown
  
  // Generate overall explanation
  const topFactors = components
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map(c => c.explanation)
    .filter(e => !e.includes('No ') && !e.includes('Limited'))
  
  const explanation = topFactors.length > 0 
    ? topFactors.join(' • ')
    : `Overall match score: ${total}/100`
  
  return {
    total,
    components: components.sort((a, b) => b.contribution - a.contribution),
    matchCategory,
    explanation,
  }
}

export function categorizeMatches(
  universities: Array<{ university: University; score: ScoreBreakdown }>
): {
  reach: typeof universities
  match: typeof universities
  safety: typeof universities
  uncategorized: typeof universities
} {
  const reach = universities.filter(u => u.score.matchCategory === 'reach')
  const match = universities.filter(u => u.score.matchCategory === 'match')
  const safety = universities.filter(u => u.score.matchCategory === 'safety')
  const uncategorized = universities.filter(u => u.score.matchCategory === null)
  
  return { reach, match, safety, uncategorized }
}

export function getTopRecommendations(
  universities: Array<{ university: University; score: ScoreBreakdown }>,
  count: number = 10
): {
  reach: typeof universities
  match: typeof universities
  safety: typeof universities
} {
  const { reach, match, safety, uncategorized } = categorizeMatches(universities)
  
  // Sort each category by score
  reach.sort((a, b) => b.score.total - a.score.total)
  match.sort((a, b) => b.score.total - a.score.total)
  safety.sort((a, b) => b.score.total - a.score.total)
  uncategorized.sort((a, b) => b.score.total - a.score.total)
  
  // If no user stats provided, all will be uncategorized - show as sorted list
  if (reach.length === 0 && match.length === 0 && safety.length === 0 && uncategorized.length > 0) {
    // Distribute uncategorized by score tiers
    const topCount = Math.min(count, uncategorized.length)
    return {
      reach: [],
      match: uncategorized.slice(0, topCount), // Show all as "match" without categorization
      safety: [],
    }
  }
  
  // Return balanced recommendations: 3 reach, 4 match, 3 safety
  const reachCount = Math.min(3, reach.length)
  const safetyCount = Math.min(3, safety.length)
  const matchCount = Math.min(count - reachCount - safetyCount, match.length)
  
  return {
    reach: reach.slice(0, reachCount),
    match: match.slice(0, matchCount),
    safety: safety.slice(0, safetyCount),
  }
}
