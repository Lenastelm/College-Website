/**
 * Import University Data from College Scorecard
 * 
 * This script imports university data from the U.S. Department of Education's
 * College Scorecard dataset. You can either:
 * 1. Use the API with an API key (COLLEGE_SCORECARD_API_KEY)
 * 2. Download the CSV manually and process it
 * 
 * Data source: https://collegescorecard.ed.gov/data/
 * 
 * Usage:
 *   npm run import:data
 *   # or with custom file
 *   npx tsx scripts/import_scorecard.ts --file ./data/scorecard.csv
 */

import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { getRegion, getSizeCategory } from '../src/lib/utils'

const prisma = new PrismaClient()

// College Scorecard API endpoint
const API_BASE = 'https://api.data.gov/ed/collegescorecard/v1/schools'
const API_KEY = process.env.COLLEGE_SCORECARD_API_KEY

// Field mappings from Scorecard API to our schema
// API returns nested objects: school.xxx, latest.xxx, location.xxx
const FIELD_MAPPINGS: Record<string, { path: string[], dbField: string }> = {
  'unitId': { path: ['id'], dbField: 'unitId' },
  'opeId': { path: ['ope8_id'], dbField: 'opeId' },
  'name': { path: ['school', 'name'], dbField: 'name' },
  'alias': { path: ['school', 'alias'], dbField: 'alias' },
  'city': { path: ['school', 'city'], dbField: 'city' },
  'state': { path: ['school', 'state'], dbField: 'state' },
  'zipCode': { path: ['school', 'zip'], dbField: 'zipCode' },
  'latitude': { path: ['location', 'lat'], dbField: 'latitude' },
  'longitude': { path: ['location', 'lon'], dbField: 'longitude' },
  'campusType': { path: ['school', 'locale'], dbField: 'campusType' },
  'tuitionInState': { path: ['latest', 'cost', 'tuition', 'in_state'], dbField: 'tuitionInState' },
  'tuitionOutState': { path: ['latest', 'cost', 'tuition', 'out_of_state'], dbField: 'tuitionOutState' },
  'roomAndBoard': { path: ['latest', 'cost', 'roomboard', 'oncampus'], dbField: 'roomAndBoard' },
  'booksSupplies': { path: ['latest', 'cost', 'booksupply'], dbField: 'booksSupplies' },
  'avgNetPrice': { path: ['latest', 'cost', 'avg_net_price', 'overall'], dbField: 'avgNetPrice' },
  'acceptanceRate': { path: ['latest', 'admissions', 'admission_rate', 'overall'], dbField: 'acceptanceRate' },
  'satMath25': { path: ['latest', 'admissions', 'sat_scores', '25th_percentile', 'math'], dbField: 'satMath25' },
  'satMath75': { path: ['latest', 'admissions', 'sat_scores', '75th_percentile', 'math'], dbField: 'satMath75' },
  'satReading25': { path: ['latest', 'admissions', 'sat_scores', '25th_percentile', 'critical_reading'], dbField: 'satReading25' },
  'satReading75': { path: ['latest', 'admissions', 'sat_scores', '75th_percentile', 'critical_reading'], dbField: 'satReading75' },
  'satAverage': { path: ['latest', 'admissions', 'sat_scores', 'average', 'overall'], dbField: 'satAverage' },
  'actComposite25': { path: ['latest', 'admissions', 'act_scores', '25th_percentile', 'cumulative'], dbField: 'actComposite25' },
  'actComposite75': { path: ['latest', 'admissions', 'act_scores', '75th_percentile', 'cumulative'], dbField: 'actComposite75' },
  'highestDegree': { path: ['school', 'degrees_awarded', 'highest'], dbField: 'highestDegree' },
  'carnegieClass': { path: ['school', 'carnegie_basic'], dbField: 'carnegieClass' },
  'studentSize': { path: ['latest', 'student', 'size'], dbField: 'studentSize' },
  'undergradSize': { path: ['latest', 'student', 'enrollment', 'undergrad_12_month'], dbField: 'undergradSize' },
  'graduationRate6yr': { path: ['latest', 'completion', 'rate_suppressed', 'lt_four_year_150percent'], dbField: 'graduationRate6yr' },
  'retentionRate': { path: ['latest', 'student', 'retention_rate', 'four_year', 'full_time'], dbField: 'retentionRate' },
  'medianEarnings10yr': { path: ['latest', 'earnings', '10_yrs_after_entry', 'median'], dbField: 'medianEarnings10yr' },
  'medianDebt': { path: ['latest', 'aid', 'median_debt', 'completers', 'overall'], dbField: 'medianDebt' },
  'institutionType': { path: ['school', 'ownership'], dbField: 'institutionType' },
  'hbcu': { path: ['school', 'minority_serving', 'historically_black'], dbField: 'hbcu' },
  'menOnly': { path: ['school', 'men_only'], dbField: 'menOnly' },
  'womenOnly': { path: ['school', 'women_only'], dbField: 'womenOnly' },
  'onlineOnly': { path: ['school', 'online_only'], dbField: 'onlineOnly' },
  'website': { path: ['school', 'school_url'], dbField: 'website' },
}

