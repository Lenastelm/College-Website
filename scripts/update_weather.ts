/**
 * Update Weather Data for Universities
 * 
 * This script updates current weather data for all universities
 * using the OpenWeather API. It can be run as a cron job or manually.
 * 
 * Requires: OPENWEATHER_API_KEY in .env
 * 
 * Usage:
 *   npm run import:weather
 * 
 * Recommended cron schedule: Every 6 hours
 */

import { PrismaClient } from '@prisma/client'
import { getClimateFromTemp } from '../src/lib/utils'

const prisma = new PrismaClient()

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY
const BATCH_SIZE = 50
const DELAY_BETWEEN_REQUESTS = 100 // ms, to respect rate limits
const DELAY_BETWEEN_BATCHES = 2000 // ms

interface WeatherResponse {
  main: {
    temp: number
    feels_like: number
    humidity: number
  }
  weather: Array<{
    main: string
    description: string
    icon: string
  }>
  wind: {
    speed: number
  }
}

async function fetchWeather(lat: number, lon: number): Promise<WeatherResponse | null> {
  if (!OPENWEATHER_API_KEY) return null

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=imperial&appid=${OPENWEATHER_API_KEY}`

  try {
    const response = await fetch(url)
    
    if (!response.ok) {
      if (response.status === 429) {
        console.log('   ⚠️  Rate limited, waiting...')
        await sleep(5000)
        return fetchWeather(lat, lon) // Retry
      }
      throw new Error(`API error: ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    console.error(`   Weather fetch error: ${error instanceof Error ? error.message : 'Unknown'}`)
    return null
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function updateWeatherData() {
  console.log('🌤️  Starting Weather Update...')
  const startTime = Date.now()

  if (!OPENWEATHER_API_KEY) {
    console.log('❌ OPENWEATHER_API_KEY not found in environment')
    console.log('   Get a free API key at: https://openweathermap.org/api')
    return
  }

  const stats = {
    total: 0,
    updated: 0,
    failed: 0,
    skipped: 0,
    errors: [] as string[],
  }

  // Get universities with coordinates
  const universities = await prisma.university.findMany({
    where: {
      latitude: { not: null },
      longitude: { not: null },
    },
    select: {
      id: true,
      name: true,
      latitude: true,
      longitude: true,
      state: true,
    },
    orderBy: { name: 'asc' },
  })

  stats.total = universities.length
  console.log(`📊 Found ${universities.length} universities with coordinates`)

  // Process in batches
  for (let i = 0; i < universities.length; i += BATCH_SIZE) {
    const batch = universities.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(universities.length / BATCH_SIZE)
    
    console.log(`\n📦 Processing batch ${batchNum}/${totalBatches}...`)

    for (const uni of batch) {
      if (!uni.latitude || !uni.longitude) {
        stats.skipped++
        continue
      }

      try {
        const weather = await fetchWeather(uni.latitude, uni.longitude)

        if (!weather) {
          stats.failed++
          stats.errors.push(`${uni.name}: Failed to fetch weather`)
          continue
        }

        const temp = weather.main.temp
        const climateTag = getClimateFromTemp(temp)

        await prisma.university.update({
          where: { id: uni.id },
          data: {
            currentTemp: temp,
            currentWeather: weather.weather[0]?.description || null,
            climateTag: climateTag,
            weatherUpdatedAt: new Date(),
          },
        })

        stats.updated++
        console.log(`   ✓ ${uni.name}: ${temp.toFixed(0)}°F, ${weather.weather[0]?.description}`)

        // Rate limiting delay
        await sleep(DELAY_BETWEEN_REQUESTS)
      } catch (error) {
        stats.failed++
        const msg = error instanceof Error ? error.message : 'Unknown error'
        stats.errors.push(`${uni.name}: ${msg}`)
        console.log(`   ✗ ${uni.name}: ${msg}`)
      }
    }

    // Delay between batches
    if (i + BATCH_SIZE < universities.length) {
      console.log(`   ⏳ Waiting before next batch...`)
      await sleep(DELAY_BETWEEN_BATCHES)
    }
  }

  // Log the update
  await prisma.dataImportLog.create({
    data: {
      source: 'weather',
      status: stats.failed === 0 ? 'success' : stats.updated > 0 ? 'partial' : 'failed',
      recordsTotal: stats.total,
      recordsUpdated: stats.updated,
      recordsFailed: stats.failed,
      errors: stats.errors.length > 0 ? stats.errors.slice(0, 50) : undefined,
      startedAt: new Date(startTime),
      completedAt: new Date(),
    },
  })

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log('\n📊 Weather Update Summary:')
  console.log(`   Total universities: ${stats.total}`)
  console.log(`   Updated: ${stats.updated}`)
  console.log(`   Failed: ${stats.failed}`)
  console.log(`   Skipped (no coords): ${stats.skipped}`)
  console.log(`   Duration: ${duration}s`)

  if (stats.errors.length > 0) {
    console.log('\n⚠️  Errors (first 10):')
    stats.errors.slice(0, 10).forEach(err => console.log(`   - ${err}`))
  }
}

// Mock weather update for testing without API
async function mockWeatherUpdate() {
  console.log('🧪 Running mock weather update (no API key)...')

  const universities = await prisma.university.findMany({
    select: { id: true, name: true, state: true },
    take: 10,
  })

  // State temperature estimates
  const stateTemps: Record<string, number> = {
    FL: 78, TX: 72, CA: 68, AZ: 75, GA: 65,
    NY: 45, MA: 42, IL: 40, PA: 43, OH: 42,
    MI: 38, WA: 52, CO: 48, MN: 35, NC: 58,
  }

  for (const uni of universities) {
    const temp = stateTemps[uni.state] || 55
    const variation = (Math.random() - 0.5) * 10 // ±5°F variation

    await prisma.university.update({
      where: { id: uni.id },
      data: {
        currentTemp: temp + variation,
        currentWeather: temp > 70 ? 'sunny' : temp > 50 ? 'partly cloudy' : 'cloudy',
        climateTag: getClimateFromTemp(temp),
        weatherUpdatedAt: new Date(),
      },
    })

    console.log(`   ✓ ${uni.name}: ${(temp + variation).toFixed(0)}°F`)
  }

  console.log(`\n✅ Mock updated ${universities.length} universities`)
}

async function main() {
  const args = process.argv.slice(2)
  const useMock = args.includes('--mock') || !OPENWEATHER_API_KEY

  if (useMock) {
    await mockWeatherUpdate()
  } else {
    await updateWeatherData()
  }

  await prisma.$disconnect()
}

main().catch((error) => {
  console.error('❌ Weather update failed:', error)
  prisma.$disconnect()
  process.exit(1)
})
