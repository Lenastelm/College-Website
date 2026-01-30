import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getClimateFromTemp, delay } from '@/lib/utils'

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY
const BATCH_SIZE = 50
const DELAY_BETWEEN_BATCHES = 1000 // 1 second

interface WeatherResponse {
  main: {
    temp: number
  }
  weather: Array<{
    description: string
    icon: string
  }>
}

async function fetchWeather(lat: number, lon: number): Promise<WeatherResponse | null> {
  if (!OPENWEATHER_API_KEY) return null
  
  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=imperial&appid=${OPENWEATHER_API_KEY}`
    )
    
    if (!response.ok) {
      console.error(`Weather API error: ${response.status}`)
      return null
    }
    
    return await response.json()
  } catch (error) {
    console.error('Weather fetch error:', error)
    return null
  }
}

export async function POST(request: NextRequest) {
  try {
    // Verify secret
    const body = await request.json()
    const { secret, universityIds, batchSize = BATCH_SIZE } = body
    
    if (secret !== process.env.RATE_LIMIT_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    if (!OPENWEATHER_API_KEY) {
      return NextResponse.json(
        { error: 'OpenWeather API key not configured' },
        { status: 500 }
      )
    }

    // Get universities to update
    const whereClause = universityIds?.length
      ? { id: { in: universityIds } }
      : {
          latitude: { not: null },
          longitude: { not: null },
        }

    const universities = await prisma.university.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        latitude: true,
        longitude: true,
      },
      take: 500, // Max 500 at a time
    })

    const stats = {
      total: universities.length,
      updated: 0,
      failed: 0,
      errors: [] as string[],
    }

    // Process in batches
    for (let i = 0; i < universities.length; i += batchSize) {
      const batch = universities.slice(i, i + batchSize)
      
      await Promise.all(
        batch.map(async (uni) => {
          if (!uni.latitude || !uni.longitude) {
            stats.failed++
            stats.errors.push(`${uni.name}: Missing coordinates`)
            return
          }

          const weather = await fetchWeather(uni.latitude, uni.longitude)
          
          if (!weather) {
            stats.failed++
            stats.errors.push(`${uni.name}: Failed to fetch weather`)
            return
          }

          try {
            const temp = weather.main.temp
            await prisma.university.update({
              where: { id: uni.id },
              data: {
                currentTemp: temp,
                currentWeather: weather.weather[0]?.description || null,
                climateTag: getClimateFromTemp(temp),
                weatherUpdatedAt: new Date(),
              },
            })
            stats.updated++
          } catch (updateError) {
            stats.failed++
            stats.errors.push(`${uni.name}: Database update failed`)
          }
        })
      )

      // Delay between batches to respect rate limits
      if (i + batchSize < universities.length) {
        await delay(DELAY_BETWEEN_BATCHES)
      }
    }

    // Log the import
    await prisma.dataImportLog.create({
      data: {
        source: 'weather',
        status: stats.failed === 0 ? 'success' : stats.updated > 0 ? 'partial' : 'failed',
        recordsTotal: stats.total,
        recordsUpdated: stats.updated,
        recordsFailed: stats.failed,
        errors: stats.errors.length > 0 ? stats.errors.slice(0, 50) : undefined, // Keep first 50 errors
        startedAt: new Date(),
        completedAt: new Date(),
      },
    })

    return NextResponse.json({
      message: 'Weather update completed',
      stats,
    })
  } catch (error) {
    console.error('Weather update error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET endpoint to check last update status
export async function GET(request: NextRequest) {
  try {
    const secret = request.nextUrl.searchParams.get('secret')
    
    if (secret !== process.env.RATE_LIMIT_SECRET) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const lastUpdate = await prisma.dataImportLog.findFirst({
      where: { source: 'weather' },
      orderBy: { startedAt: 'desc' },
    })

    const weatherStats = await prisma.university.aggregate({
      _count: { weatherUpdatedAt: true },
      _max: { weatherUpdatedAt: true },
    })

    return NextResponse.json({
      lastImport: lastUpdate,
      stats: {
        universitiesWithWeather: weatherStats._count.weatherUpdatedAt,
        lastUpdate: weatherStats._max.weatherUpdatedAt,
      },
    })
  } catch (error) {
    console.error('Weather status error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