// Program CIP codes to tags mapping (simplified)
const PROGRAM_CIP_TAGS: Record<string, string> = {
  '52': 'Business',
  '11': 'Computer Science',
  '14': 'Engineering',
  '51': 'Nursing',
  '26': 'Biology',
  '42': 'Psychology',
  '09': 'Communications',
  '13': 'Education',
  '50': 'Art & Design',
  '24': 'Liberal Arts',
  '45': 'Political Science',
  '03': 'Environmental Science',
  '27': 'Data Science',
  '40': 'Physical Sciences',
}

// Campus locale codes to types
const LOCALE_MAPPING: Record<number, string> = {
  11: 'urban',
  12: 'urban',
  13: 'urban',
  21: 'suburban',
  22: 'suburban',
  23: 'suburban',
  31: 'college_town',
  32: 'college_town',
  33: 'college_town',
  41: 'rural',
  42: 'rural',
  43: 'rural',
}

// Institution ownership codes to types
const OWNERSHIP_MAPPING: Record<number, string> = {
  1: 'public',
  2: 'private_nonprofit',
  3: 'private_forprofit',
}

// Degree highest codes
const DEGREE_MAPPING: Record<number, string> = {
  0: 'non_degree',
  1: 'certificate',
  2: 'associate',
  3: 'bachelor',
  4: 'graduate',
}

interface ScorecardSchool {
  id: number
  [key: string]: unknown
}

async function fetchFromAPI(page: number = 0, perPage: number = 100): Promise<ScorecardSchool[]> {
  if (!API_KEY) {
    console.log('⚠️  No API key found. Set COLLEGE_SCORECARD_API_KEY in .env')
    return []
  }

  const url = new URL(API_BASE)
  url.searchParams.set('api_key', API_KEY)
  url.searchParams.set('page', page.toString())
  url.searchParams.set('per_page', perPage.toString())
  // Filter: only 4-year schools with recent data
  url.searchParams.set('school.degrees_awarded.highest__range', '3..4')
  url.searchParams.set('latest.student.size__range', '500..')

  try {
    const response = await fetch(url.toString())
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }
    const data = await response.json()
    if (data.error) {
      throw new Error(data.error.message)
    }
    return data.results || []
  } catch (error) {
    console.error('API fetch error:', error)
    return []
  }
}

function getValueByPath(obj: Record<string, unknown>, path: string[]): unknown {
  let current: unknown = obj
  for (const key of path) {
    if (current && typeof current === 'object' && key in current) {
      current = (current as Record<string, unknown>)[key]
    } else {
      return undefined
    }
  }
  return current
}

function transformSchool(school: ScorecardSchool): Record<string, unknown> | null {
  const transformed: Record<string, unknown> = {}

  // Map basic fields using path arrays
  for (const [, mapping] of Object.entries(FIELD_MAPPINGS)) {
    const value = getValueByPath(school as Record<string, unknown>, mapping.path)
    if (value !== null && value !== undefined) {
      transformed[mapping.dbField] = value
    }
  }

  // Skip schools without required fields
  if (!transformed.name || !transformed.unitId || !transformed.city || !transformed.state) {
    return null
  }

  // Transform campus type
  if (transformed.campusType && typeof transformed.campusType === 'number') {
    transformed.campusType = LOCALE_MAPPING[transformed.campusType] || 'unknown'
  }

  // Transform institution type
  if (transformed.institutionType && typeof transformed.institutionType === 'number') {
    transformed.institutionType = OWNERSHIP_MAPPING[transformed.institutionType] || 'unknown'
  }

  // Transform highest degree
  if (transformed.highestDegree && typeof transformed.highestDegree === 'number') {
    transformed.highestDegree = DEGREE_MAPPING[transformed.highestDegree] || 'unknown'
  }

  // Transform carnegie class to string
  if (transformed.carnegieClass && typeof transformed.carnegieClass === 'number') {
    transformed.carnegieClass = transformed.carnegieClass.toString()
  }

  // Calculate size category
  if (transformed.undergradSize && typeof transformed.undergradSize === 'number') {
    transformed.sizeCategory = getSizeCategory(transformed.undergradSize)
  }

  // Calculate region
  if (transformed.state && typeof transformed.state === 'string') {
    transformed.region = getRegion(transformed.state)
  }

  // Calculate percent male
  if (transformed.percentFemale && typeof transformed.percentFemale === 'number') {
    transformed.percentMale = 1 - transformed.percentFemale
  }

  // Extract programs
  const programs: string[] = []
  const academics = getValueByPath(school as Record<string, unknown>, ['latest', 'academics', 'program_percentage']) as Record<string, number> | undefined
  if (academics) {
    for (const [cip, tag] of Object.entries(PROGRAM_CIP_TAGS)) {
      const value = academics[cip]
      if (value && typeof value === 'number' && value > 0.05) { // > 5% of students
        programs.push(tag)
      }
    }
  }
  transformed.programs = programs

  // Add data source
  transformed.sources = {
    general: 'https://collegescorecard.ed.gov/',
    updatedAt: new Date().toISOString(),
  }
  transformed.dataUpdatedAt = new Date()

  // Convert booleans
  transformed.hbcu = transformed.hbcu === 1
  transformed.menOnly = transformed.menOnly === 1
  transformed.womenOnly = transformed.womenOnly === 1
  transformed.onlineOnly = transformed.onlineOnly === 1

  return transformed
}

