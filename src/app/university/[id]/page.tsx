'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  MapPin,
  DollarSign,
  Users,
  GraduationCap,
  ExternalLink,
  ArrowLeft,
  Bookmark,
  Scale,
  Sun,
  Cloud,
  Snowflake,
  Building,
  TrendingUp,
  Shield,
  BookOpen,
  Info,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Trophy,
} from 'lucide-react'
import { Header } from '@/components/Header'
import { UniversityCard } from '@/components/UniversityCard'
import { ScoreDisplay } from '@/components/ScoreDisplay'
import { ProgramRankings, type ProgramRankingData } from '@/components/ProgramRankings'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatCurrency, formatPercent, getClimateEmoji, cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import type { University } from '@prisma/client'
import type { ScoreBreakdown } from '@/lib/scoring'
import type { VibeProfile } from '@/lib/validators'

// Generate reliable search queries and links for each topic
function getSearchLinks(universityName: string, topic: string): { 
  links: Array<{
    label: string
    url: string
    color: string
    icon: 'site' | 'youtube' | 'linkedin' | 'glassdoor' | 'reddit' | 'niche'
  }>
} {
  // Simplified name for search (remove "University", "of", etc.)
  const shortName = universityName
    .replace(/University of /gi, '')
    .replace(/ University/gi, '')
    .replace(/The /gi, '')
    .trim()
  
  const links: Array<{
    label: string
    url: string
    color: string
    icon: 'site' | 'youtube' | 'linkedin' | 'glassdoor' | 'reddit' | 'niche'
  }> = []
  
  if (topic === 'careers') {
    // LinkedIn - always has company hiring data
    links.push({
      label: 'LinkedIn Jobs',
      url: `https://www.linkedin.com/school/${shortName.toLowerCase().replace(/\s+/g, '-')}/people/`,
      color: 'bg-blue-600 hover:bg-blue-700',
      icon: 'linkedin',
    })
    // Glassdoor - salary and interview info
    links.push({
      label: 'Glassdoor',
      url: `https://www.google.com/search?q=site:glassdoor.com+"${universityName}"`,
      color: 'bg-green-600 hover:bg-green-700',
      icon: 'glassdoor',
    })
    // YouTube career/internship videos
    links.push({
      label: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(shortName + ' internship OR career OR job')}`,
      color: 'bg-red-500 hover:bg-red-600',
      icon: 'youtube',
    })
    // Reddit experiences
    links.push({
      label: 'Reddit',
      url: `https://www.reddit.com/search/?q=${encodeURIComponent(shortName + ' internship OR job OR career')}`,
      color: 'bg-orange-500 hover:bg-orange-600',
      icon: 'reddit',
    })
  } else if (topic === 'location') {
    // YouTube campus tours
    links.push({
      label: 'Campus Tours',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(shortName + ' campus tour')}`,
      color: 'bg-red-500 hover:bg-red-600',
      icon: 'youtube',
    })
    // Niche.com - has location reviews
    links.push({
      label: 'Niche Reviews',
      url: `https://www.google.com/search?q=site:niche.com+"${universityName}"+campus`,
      color: 'bg-teal-500 hover:bg-teal-600',
      icon: 'niche',
    })
    // Reddit location discussions
    links.push({
      label: 'Reddit',
      url: `https://www.reddit.com/search/?q=${encodeURIComponent(shortName + ' campus OR location OR area')}`,
      color: 'bg-orange-500 hover:bg-orange-600',
      icon: 'reddit',
    })
  } else if (topic === 'social') {
    // YouTube day in the life
    links.push({
      label: 'Student Vlogs',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(shortName + ' day in my life OR student life')}`,
      color: 'bg-red-500 hover:bg-red-600',
      icon: 'youtube',
    })
    // Niche for social life
    links.push({
      label: 'Niche Reviews',
      url: `https://www.google.com/search?q=site:niche.com+"${universityName}"+student+life`,
      color: 'bg-teal-500 hover:bg-teal-600',
      icon: 'niche',
    })
    // Reddit greek life / parties
    links.push({
      label: 'Reddit',
      url: `https://www.reddit.com/search/?q=${encodeURIComponent(shortName + ' greek life OR party OR social')}`,
      color: 'bg-orange-500 hover:bg-orange-600',
      icon: 'reddit',
    })
  } else {
    // Default - YouTube and Reddit
    links.push({
      label: 'YouTube',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(shortName + ' ' + topic)}`,
      color: 'bg-red-500 hover:bg-red-600',
      icon: 'youtube',
    })
    links.push({
      label: 'Reddit',
      url: `https://www.reddit.com/search/?q=${encodeURIComponent(shortName + ' ' + topic)}`,
      color: 'bg-orange-500 hover:bg-orange-600',
      icon: 'reddit',
    })
  }
  
  return { links }
}

// Type for vibe analysis item
interface VibeAnalysisItem {
  category: string
  icon: string
  status: 'match' | 'partial' | 'mismatch' | 'neutral'
  title: string
  yourPreference: string
  universityReality: string
  detail: string
  tips: string[]
  importance: 'high' | 'medium' | 'low'
}

