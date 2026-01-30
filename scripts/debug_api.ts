import 'dotenv/config'

const API_KEY = process.env.COLLEGE_SCORECARD_API_KEY

async function debug() {
  console.log('API Key exists:', !!API_KEY)
  console.log('API Key preview:', API_KEY?.slice(0, 8) + '...')
  
  const url = `https://api.data.gov/ed/collegescorecard/v1/schools?api_key=${API_KEY}&per_page=2&school.degrees_awarded.highest__range=3..4`
  
  console.log('\nFetching...')
  const response = await fetch(url)
  const data = await response.json()
  
  console.log('Status:', response.status)
  
  if (data.results && data.results.length > 0) {
    const school = data.results[0]
    console.log('\n✅ First school fields:')
    console.log('Keys:', Object.keys(school).slice(0, 10))
    console.log('school key content:', Object.keys(school.school || {}))
    console.log('Name:', school.school?.name)
    console.log('City:', school.school?.city)
    console.log('State:', school.school?.state)
  } else {
    console.log('\n❌ Error:', JSON.stringify(data, null, 2))
  }
}

debug()