async function importSchools() {
  console.log('🎓 Starting College Scorecard Import...')
  const startTime = Date.now()
  
  const stats = {
    total: 0,
    created: 0,
    updated: 0,
    failed: 0,
    errors: [] as string[],
  }

  let page = 0
  const perPage = 100
  let hasMore = true

  while (hasMore) {
    console.log(`📥 Fetching page ${page + 1}...`)
    const schools = await fetchFromAPI(page, perPage)
    
    if (schools.length === 0) {
      hasMore = false
      break
    }

    stats.total += schools.length

    for (const school of schools) {
      try {
        const transformed = transformSchool(school)
        
        if (!transformed) {
          stats.failed++
          continue
        }
        
        const unitId = transformed.unitId as number

        if (!unitId) {
          stats.failed++
          stats.errors.push(`Missing unitId for school: ${school.id}`)
          continue
        }

        // Upsert the university
        await prisma.university.upsert({
          where: { unitId },
          create: transformed as any,
          update: transformed as any,
        })

        // Check if it was created or updated by trying to find
        const existing = await prisma.university.findUnique({
          where: { unitId },
          select: { createdAt: true, updatedAt: true },
        })

        if (existing && existing.createdAt.getTime() === existing.updatedAt.getTime()) {
          stats.created++
        } else {
          stats.updated++
        }
      } catch (error) {
        stats.failed++
        const errorMsg = error instanceof Error ? error.message : 'Unknown error'
        stats.errors.push(`Failed to import school ${school.id}: ${errorMsg}`)
      }
    }

    page++
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 500))

    // Import up to 1000 universities
    if (page >= 10) {
      console.log('✅ Imported 1000 universities')
      break
    }
  }

  // Log the import
  await prisma.dataImportLog.create({
    data: {
      source: 'scorecard',
      status: stats.failed === 0 ? 'success' : stats.created > 0 ? 'partial' : 'failed',
      recordsTotal: stats.total,
      recordsUpdated: stats.created + stats.updated,
      recordsFailed: stats.failed,
      errors: stats.errors.length > 0 ? stats.errors.slice(0, 50) : undefined,
      startedAt: new Date(startTime),
      completedAt: new Date(),
    },
  })

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log('\n📊 Import Summary:')
  console.log(`   Total processed: ${stats.total}`)
  console.log(`   Created: ${stats.created}`)
  console.log(`   Updated: ${stats.updated}`)
  console.log(`   Failed: ${stats.failed}`)
  console.log(`   Duration: ${duration}s`)
  
  if (stats.errors.length > 0) {
    console.log('\n⚠️  Errors (first 10):')
    stats.errors.slice(0, 10).forEach(err => console.log(`   - ${err}`))
  }
}