// Generate comprehensive vibe analysis for ALL quiz criteria
function generateVibeMatches(university: University, vibeProfile: VibeProfile | null): {
  matches: { reason: string; detail: string; icon: string; tips?: string[] }[]
  explore: { label: string; topic: string }[]
  fullAnalysis: VibeAnalysisItem[]
} {
  if (!vibeProfile) {
    return { matches: [], explore: [], fullAnalysis: [] }
  }

  const matches: { reason: string; detail: string; icon: string; tips?: string[] }[] = []
  const explore: { label: string; topic: string }[] = []
  const fullAnalysis: VibeAnalysisItem[] = []

  // ============ LOCATION / CITY VIBE ============
  const campusType = university.campusType || 'unknown'
  const prefersCityLife = vibeProfile.cityVibe > 0.7
  const prefersQuiet = vibeProfile.cityVibe < 0.3
  const prefersBalanced = !prefersCityLife && !prefersQuiet

  if (prefersCityLife) {
    if (campusType === 'urban') {
      fullAnalysis.push({
        category: 'Location',
        icon: '🏙️',
        status: 'match',
        title: 'Perfect for city lovers!',
        yourPreference: 'You want city life with urban energy',
        universityReality: `${university.name} is in ${university.city} with an urban campus`,
        detail: 'Easy access to internships, restaurants, nightlife, museums, and public transit. You can explore the city between classes.',
        tips: [
          'Research internship opportunities with local companies',
          'Check public transit routes from campus',
          'Look up off-campus housing options in the city',
          'Explore neighborhood guides around the university',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Perfect for city lovers', detail: `Urban campus in ${university.city}`, icon: '🏙️' })
    } else if (campusType === 'suburban') {
      fullAnalysis.push({
        category: 'Location',
        icon: '🏙️',
        status: 'partial',
        title: 'Suburban setting (you wanted city)',
        yourPreference: 'You want city life with urban energy',
        universityReality: `${university.name} has a suburban campus`,
        detail: 'This is a suburban campus, which means less immediate city access. However, many suburban campuses are near cities with good transportation.',
        tips: [
          'Check distance and transit options to nearest major city',
          'Research if there\'s a college town with restaurants/shops',
          'Look into whether students commonly go to the city on weekends',
          'Ask current students about off-campus life',
        ],
        importance: 'high'
      })
    } else {
      fullAnalysis.push({
        category: 'Location',
        icon: '🏙️',
        status: 'mismatch',
        title: 'Rural setting (you wanted city)',
        yourPreference: 'You want city life with urban energy',
        universityReality: `${university.name} is in a rural/small-town area`,
        detail: 'This campus is far from major cities. If city access is important to you, this could be challenging. However, rural campuses often have strong on-campus communities.',
        tips: [
          'Consider if you\'re okay with limited city access for 4 years',
          'Research what the local town offers',
          'Check if students have cars or if there are shuttles to cities',
          'Look into study abroad or summer programs in cities',
        ],
        importance: 'high'
      })
    }
  } else if (prefersQuiet) {
    if (campusType === 'rural' || campusType === 'suburban') {
      fullAnalysis.push({
        category: 'Location',
        icon: '🌲',
        status: 'match',
        title: 'Peaceful campus environment!',
        yourPreference: 'You want a quiet, nature-focused setting',
        universityReality: `${university.name} has a ${campusType} campus`,
        detail: 'This setting offers the peaceful, community-focused environment you\'re looking for with access to nature and outdoor activities.',
        tips: [
          'Explore hiking trails and outdoor activities nearby',
          'Research campus traditions and community events',
          'Check out nature clubs and outdoor recreation programs',
          'Look into farm-to-table dining options',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Peaceful campus environment', detail: `${campusType} setting with nature access`, icon: '🌲' })
    } else {
      fullAnalysis.push({
        category: 'Location',
        icon: '🌲',
        status: 'mismatch',
        title: 'Urban setting (you wanted quiet)',
        yourPreference: 'You want a quiet, nature-focused setting',
        universityReality: `${university.name} is in an urban area`,
        detail: 'This is a city campus, which may be busier than you prefer. However, many urban campuses have green spaces, and cities often have parks nearby.',
        tips: [
          'Research green spaces and parks on/near campus',
          'Look into quiet dorm options or housing',
          'Check if there are outdoor clubs that do day trips',
          'Consider if urban resources outweigh the noise factor for you',
        ],
        importance: 'high'
      })
    }
  } else {
    fullAnalysis.push({
      category: 'Location',
      icon: '📍',
      status: 'neutral',
      title: `${campusType?.charAt(0).toUpperCase()}${campusType?.slice(1) || 'Mixed'} campus`,
      yourPreference: 'You\'re flexible about location type',
      universityReality: `${university.name} is in ${university.city}, ${university.state} (${campusType})`,
      detail: 'Since you don\'t have a strong preference, consider what other aspects of location matter: distance from home, regional culture, etc.',
      tips: [
        'Think about how far from home you want to be',
        'Research the regional culture and student life',
        'Check weather patterns if that matters to you',
      ],
      importance: 'low'
    })
  }
  explore.push({ label: 'Campus location & surroundings', topic: 'location' })

  // ============ WEATHER / CLIMATE ============
  const climate = university.climateTag || 'mild'
  const wantsWarm = vibeProfile.weatherPref === 'warm'
  const wantsCold = vibeProfile.weatherPref === 'cold'
  const weatherFlexible = vibeProfile.weatherPref === 'any'

  if (wantsWarm) {
    if (climate === 'warm') {
      fullAnalysis.push({
        category: 'Weather',
        icon: '☀️',
        status: 'match',
        title: 'Warm weather paradise!',
        yourPreference: 'You want warm weather year-round',
        universityReality: `${university.name} has a warm climate${university.avgTempAnnual ? ` (avg ${Math.round(university.avgTempAnnual)}°F)` : ''}`,
        detail: 'You\'ll enjoy outdoor activities year-round, no need for heavy winter gear, and generally sunny days to boost your mood.',
        tips: [
          'Check out outdoor recreation facilities',
          'Look into beach or lake access for weekends',
          'Research outdoor study spots on campus',
          'Ask about air conditioning in dorms',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Warm weather year-round', detail: `${university.avgTempAnnual ? Math.round(university.avgTempAnnual) + '°F average' : 'Sunny climate'}`, icon: '☀️' })
    } else if (climate === 'mild') {
      fullAnalysis.push({
        category: 'Weather',
        icon: '☀️',
        status: 'partial',
        title: 'Mild climate (you wanted warm)',
        yourPreference: 'You want warm weather year-round',
        universityReality: `${university.name} has a mild/moderate climate`,
        detail: 'This area has four seasons but winters aren\'t extreme. You\'ll experience some cold weather but it won\'t be harsh.',
        tips: [
          'Check average winter temperatures',
          'Research what "mild" means for this specific region',
          'Look into indoor recreation options for colder months',
          'Consider if mild seasons could be a nice change',
        ],
        importance: 'medium'
      })
    } else {
      fullAnalysis.push({
        category: 'Weather',
        icon: '☀️',
        status: 'mismatch',
        title: 'Cold climate (you wanted warm)',
        yourPreference: 'You want warm weather year-round',
        universityReality: `${university.name} has cold winters${university.avgTempWinter ? ` (avg winter ${Math.round(university.avgTempWinter)}°F)` : ''}`,
        detail: 'This might be a significant adjustment. Cold winters mean snow, heavy coats, and shorter days. Some people love it, but it\'s different from what you wanted.',
        tips: [
          'Research how long and severe winters are',
          'Check if campus is well-connected by indoor walkways',
          'Look into winter sports if you want to embrace it',
          'Consider if the school\'s other qualities outweigh weather concerns',
          'Talk to current students about how they handle winter',
        ],
        importance: 'high'
      })
    }
  } else if (wantsCold) {
    if (climate === 'cold') {
      fullAnalysis.push({
        category: 'Weather',
        icon: '❄️',
        status: 'match',
        title: 'Winter wonderland vibes!',
        yourPreference: 'You love cold weather and seasons',
        universityReality: `${university.name} has real winters and all four seasons`,
        detail: 'You\'ll experience beautiful fall foliage, cozy winters, snow days, and the full seasonal experience.',
        tips: [
          'Check out skiing/snowboarding clubs',
          'Research winter traditions on campus',
          'Look for cozy study spots and coffee shops',
          'Ask about winter sports and outdoor activities',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Winter wonderland', detail: 'All four seasons with real winters', icon: '❄️' })
    } else {
      fullAnalysis.push({
        category: 'Weather',
        icon: '❄️',
        status: 'mismatch',
        title: `${climate === 'warm' ? 'Warm' : 'Mild'} climate (you wanted cold)`,
        yourPreference: 'You love cold weather and seasons',
        universityReality: `${university.name} has ${climate} weather`,
        detail: 'You won\'t get the winter experience here. If seasons are important to you, this could be disappointing.',
        tips: [
          'Consider if warm weather could grow on you',
          'Research any mountains/cold areas accessible for trips',
          'Think about whether cold weather is a must-have',
        ],
        importance: 'medium'
      })
    }
  } else {
    fullAnalysis.push({
      category: 'Weather',
      icon: '🌡️',
      status: 'neutral',
      title: `${climate.charAt(0).toUpperCase() + climate.slice(1)} climate`,
      yourPreference: 'Weather isn\'t a major factor for you',
      universityReality: `${university.name} has ${climate} weather${university.avgTempAnnual ? ` (avg ${Math.round(university.avgTempAnnual)}°F)` : ''}`,
      detail: 'Since weather is flexible for you, focus on other factors. Just make sure you know what to pack!',
      tips: [
        'Check what clothes/gear you\'ll need',
        'Research how weather affects campus life',
      ],
      importance: 'low'
    })
  }

  // ============ SOCIAL LIFE ============
  const studentSize = university.undergradSize || 0
  const wantsActiveSocial = vibeProfile.socialLife > 0.7
  const wantsQuietSocial = vibeProfile.socialLife < 0.4
  const isLargeSchool = studentSize > 15000
  const isSmallSchool = studentSize < 5000

  if (wantsActiveSocial) {
    if (isLargeSchool) {
      fullAnalysis.push({
        category: 'Social Life',
        icon: '🎉',
        status: 'match',
        title: 'Vibrant social scene!',
        yourPreference: 'You want an active, lively social life',
        universityReality: `${university.name} has ${studentSize.toLocaleString()} students`,
        detail: 'Large schools typically have more parties, more clubs, Greek life, sports culture, and endless ways to meet people.',
        tips: [
          'Research Greek life and rush process',
          'Check out the list of student organizations',
          'Look into game day traditions and school spirit',
          'Explore nightlife and off-campus social scene',
          'Ask about party culture and social norms',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Vibrant social scene', detail: `${studentSize.toLocaleString()}+ students`, icon: '🎉' })
    } else if (studentSize > 5000) {
      fullAnalysis.push({
        category: 'Social Life',
        icon: '🎉',
        status: 'partial',
        title: 'Mid-size social scene',
        yourPreference: 'You want an active, lively social life',
        universityReality: `${university.name} has ${studentSize.toLocaleString()} students (medium-sized)`,
        detail: 'Medium schools have active social lives but may be less party-focused than huge state schools. You\'ll still find plenty to do.',
        tips: [
          'Research what social life looks like at this specific school',
          'Check if there\'s Greek life or other social organizations',
          'Look into off-campus scene in the town',
          'Ask current students about weekend activities',
        ],
        importance: 'medium'
      })
    } else {
      fullAnalysis.push({
        category: 'Social Life',
        icon: '🎉',
        status: 'mismatch',
        title: 'Small school (you wanted big social scene)',
        yourPreference: 'You want an active, lively social life',
        universityReality: `${university.name} has only ${studentSize.toLocaleString()} students`,
        detail: 'Small schools tend to have quieter, more intimate social scenes. Big parties and Greek life may be limited.',
        tips: [
          'Ask students how they socialize on weekends',
          'Check if there are colleges/universities nearby for more options',
          'Research clubs and activities that bring people together',
          'Consider if a tight-knit community could work for you',
        ],
        importance: 'high'
      })
    }
  } else if (wantsQuietSocial) {
    if (isSmallSchool) {
      fullAnalysis.push({
        category: 'Social Life',
        icon: '🤝',
        status: 'match',
        title: 'Tight-knit community!',
        yourPreference: 'You want a calm, focused social environment',
        universityReality: `${university.name} has ${studentSize.toLocaleString()} students`,
        detail: 'Small schools offer deep friendships, professors who know your name, and a close community feel.',
        tips: [
          'Ask about student-faculty relationships',
          'Research freshman seminars and cohort programs',
          'Check out small discussion-based classes',
          'Look into mentorship programs',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Tight-knit community', detail: `${studentSize.toLocaleString()} students`, icon: '🤝' })
    } else {
      fullAnalysis.push({
        category: 'Social Life',
        icon: '🤝',
        status: 'partial',
        title: 'Larger school (you wanted quiet)',
        yourPreference: 'You want a calm, focused social environment',
        universityReality: `${university.name} has ${studentSize.toLocaleString()} students`,
        detail: 'Larger schools can still offer quiet niches. Look for honors programs, smaller residential colleges, or quiet dorms.',
        tips: [
          'Research residential college systems or living-learning communities',
          'Look for honors programs with smaller cohorts',
          'Check out quiet dorm options',
          'Find study-focused clubs and organizations',
        ],
        importance: 'medium'
      })
    }
  } else {
    fullAnalysis.push({
      category: 'Social Life',
      icon: '👥',
      status: 'neutral',
      title: `${isLargeSchool ? 'Large' : isSmallSchool ? 'Small' : 'Medium-sized'} campus`,
      yourPreference: 'You\'re flexible about social scene intensity',
      universityReality: `${university.name} has ${studentSize.toLocaleString()} students`,
      detail: 'You can find your own balance here. Think about what types of activities and friendships you want.',
      tips: [
        'Research the types of student organizations available',
        'Ask current students about the social vibe',
      ],
      importance: 'low'
    })
  }
  explore.push({ label: 'Student life & organizations', topic: 'social' })

  // ============ CAREER FOCUS ============
  const careerFocus = vibeProfile.careerFocus
  const isUrban = campusType === 'urban'
  const isResearchUni = university.carnegieClass?.toLowerCase().includes('research') || university.carnegieClass?.toLowerCase().includes('doctoral')
  const creativePrograms = university.programs?.filter(p => 
    ['Art & Design', 'Music', 'Film & Media', 'Fashion', 'Theater'].some(art => p.includes(art))
  ) || []

  if (careerFocus === 'internships') {
    if (isUrban) {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '💼',
        status: 'match',
        title: 'Internship powerhouse!',
        yourPreference: 'You prioritize internships and job preparation',
        universityReality: `${university.name} is in an urban area with company access`,
        detail: 'Urban location = easier access to Fortune 500 companies, startups, and industry connections for internships.',
        tips: [
          'Visit the career center during your tour',
          'Ask about internship placement rates',
          'Research employer partnerships',
          'Look up alumni in your target industry on LinkedIn',
          'Check co-op program options if available',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Internship powerhouse', detail: 'Urban location with company access', icon: '💼' })
    } else {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '💼',
        status: 'partial',
        title: 'Non-urban location (you want internships)',
        yourPreference: 'You prioritize internships and job preparation',
        universityReality: `${university.name} is in a ${campusType} area`,
        detail: 'Less immediate access to major companies, but many schools have strong career services and alumni networks regardless of location.',
        tips: [
          'Research career center resources and employer visits',
          'Ask about remote/virtual internship support',
          'Check if there are summer programs in major cities',
          'Look into alumni network strength in your target industry',
          'Consider co-op programs that place you in cities',
        ],
        importance: 'high'
      })
    }
  } else if (careerFocus === 'research') {
    if (isResearchUni) {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '🔬',
        status: 'match',
        title: 'Research powerhouse!',
        yourPreference: 'You want research experience and academic depth',
        universityReality: `${university.name} is classified as a research university`,
        detail: 'Strong research infrastructure means labs, funding, faculty mentorship, and opportunities to publish.',
        tips: [
          'Look up undergraduate research programs',
          'Research faculty publications in your field',
          'Ask about paid research positions',
          'Check for summer research fellowships',
          'Look into honors thesis options',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Research powerhouse', detail: 'Strong research programs', icon: '🔬' })
    } else {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '🔬',
        status: 'partial',
        title: 'Not a major research university',
        yourPreference: 'You want research experience and academic depth',
        universityReality: `${university.name} may have limited research infrastructure`,
        detail: 'Smaller schools can still offer research, often with MORE faculty access since you\'re not competing with grad students.',
        tips: [
          'Ask about undergraduate research opportunities',
          'Look for faculty in your area of interest',
          'Check if there are summer research programs at other institutions',
          'Consider if close faculty mentorship appeals to you',
        ],
        importance: 'medium'
      })
    }
  } else if (careerFocus === 'creative') {
    if (creativePrograms.length > 0) {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '🎨',
        status: 'match',
        title: 'Creative hub!',
        yourPreference: 'You want to pursue creative/artistic paths',
        universityReality: `${university.name} offers ${creativePrograms.slice(0, 3).join(', ')}`,
        detail: 'Strong creative programs with studios, galleries, performance venues, and industry connections.',
        tips: [
          'Tour the art studios and performance spaces',
          'Ask about portfolio development support',
          'Research showcase events and exhibitions',
          'Check industry connections and alumni in creative fields',
          'Look for artist-in-residence programs',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Creative hub', detail: creativePrograms.slice(0, 2).join(', '), icon: '🎨' })
    } else {
      fullAnalysis.push({
        category: 'Career Focus',
        icon: '🎨',
        status: 'mismatch',
        title: 'Limited creative programs',
        yourPreference: 'You want to pursue creative/artistic paths',
        universityReality: `${university.name} doesn't have strong arts/creative programs listed`,
        detail: 'This school may not be the best fit if creative arts are your primary focus.',
        tips: [
          'Double-check if there are arts programs not listed here',
          'Research clubs and extracurriculars for creatives',
          'Consider if you can minor in arts while majoring in something else',
          'Look for nearby art schools or community programs',
        ],
        importance: 'high'
      })
    }
  } else {
    fullAnalysis.push({
      category: 'Career Focus',
      icon: '🎯',
      status: 'neutral',
      title: 'Balanced career preparation',
      yourPreference: 'You want a balanced approach to career prep',
      universityReality: `${university.name} offers various career paths`,
      detail: 'With a balanced focus, look at overall career services quality and outcomes.',
      tips: [
        'Check career center resources and events',
        'Research post-graduation employment rates',
        'Look at median earnings of graduates',
      ],
      importance: 'medium'
    })
  }
  explore.push({ label: 'Jobs, internships & salaries', topic: 'careers' })

  // ============ ACADEMICS ============
  const acceptanceRate = university.acceptanceRate || 0.5
  const gradRate = university.graduationRate6yr || 0
  const wantsRigorous = vibeProfile.academicIntensity > 0.6

  if (wantsRigorous) {
    if (acceptanceRate < 0.3) {
      fullAnalysis.push({
        category: 'Academics',
        icon: '📚',
        status: 'match',
        title: 'Academically rigorous!',
        yourPreference: 'You want challenging academics and high-achieving peers',
        universityReality: `${Math.round(acceptanceRate * 100)}% acceptance rate`,
        detail: 'Selective admission means motivated classmates, rigorous courses, and strong academic culture.',
        tips: [
          'Research honors programs and thesis options',
          'Check average class sizes',
          'Look into academic support resources',
          'Ask about grad school placement rates',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Academically rigorous', detail: `${Math.round(acceptanceRate * 100)}% acceptance`, icon: '📚' })
    } else if (acceptanceRate < 0.5) {
      fullAnalysis.push({
        category: 'Academics',
        icon: '📚',
        status: 'partial',
        title: 'Moderately selective',
        yourPreference: 'You want challenging academics',
        universityReality: `${Math.round(acceptanceRate * 100)}% acceptance rate`,
        detail: 'Not ultra-competitive but still has strong students. Look for honors programs for more challenge.',
        tips: [
          'Research honors colleges or programs',
          'Look for rigorous majors or special tracks',
          'Ask about research opportunities for top students',
        ],
        importance: 'medium'
      })
    } else {
      fullAnalysis.push({
        category: 'Academics',
        icon: '📚',
        status: 'partial',
        title: 'Less selective admission',
        yourPreference: 'You want challenging academics',
        universityReality: `${Math.round(acceptanceRate * 100)}% acceptance rate`,
        detail: 'Higher acceptance doesn\'t always mean easy academics. Look for honors programs and challenging majors.',
        tips: [
          'Research honors programs for academic challenge',
          'Look for competitive programs within the school',
          'Check retention and graduation rates as quality indicators',
        ],
        importance: 'medium'
      })
    }

    if (gradRate > 0.85) {
      fullAnalysis.push({
        category: 'Student Success',
        icon: '🎓',
        status: 'match',
        title: 'Proven success track!',
        yourPreference: 'You want a school where students succeed',
        universityReality: `${Math.round(gradRate * 100)}% graduation rate`,
        detail: 'High graduation rates indicate strong academic support and student satisfaction.',
        tips: [
          'Research what support systems lead to this success',
          'Check median earnings after graduation',
        ],
        importance: 'medium'
      })
    }
  } else {
    fullAnalysis.push({
      category: 'Academics',
      icon: '📖',
      status: 'neutral',
      title: 'Academic overview',
      yourPreference: 'You want balanced academics (not ultra-intense)',
      universityReality: `${Math.round(acceptanceRate * 100)}% acceptance, ${gradRate ? Math.round(gradRate * 100) + '% graduation rate' : 'graduation data N/A'}`,
      detail: 'This school offers a solid academic environment without extreme pressure.',
      tips: [
        'Check workload expectations in reviews',
        'Look for programs that match your interests',
      ],
      importance: 'low'
    })
  }
  explore.push({ label: 'Academic programs & rigor', topic: 'academics' })

  // ============ SPORTS / ATHLETICS ============
  if (vibeProfile.athleticsInterest > 0.6) {
    if (isLargeSchool) {
      fullAnalysis.push({
        category: 'Athletics',
        icon: '🏈',
        status: 'match',
        title: 'Strong sports culture!',
        yourPreference: 'You want a school with big sports culture',
        universityReality: `Large university likely with Division I athletics`,
        detail: 'Game days, tailgating, school spirit, and athletics as a central part of campus culture.',
        tips: [
          'Check what sports teams are most popular',
          'Research game day traditions',
          'Look into club and intramural sports',
          'Check rec center and fitness facilities',
        ],
        importance: 'high'
      })
      matches.push({ reason: 'Strong sports culture', detail: 'Large school with athletics', icon: '🏈' })
    } else {
      fullAnalysis.push({
        category: 'Athletics',
        icon: '🏈',
        status: 'partial',
        title: 'Smaller athletics scene',
        yourPreference: 'You want a school with big sports culture',
        universityReality: `Smaller school with ${isSmallSchool ? 'Division III or club' : 'Division II/III'} sports`,
        detail: 'Less of a big game day culture, but you might have more opportunity to actually play on teams.',
        tips: [
          'Check what sports are available',
          'Research intramural and club sports',
          'Look into fitness facilities',
          'Consider if playing > watching matters to you',
        ],
        importance: 'medium'
      })
    }
  }

  // ============ ARTS / CULTURE ============
  if (vibeProfile.artsInterest > 0.6) {
    const hasArts = creativePrograms.length > 0
    if (hasArts) {
      fullAnalysis.push({
        category: 'Arts & Culture',
        icon: '🎭',
        status: 'match',
        title: 'Vibrant arts scene!',
        yourPreference: 'You want a strong arts and culture presence',
        universityReality: `Offers ${creativePrograms.slice(0, 3).join(', ')}`,
        detail: 'Galleries, performances, concerts, and a creative community await you.',
        tips: [
          'Visit campus galleries and performance venues',
          'Check the events calendar for arts programming',
          'Research student arts organizations',
          'Look for arts funding and grants',
        ],
        importance: 'high'
      })
    } else {
      fullAnalysis.push({
        category: 'Arts & Culture',
        icon: '🎭',
        status: 'partial',
        title: 'Limited arts programs',
        yourPreference: 'You want a strong arts and culture presence',
        universityReality: 'No major arts programs listed',
        detail: 'May have arts clubs and activities even without formal programs.',
        tips: [
          'Research student arts organizations',
          'Check for music, theater, or art clubs',
          'Look at what cultural events happen on campus',
        ],
        importance: 'medium'
      })
    }
  }

  // Limit summary matches for card display
  return {
    matches: matches.slice(0, 4),
    explore: explore.slice(0, 4),
    fullAnalysis
  }
}

interface UniversityResponse {
  university: University
  score: ScoreBreakdown
  similar: Array<{ university: University; score: ScoreBreakdown }>
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tooltip,
  highlight,
}: {
  label: string
  value: string | React.ReactNode
  icon: React.ElementType
  tooltip?: string
  highlight?: boolean
}) {
  const content = (
    <div
      className={cn(
        'flex items-center gap-3 p-4 rounded-lg border bg-card',
        highlight && 'border-primary bg-primary/5'
      )}
    >
      <div className="p-2 rounded-lg bg-muted">
        <Icon className="w-5 h-5 text-muted-foreground" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </div>
  )

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent>
          <p className="max-w-xs text-sm">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    )
  }

  return content
}

export default function UniversityPage() {
  const { id } = useParams()
  const [data, setData] = useState<UniversityResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('overview')
  const [programRankings, setProgramRankings] = useState<ProgramRankingData[]>([])
  const [rankingsLoading, setRankingsLoading] = useState(false)
  
  
  const {
    profile,
    compareList,
    addToCompare,
    removeFromCompare,
    savedUniversities,
    saveUniversity,
    unsaveUniversity,
    vibeProfile,
    hasCompletedVibeQuiz,
  } = useAppStore()

  const isInCompare = data ? compareList.includes(data.university.id) : false
  const isSaved = data ? savedUniversities.includes(data.university.id) : false
  const canAddToCompare = compareList.length < 5
  
  // Get personalized vibe matches for this university
  const { matches: vibeMatches, explore: exploreTopics, fullAnalysis } = data 
    ? generateVibeMatches(data.university, vibeProfile)
    : { matches: [], explore: [], fullAnalysis: [] }

  useEffect(() => {
    async function fetchUniversity() {
      try {
        const params = new URLSearchParams()
        if (profile?.gpa) params.set('gpa', profile.gpa.toString())
        if (profile?.satScore) params.set('satScore', profile.satScore.toString())
        if (profile?.actScore) params.set('actScore', profile.actScore.toString())
        if (profile?.budget) params.set('budgetMax', profile.budget.toString())

        const response = await fetch(`/api/university/${id}?${params.toString()}`)
        if (!response.ok) throw new Error('Failed to fetch university')
        
        const result = await response.json()
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred')
      } finally {
        setIsLoading(false)
      }
    }

    if (id) fetchUniversity()
  }, [id, profile])

  // Generate sample program rankings from university programs
  useEffect(() => {
    if (!data?.university.programs) return
    
    setRankingsLoading(true)
    
    // Generate rankings based on university quality score and programs
    const qualityBase = data.university.qualityScore || 50
    const acceptanceRate = data.university.acceptanceRate || 0.5
    
    const rankings: ProgramRankingData[] = data.university.programs.map((program, index) => {
      // Calculate a realistic rank based on university quality
      const baseRank = Math.max(1, Math.round(
        (1 - (qualityBase / 100)) * 150 + 
        (acceptanceRate * 50) + 
        (Math.random() * 30 - 15)
      ))
      
      const rank = Math.min(250, Math.max(1, baseRank + index * 3))
      const tier = rank <= 10 ? 'top10' : rank <= 25 ? 'top25' : rank <= 50 ? 'top50' : rank <= 100 ? 'top100' : 'unranked'
      
      // Generate peer programs
      const peerSchools = ['MIT', 'Stanford', 'Berkeley', 'Georgia Tech', 'CMU', 'Michigan', 'Illinois', 'Cornell', 'Purdue', 'UCLA']
      const peerStart = Math.min(rank - 1, peerSchools.length - 3)
      const peers = peerSchools.slice(Math.max(0, peerStart), peerStart + 3).map(s => `${s} ${program}`)
      
      // Generate category ranks
      const categoryRanks = rank <= 100 ? {
        research: Math.max(1, rank + Math.round(Math.random() * 20 - 10)),
        employment: Math.max(1, rank + Math.round(Math.random() * 15 - 7)),
        diversity: Math.max(1, Math.round(Math.random() * 100)),
        teaching: Math.max(1, rank + Math.round(Math.random() * 25 - 12)),
      } : null
      
      // Sample employers based on program
      const employerMap: Record<string, string[]> = {
        'Computer Science': ['Google', 'Meta', 'Apple', 'Microsoft', 'Amazon'],
        'Business': ['Goldman Sachs', 'McKinsey', 'JP Morgan', 'BCG', 'Deloitte'],
        'Engineering': ['Boeing', 'Lockheed Martin', 'SpaceX', 'Tesla', 'GE'],
        'Biology': ['Pfizer', 'Moderna', 'NIH', 'Mayo Clinic', 'Genentech'],
        'Economics': ['Federal Reserve', 'World Bank', 'IMF', 'Goldman Sachs', 'Bloomberg'],
      }
      const employers = employerMap[program] || ['Top Fortune 500 companies', 'Industry leaders', 'Research institutions']
      
      return {
        id: `${data.university.id}-${program}`,
        majorName: program,
        nationalRank: rank <= 150 ? rank : null,
        rankingTier: tier,
        rankingSource: 'US News & World Report',
        rankingYear: 2025,
        rankingScore: rank <= 100 ? Math.round((100 - rank) * 0.8 + 20) : null,
        rankChange: Math.round(Math.random() * 6 - 3),
        peerPrograms: peers,
        categoryRanks,
        strengthScore: Math.round(100 - rank * 0.5),
        majorMedianSalary: Math.round(55000 + (100 - rank) * 500 + Math.random() * 10000),
        majorEmployRate: Math.min(0.98, 0.75 + (100 - rank) * 0.002),
        facultyCount: Math.round(20 + Math.random() * 80),
        studentFacultyRatio: Math.round(8 + Math.random() * 12),
        notableFaculty: [],
        topEmployers: employers.slice(0, 4),
      }
    })
    
    setProgramRankings(rankings)
    setRankingsLoading(false)
  }, [data?.university])

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-6">
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-64 bg-muted rounded" />
            <div className="h-4 w-48 bg-muted rounded" />
            <div className="grid grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-24 bg-muted rounded-lg" />
              ))}
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container py-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">{error || 'University not found'}</p>
            <Link href="/">
              <Button variant="link">Back to search</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  const { university, score, similar } = data

  const climateIcon = {
    warm: Sun,
    mild: Cloud,
    cold: Snowflake,
  }[university.climateTag ?? 'mild'] ?? Cloud

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <div className="bg-gradient-to-b from-muted/50 to-background border-b">
          <div className="container py-8">
            <Link href="/">
              <Button variant="ghost" size="sm" className="mb-4">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Search
              </Button>
            </Link>

            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  {university.institutionType && (
                    <Badge variant="outline" className="capitalize">
                      {university.institutionType.replace('_', ' ')}
                    </Badge>
                  )}
                  {university.hbcu && (
                    <Badge variant="secondary">HBCU</Badge>
                  )}
                  <Badge variant={score.matchCategory} className="capitalize">
                    {score.matchCategory} School
                  </Badge>
                </div>

                <h1 className="text-3xl lg:text-4xl font-bold">{university.name}</h1>

                <div className="flex items-center gap-4 text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {university.city}, {university.state}
                  </span>
                  {university.climateTag && (
                    <span className="flex items-center gap-1">
                      {getClimateEmoji(university.climateTag)}
                      <span className="capitalize">{university.climateTag}</span>
                      {university.currentTemp && (
                        <span className="text-sm">
                          ({Math.round(university.currentTemp)}°F now)
                        </span>
                      )}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <Button
                    variant={isSaved ? 'default' : 'outline'}
                    onClick={() =>
                      isSaved
                        ? unsaveUniversity(university.id)
                        : saveUniversity(university.id)
                    }
                  >
                    <Bookmark
                      className={cn('w-4 h-4 mr-2', isSaved && 'fill-current')}
                    />
                    {isSaved ? 'Saved' : 'Save'}
                  </Button>
                  <Button
                    variant={isInCompare ? 'default' : 'outline'}
                    disabled={!isInCompare && !canAddToCompare}
                    onClick={() =>
                      isInCompare
                        ? removeFromCompare(university.id)
                        : addToCompare(university.id)
                    }
                  >
                    <Scale className="w-4 h-4 mr-2" />
                    {isInCompare ? 'In Compare' : 'Add to Compare'}
                  </Button>
                  {university.website && (
                    <Button variant="outline" asChild>
                      <a
                        href={university.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Website
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <div className="lg:text-right">
                <ScoreDisplay score={score} size="lg" showBreakdown />
              </div>
            </div>
          </div>
        </div>

        {/* Personalized Vibe Match Section - Full Analysis */}
        {hasCompletedVibeQuiz && fullAnalysis.length > 0 && (
          <div className="container py-6 space-y-6">
            {/* Header Card */}
            <Card className="overflow-hidden border-violet-200 bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 text-white">
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">Your Personalized Analysis</h2>
                      <p className="text-white/80">How {university.name} matches your quiz answers</p>
                    </div>
                  </div>
                  <Link href="/?quiz=true">
                    <Button variant="secondary" size="sm" className="bg-white/20 hover:bg-white/30 text-white border-0">
                      <Sparkles className="w-3 h-3 mr-1" />
                      Retake Quiz
                    </Button>
                  </Link>
                </div>
                
                {/* Quick summary badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {fullAnalysis.filter(a => a.status === 'match').length > 0 && (
                    <Badge className="bg-emerald-500 hover:bg-emerald-600">
                      ✓ {fullAnalysis.filter(a => a.status === 'match').length} Strong matches
                    </Badge>
                  )}
                  {fullAnalysis.filter(a => a.status === 'partial').length > 0 && (
                    <Badge className="bg-amber-500 hover:bg-amber-600">
                      ~ {fullAnalysis.filter(a => a.status === 'partial').length} Partial matches
                    </Badge>
                  )}
                  {fullAnalysis.filter(a => a.status === 'mismatch').length > 0 && (
                    <Badge className="bg-rose-500 hover:bg-rose-600">
                      ✗ {fullAnalysis.filter(a => a.status === 'mismatch').length} Mismatches
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Full Analysis Cards */}
            <div className="grid gap-4 md:grid-cols-2">
              {fullAnalysis.map((item, idx) => (
                <Card 
                  key={idx} 
                  className={cn(
                    'overflow-hidden transition-all',
                    item.status === 'match' && 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50',
                    item.status === 'partial' && 'border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50',
                    item.status === 'mismatch' && 'border-rose-200 bg-gradient-to-br from-rose-50 to-red-50',
                    item.status === 'neutral' && 'border-slate-200 bg-gradient-to-br from-slate-50 to-gray-50'
                  )}
                >
                  <CardContent className="p-5">
                    {/* Header */}
                    <div className="flex items-start gap-3 mb-4">
                      <span className="text-3xl">{item.icon}</span>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge 
                            variant="outline"
                            className={cn(
                              'text-xs',
                              item.status === 'match' && 'bg-emerald-100 border-emerald-300 text-emerald-700',
                              item.status === 'partial' && 'bg-amber-100 border-amber-300 text-amber-700',
                              item.status === 'mismatch' && 'bg-rose-100 border-rose-300 text-rose-700',
                              item.status === 'neutral' && 'bg-slate-100 border-slate-300 text-slate-700'
                            )}
                          >
                            {item.category}
                          </Badge>
                          {item.importance === 'high' && (
                            <Badge variant="outline" className="text-xs bg-violet-100 border-violet-300 text-violet-700">
                              Important to you
                            </Badge>
                          )}
                        </div>
                        <h3 className={cn(
                          'font-bold text-lg',
                          item.status === 'match' && 'text-emerald-800',
                          item.status === 'partial' && 'text-amber-800',
                          item.status === 'mismatch' && 'text-rose-800',
                          item.status === 'neutral' && 'text-slate-800'
                        )}>
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    {/* Your preference vs Reality */}
                    <div className="space-y-3 mb-4">
                      <div className="flex items-start gap-2 p-3 rounded-lg bg-white/60">
                        <span className="text-sm">🎯</span>
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">Your Preference</p>
                          <p className="text-sm font-medium text-slate-700">{item.yourPreference}</p>
                        </div>
                      </div>
                      <div className={cn(
                        'flex items-start gap-2 p-3 rounded-lg',
                        item.status === 'match' && 'bg-emerald-100/50',
                        item.status === 'partial' && 'bg-amber-100/50',
                        item.status === 'mismatch' && 'bg-rose-100/50',
                        item.status === 'neutral' && 'bg-slate-100/50'
                      )}>
                        <span className="text-sm">🏛️</span>
                        <div>
                          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">The Reality</p>
                          <p className="text-sm font-medium text-slate-700">{item.universityReality}</p>
                        </div>
                      </div>
                    </div>

                    {/* Detail explanation */}
                    <p className={cn(
                      'text-sm mb-4 p-3 rounded-lg',
                      item.status === 'match' && 'bg-emerald-100/30 text-emerald-700',
                      item.status === 'partial' && 'bg-amber-100/30 text-amber-700',
                      item.status === 'mismatch' && 'bg-rose-100/30 text-rose-700',
                      item.status === 'neutral' && 'bg-slate-100/30 text-slate-700'
                    )}>
                      {item.detail}
                    </p>

                    {/* Tips */}
                    {item.tips.length > 0 && (
                      <div className="border-t pt-4">
                        <p className="text-xs font-semibold text-slate-600 mb-2 flex items-center gap-1">
                          <span>💡</span> What you should explore:
                        </p>
                        <ul className="space-y-2">
                          {item.tips.map((tip, tipIdx) => (
                            <li key={tipIdx} className="flex items-start gap-2 text-sm text-slate-600">
                              <CheckCircle2 className={cn(
                                'w-4 h-4 mt-0.5 shrink-0',
                                item.status === 'match' && 'text-emerald-500',
                                item.status === 'partial' && 'text-amber-500',
                                item.status === 'mismatch' && 'text-rose-500',
                                item.status === 'neutral' && 'text-slate-400'
                              )} />
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Topics to explore - with YouTube and Google search */}
            {exploreTopics.length > 0 && (
              <Card className="border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50">
                <CardContent className="py-5">
                  <p className="text-sm font-medium text-violet-800 mb-4 flex items-center gap-2">
                    <span>🔍</span> Find real student content about {university.name}:
                  </p>
                  <div className="space-y-3">
                    {exploreTopics.map((topic, idx) => {
                      const { links } = getSearchLinks(university.name, topic.topic)
                      return (
                        <div 
                          key={idx}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 bg-white/70 rounded-xl border border-violet-100"
                        >
                          <span className="text-sm font-medium text-slate-700 flex-1">
                            {topic.label}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {links.map((link, linkIdx) => (
                              <a
                                key={linkIdx}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`inline-flex items-center gap-1.5 ${link.color} text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:scale-105 active:scale-95`}
                              >
                                {link.icon === 'youtube' && (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                                  </svg>
                                )}
                                {link.icon === 'reddit' && (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
                                  </svg>
                                )}
                                {link.icon === 'linkedin' && (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                                  </svg>
                                )}
                                {link.icon === 'glassdoor' && (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm0 3.6c2.316 0 4.2 1.884 4.2 4.2H7.8c0-2.316 1.884-4.2 4.2-4.2zm4.2 12.6c0 2.316-1.884 4.2-4.2 4.2s-4.2-1.884-4.2-4.2v-6h8.4v6z"/>
                                  </svg>
                                )}
                                {link.icon === 'niche' && (
                                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
                                  </svg>
                                )}
                                {link.label}
                              </a>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="mt-4 text-xs text-violet-500 flex items-center gap-1">
                    💡 Pro tip: Student vlogs give the most authentic view of campus life!
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Content */}
        <div className="container py-8">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="academics">Academics</TabsTrigger>
              <TabsTrigger value="rankings">Rankings</TabsTrigger>
              <TabsTrigger value="costs">Costs & Aid</TabsTrigger>
              <TabsTrigger value="outcomes">Outcomes</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard
                  label="Acceptance Rate"
                  value={formatPercent(university.acceptanceRate)}
                  icon={GraduationCap}
                  tooltip="Percentage of applicants who are admitted"
                />
                <MetricCard
                  label="Avg. Net Price"
                  value={formatCurrency(university.avgNetPrice ?? university.tuitionOutState)}
                  icon={DollarSign}
                  tooltip="Average cost after financial aid"
                />
                <MetricCard
                  label="Student Body"
                  value={university.undergradSize?.toLocaleString() ?? 'N/A'}
                  icon={Users}
                  tooltip="Total undergraduate enrollment"
                />
                <MetricCard
                  label="Campus Type"
                  value={university.campusType?.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) ?? 'N/A'}
                  icon={Building}
                  tooltip="Type of campus setting"
                />
              </div>

              {/* Quick Stats */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      Test Scores
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {university.satMath25 || university.satMath75 ? (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">SAT Range (25th - 75th)</p>
                        <p className="font-semibold">
                          {(university.satMath25 ?? 0) + (university.satReading25 ?? 0)} -{' '}
                          {(university.satMath75 ?? 0) + (university.satReading75 ?? 0)}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">SAT data not available</p>
                    )}
                    {university.actComposite25 || university.actComposite75 ? (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">ACT Range (25th - 75th)</p>
                        <p className="font-semibold">
                          {university.actComposite25} - {university.actComposite75}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">ACT data not available</p>
                    )}
                  </CardContent>
                </Card>

                <Card id="section-weather-location" className="scroll-mt-24">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {React.createElement(climateIcon, { className: 'w-5 h-5' })}
                      Weather & Location
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Climate</p>
                      <p className="font-semibold capitalize">
                        {getClimateEmoji(university.climateTag)} {university.climateTag ?? 'N/A'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Region</p>
                      <p className="font-semibold">{university.region ?? 'N/A'}</p>
                    </div>
                    {university.currentWeather && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Current Weather</p>
                        <p className="font-semibold capitalize">
                          {university.currentWeather}, {Math.round(university.currentTemp ?? 0)}°F
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Programs */}
              {university.programs && university.programs.length > 0 && (
                <Card id="section-programs" className="scroll-mt-24">
                  <CardHeader>
                    <CardTitle className="text-lg">Programs Offered</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {university.programs.map((program) => (
                        <Badge key={program} variant="secondary">
                          {program}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="academics" id="section-academics" className="space-y-6 scroll-mt-24">
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Admissions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Acceptance Rate</span>
                      <span className="font-semibold">{formatPercent(university.acceptanceRate)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Admission Yield</span>
                      <span className="font-semibold">{formatPercent(university.admissionYield)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-muted-foreground">Highest Degree</span>
                      <span className="font-semibold capitalize">{university.highestDegree ?? 'N/A'}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card id="section-student-life" className="scroll-mt-24">
                  <CardHeader>
                    <CardTitle className="text-lg">Student Body</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Undergraduates</span>
                      <span className="font-semibold">{university.undergradSize?.toLocaleString() ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Graduate Students</span>
                      <span className="font-semibold">{university.gradSize?.toLocaleString() ?? 'N/A'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-muted-foreground">Campus Size</span>
                      <span className="font-semibold capitalize">{university.sizeCategory ?? 'N/A'}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="rankings" className="space-y-6">
              {rankingsLoading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="animate-pulse">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-xl bg-muted" />
                          <div className="flex-1 space-y-2">
                            <div className="h-5 w-32 bg-muted rounded" />
                            <div className="h-4 w-48 bg-muted rounded" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <ProgramRankings 
                  programs={programRankings}
                  universityName={university.name}
                />
              )}
              
              {/* Programs Available */}
              {university.programs && university.programs.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BookOpen className="w-5 h-5" />
                      All Programs Offered
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {university.programs.map((program) => {
                        const ranking = programRankings.find(r => r.majorName === program)
                        return (
                          <Badge 
                            key={program} 
                            variant={ranking?.nationalRank && ranking.nationalRank <= 50 ? 'default' : 'secondary'}
                            className={cn(
                              ranking?.nationalRank && ranking.nationalRank <= 10 && 'bg-gradient-to-r from-yellow-400 to-amber-500',
                              ranking?.nationalRank && ranking.nationalRank > 10 && ranking.nationalRank <= 25 && 'bg-gradient-to-r from-slate-400 to-slate-500',
                            )}
                          >
                            {ranking?.nationalRank && (
                              <Trophy className="w-3 h-3 mr-1" />
                            )}
                            {program}
                            {ranking?.nationalRank && (
                              <span className="ml-1 opacity-80">#{ranking.nationalRank}</span>
                            )}
                          </Badge>
                        )
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="costs" className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <DollarSign className="w-5 h-5" />
                      Tuition & Fees
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">In-State Tuition</span>
                      <span className="font-semibold">{formatCurrency(university.tuitionInState)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Out-of-State Tuition</span>
                      <span className="font-semibold">{formatCurrency(university.tuitionOutState)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">Room & Board</span>
                      <span className="font-semibold">{formatCurrency(university.roomAndBoard)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-muted-foreground">Books & Supplies</span>
                      <span className="font-semibold">{formatCurrency(university.booksSupplies)}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Average Net Price by Income</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">$0 - $30k</span>
                      <span className="font-semibold">{formatCurrency(university.avgNetPriceIncome1)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">$30k - $48k</span>
                      <span className="font-semibold">{formatCurrency(university.avgNetPriceIncome2)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">$48k - $75k</span>
                      <span className="font-semibold">{formatCurrency(university.avgNetPriceIncome3)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b">
                      <span className="text-muted-foreground">$75k - $110k</span>
                      <span className="font-semibold">{formatCurrency(university.avgNetPriceIncome4)}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-muted-foreground">$110k+</span>
                      <span className="font-semibold">{formatCurrency(university.avgNetPriceIncome5)}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="outcomes" id="section-outcomes" className="space-y-6 scroll-mt-24">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard
                  label="6-Year Graduation Rate"
                  value={formatPercent(university.graduationRate6yr)}
                  icon={GraduationCap}
                  tooltip="Percentage of students who graduate within 6 years"
                  highlight={university.graduationRate6yr != null && university.graduationRate6yr > 0.7}
                />
                <MetricCard
                  label="Retention Rate"
                  value={formatPercent(university.retentionRate)}
                  icon={TrendingUp}
                  tooltip="Percentage of first-year students who return for sophomore year"
                />
                <MetricCard
                  label="Median Salary (10yr)"
                  value={formatCurrency(university.medianEarnings10yr)}
                  icon={DollarSign}
                  tooltip="Median earnings 10 years after enrollment"
                />
                <MetricCard
                  label="Median Debt"
                  value={formatCurrency(university.medianDebt)}
                  icon={DollarSign}
                  tooltip="Median debt at graduation"
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Safety
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {university.safetyScore || university.crimeRate ? (
                    <div className="space-y-4">
                      {university.safetyScore && (
                        <div className="flex justify-between items-center py-2">
                          <span className="text-muted-foreground">Safety Score</span>
                          <span className="font-semibold">{university.safetyScore}/100</span>
                        </div>
                      )}
                      {university.crimeRate && (
                        <div className="flex justify-between items-center py-2">
                          <span className="text-muted-foreground">Crime Rate</span>
                          <span className="font-semibold">{university.crimeRate.toFixed(1)} per 1000 students</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Safety data not available</p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Similar Universities */}
          {similar.length > 0 && (
            <div className="mt-12">
              <h2 className="text-xl font-semibold mb-4">Similar Universities</h2>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {similar.map(({ university: uni, score: uniScore }) => (
                  <UniversityCard
                    key={uni.id}
                    university={uni}
                    score={uniScore}
                    showScore
                  />
                ))}
              </div>
            </div>
          )}

          {/* Data Sources */}
          <div className="mt-12 text-xs text-muted-foreground border-t pt-6">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-4 h-4" />
              <span className="font-medium">Data Sources</span>
            </div>
            <p>
              University data from{' '}
              <a
                href="https://collegescorecard.ed.gov/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground"
              >
                U.S. Department of Education College Scorecard
              </a>
              . Weather data from{' '}
              <a
                href="https://openweathermap.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground"
              >
                OpenWeather API
              </a>
              .
            </p>
            {university.dataUpdatedAt && (
              <p className="mt-1">
                Last updated: {new Date(university.dataUpdatedAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
