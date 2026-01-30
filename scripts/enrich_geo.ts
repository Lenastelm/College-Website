/**
 * Enrich University Data with Geo Information
 * 
 * This script enriches university records with geographic data including
 * coordinates (if missing), region assignment, and climate tag estimation.
 * 
 * Usage:
 *   npm run import:geo
 */

import { PrismaClient } from '@prisma/client'
import { getRegion, getClimateFromTemp } from '../src/lib/utils'

const prisma = new PrismaClient()

// State climate mappings (simplified based on average annual temperatures)
const STATE_CLIMATES: Record<string, 'warm' | 'mild' | 'cold'> = {
  // Warm states (avg > 65°F)
  FL: 'warm', HI: 'warm', LA: 'warm', TX: 'warm', AZ: 'warm',
  GA: 'warm', SC: 'warm', AL: 'warm', MS: 'warm', 
  // Mild states (avg 50-65°F)
  CA: 'mild', NC: 'mild', TN: 'mild', VA: 'mild', AR: 'mild',
  OK: 'mild', NM: 'mild', NV: 'mild', OR: 'mild', WA: 'mild',
  KY: 'mild', MO: 'mild', KS: 'mild', MD: 'mild', DE: 'mild',
  NJ: 'mild', DC: 'mild', WV: 'mild', UT: 'mild', CO: 'mild',
  // Cold states (avg < 50°F)
  NY: 'cold', PA: 'cold', OH: 'cold', MI: 'cold', IN: 'cold',
  IL: 'cold', WI: 'cold', MN: 'cold', IA: 'cold', NE: 'cold',
  SD: 'cold', ND: 'cold', MT: 'cold', WY: 'cold', ID: 'cold',
  ME: 'cold', NH: 'cold', VT: 'cold', MA: 'cold', CT: 'cold',
  RI: 'cold', AK: 'cold',
}

// Average temperatures by state (simplified, in Fahrenheit)
const STATE_AVG_TEMPS: Record<string, { annual: number; winter: number; summer: number }> = {
  FL: { annual: 71, winter: 58, summer: 82 },
  HI: { annual: 75, winter: 73, summer: 78 },
  TX: { annual: 65, winter: 47, summer: 83 },
  AZ: { annual: 62, winter: 46, summer: 86 },
  CA: { annual: 60, winter: 48, summer: 75 },
  GA: { annual: 64, winter: 47, summer: 80 },
  NC: { annual: 60, winter: 42, summer: 77 },
  NY: { annual: 48, winter: 28, summer: 72 },
  MA: { annual: 50, winter: 29, summer: 72 },
  IL: { annual: 51, winter: 26, summer: 76 },
  PA: { annual: 50, winter: 30, summer: 73 },
  OH: { annual: 51, winter: 29, summer: 74 },
  MI: { annual: 45, winter: 24, summer: 70 },
  WA: { annual: 52, winter: 40, summer: 67 },
  CO: { annual: 50, winter: 30, summer: 70 },
  MN: { annual: 42, winter: 13, summer: 72 },
  // Add more as needed
}

async function enrichGeoData() {
  console.log('🌍 Starting Geo Data Enrichment...')
  const startTime = Date.now()

  const stats = {
    total: 0,
    updated: 0,
    skipped: 0,
    errors: [] as string[],
  }

  // Get all universities
  const universities = await prisma.university.findMany({
    select: {
      id: true,
      name: true,
      state: true,
      city: true,
      region: true,
      climateTag: true,
      avgTempAnnual: true,
    },
  })

  stats.total = universities.length
  console.log(`📊 Processing ${universities.length} universities...`)

  for (const uni of universities) {
    try {
      const updates: Record<string, unknown> = {}

      // Add region if missing
      if (!uni.region && uni.state) {
        updates.region = getRegion(uni.state)
      }

      // Add climate tag if missing
      if (!uni.climateTag && uni.state) {
        const stateClimate = STATE_CLIMATES[uni.state]
        if (stateClimate) {
          updates.climateTag = stateClimate
        }
      }

      // Add average temperatures if missing
      if (!uni.avgTempAnnual && uni.state) {
        const temps = STATE_AVG_TEMPS[uni.state]
        if (temps) {
          updates.avgTempAnnual = temps.annual
          updates.avgTempWinter = temps.winter
          updates.avgTempSummer = temps.summer
        }
      }

      // Update if we have changes
      if (Object.keys(updates).length > 0) {
        await prisma.university.update({
          where: { id: uni.id },
          data: updates,
        })
        stats.updated++
      } else {
        stats.skipped++
      }
    } catch (error) {
      stats.errors.push(`Failed to update ${uni.name}: ${error instanceof Error ? error.message : 'Unknown'}`)
    }
  }

  // Log the enrichment
  await prisma.dataImportLog.create({
    data: {
      source: 'geo',
      status: stats.errors.length === 0 ? 'success' : stats.updated > 0 ? 'partial' : 'failed',
      recordsTotal: stats.total,
      recordsUpdated: stats.updated,
      recordsFailed: stats.errors.length,
      errors: stats.errors.length > 0 ? stats.errors.slice(0, 50) : undefined,
      startedAt: new Date(startTime),
      completedAt: new Date(),
    },
  })

  const duration = ((Date.now() - startTime) / 1000).toFixed(1)
  console.log('\n📊 Enrichment Summary:')
  console.log(`   Total processed: ${stats.total}`)
  console.log(`   Updated: ${stats.updated}`)
  console.log(`   Skipped (no changes): ${stats.skipped}`)
  console.log(`   Errors: ${stats.errors.length}`)
  console.log(`   Duration: ${duration}s`)
}

async function main() {
  await enrichGeoData()
  await prisma.$disconnect()
}

main().catch((error) => {
  console.error('❌ Enrichment failed:', error)
  prisma.$disconnect()
  process.exit(1)
})