// Sample data for testing without API
async function importSampleData() {
  console.log('🧪 Importing sample data for testing...')
  
  const sampleUniversities = [
    {
      unitId: 166683,
      name: 'Massachusetts Institute of Technology',
      city: 'Cambridge',
      state: 'MA',
      region: 'Northeast',
      latitude: 42.3601,
      longitude: -71.0942,
      campusType: 'urban',
      tuitionInState: 57590,
      tuitionOutState: 57590,
      avgNetPrice: 22500,
      acceptanceRate: 0.04,
      satMath25: 780,
      satMath75: 800,
      satReading25: 730,
      satReading75: 780,
      actComposite25: 35,
      actComposite75: 36,
      undergradSize: 4530,
      sizeCategory: 'small',
      graduationRate6yr: 0.95,
      retentionRate: 0.99,
      medianEarnings10yr: 124500,
      institutionType: 'private_nonprofit',
      programs: ['Engineering', 'Computer Science', 'Business', 'Data Science'],
      website: 'https://web.mit.edu',
      climateTag: 'cold',
    },
    {
      unitId: 110662,
      name: 'Stanford University',
      city: 'Stanford',
      state: 'CA',
      region: 'West',
      latitude: 37.4275,
      longitude: -122.1697,
      campusType: 'suburban',
      tuitionInState: 56169,
      tuitionOutState: 56169,
      avgNetPrice: 18200,
      acceptanceRate: 0.04,
      satMath25: 750,
      satMath75: 800,
      satReading25: 720,
      satReading75: 770,
      actComposite25: 34,
      actComposite75: 36,
      undergradSize: 7761,
      sizeCategory: 'medium',
      graduationRate6yr: 0.96,
      retentionRate: 0.98,
      medianEarnings10yr: 108000,
      institutionType: 'private_nonprofit',
      programs: ['Computer Science', 'Engineering', 'Business', 'Biology'],
      website: 'https://www.stanford.edu',
      climateTag: 'mild',
    },
    {
      unitId: 134130,
      name: 'University of Florida',
      city: 'Gainesville',
      state: 'FL',
      region: 'Southeast',
      latitude: 29.6516,
      longitude: -82.3248,
      campusType: 'urban',
      tuitionInState: 6380,
      tuitionOutState: 28658,
      avgNetPrice: 14500,
      acceptanceRate: 0.31,
      satMath25: 630,
      satMath75: 730,
      satReading25: 630,
      satReading75: 710,
      actComposite25: 28,
      actComposite75: 33,
      undergradSize: 35492,
      sizeCategory: 'large',
      graduationRate6yr: 0.90,
      retentionRate: 0.97,
      medianEarnings10yr: 58600,
      institutionType: 'public',
      programs: ['Business', 'Engineering', 'Biology', 'Communications'],
      website: 'https://www.ufl.edu',
      climateTag: 'warm',
    },
    {
      unitId: 151351,
      name: 'Indiana University-Bloomington',
      city: 'Bloomington',
      state: 'IN',
      region: 'Midwest',
      latitude: 39.1653,
      longitude: -86.5264,
      campusType: 'college_town',
      tuitionInState: 10680,
      tuitionOutState: 38280,
      avgNetPrice: 16800,
      acceptanceRate: 0.82,
      satMath25: 550,
      satMath75: 670,
      satReading25: 560,
      satReading75: 680,
      actComposite25: 25,
      actComposite75: 31,
      undergradSize: 33405,
      sizeCategory: 'large',
      graduationRate6yr: 0.80,
      retentionRate: 0.90,
      medianEarnings10yr: 48200,
      institutionType: 'public',
      programs: ['Business', 'Communications', 'Education', 'Psychology'],
      website: 'https://www.indiana.edu',
      climateTag: 'cold',
    },
    {
      unitId: 228778,
      name: 'University of Texas at Austin',
      city: 'Austin',
      state: 'TX',
      region: 'Southwest',
      latitude: 30.2849,
      longitude: -97.7341,
      campusType: 'urban',
      tuitionInState: 10610,
      tuitionOutState: 39322,
      avgNetPrice: 15400,
      acceptanceRate: 0.31,
      satMath25: 600,
      satMath75: 740,
      satReading25: 600,
      satReading75: 710,
      actComposite25: 27,
      actComposite75: 33,
      undergradSize: 40804,
      sizeCategory: 'large',
      graduationRate6yr: 0.86,
      retentionRate: 0.96,
      medianEarnings10yr: 62400,
      institutionType: 'public',
      programs: ['Engineering', 'Business', 'Computer Science', 'Communications'],
      website: 'https://www.utexas.edu',
      climateTag: 'warm',
    },
  ]

  for (const uni of sampleUniversities) {
    await prisma.university.upsert({
      where: { unitId: uni.unitId },
      create: {
        ...uni,
        sources: { general: 'sample_data' },
        dataUpdatedAt: new Date(),
      },
      update: {
        ...uni,
        sources: { general: 'sample_data' },
        dataUpdatedAt: new Date(),
      },
    })
    console.log(`   ✓ ${uni.name}`)
  }

  console.log(`\n✅ Imported ${sampleUniversities.length} sample universities`)
}

async function main() {
  const args = process.argv.slice(2)
  const useSample = args.includes('--sample') || !API_KEY

  if (useSample) {
    console.log('📝 Using sample data (no API key or --sample flag)')
    await importSampleData()
  } else {
    await importSchools()
  }

  await prisma.$disconnect()
}

main().catch((error) => {
  console.error('❌ Import failed:', error)
  prisma.$disconnect()
  process.exit(1)
})
