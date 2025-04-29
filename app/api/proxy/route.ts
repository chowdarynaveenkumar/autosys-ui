import { NextRequest, NextResponse } from 'next/server'
import base64 from 'base-64'
import fetch from 'node-fetch'
import https from 'https'

// Create HTTPS agent with relaxed SSL verification (for development only)
const httpsAgent = new https.Agent({
  rejectUnauthorized: false
})

// Helper function to handle fetch errors
async function handleFetch(url: string, options: any) {
  try {
    const response = await fetch(url, {
      ...options,
      agent: httpsAgent
    })
    return { response, error: null }
  } catch (error) {
    return { response: null, error }
  }
}

// Helper function to validate and format response data
function validateResponseData(data: any) {
  //console.log('Raw response data:', data)
  
  // If data is already an array, return it
  if (Array.isArray(data)) {
    return data
  }
  
  // If data has a jobs property that's an array, return that
  if (data && Array.isArray(data.jobs)) {
    return data.jobs
  }
  
  // If data is an object, wrap it in an array
  if (data && typeof data === 'object') {
    return [data]
  }
  
  // If data is null or undefined, return empty array
  if (data == null) {
    return []
  }
  
  // For any other case, return empty array
  return data
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const url = searchParams.get('url')
  
  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })
  }

  try {
    console.log('Proxy GET request to:', url)
    console.log('Headers:', {
      Authorization: request.headers.get('Authorization'),
      'Content-Type': request.headers.get('Content-Type')
    })

    const contentType = url.includes('jil/job') 
      ? 'application/text' 
      : 'application/json'

    const { response, error } = await handleFetch(url, {
      headers: {
        'Authorization': request.headers.get('Authorization') || '',
        'Content-Type': contentType,
      },
    })

    if (error) {
      console.error('Proxy GET fetch error:', error)
      return NextResponse.json({ 
        error: 'Proxy request failed',
        details: error instanceof Error ? error.message : String(error),
        type: 'fetch_error'
      }, { status: 500 })
    }

    if (!response!.ok) {
      const errorText = await response!.text()
      console.error('Proxy GET error:', {
        status: response!.status,
        statusText: response!.statusText,
        error: errorText
      })
      return NextResponse.json({ 
        error: 'Proxy request failed',
        details: {
          status: response!.status,
          statusText: response!.statusText,
          error: errorText
        }
      }, { status: response!.status })
    }

    // Handle potentially empty response for 201 Created
    const responseText = await response!.text();
    let data = {};
    
    if (responseText) {
      try {
        if (url.includes('jil/job')) {
          data = responseText
        } else {
          data = JSON.parse(responseText);
        }
      } catch (error) {
        console.log('Response was not JSON, using empty object');
      }
    }

    const validatedData = validateResponseData(data)
    //console.log('Validated response data:', validatedData)
    
    return NextResponse.json(validatedData)
  } catch (error) {
    console.error('Proxy GET exception:', error)
    return NextResponse.json({ 
      error: 'Proxy request failed',
      details: error instanceof Error ? error.message : String(error),
      type: 'exception'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const url = searchParams.get('url')
  
  if (!url) {
    return NextResponse.json({ error: 'URL parameter is required' }, { status: 400 })
  }

  try {
    console.log('Proxy POST request to:', url)
    console.log('Headers:', {
      Authorization: request.headers.get('Authorization'),
      'Content-Type': request.headers.get('Content-Type')
    })

    const body = await request.json()
    console.log('Request body:', body)

    const contentType = url.includes('jil/job') 
      ? 'application/text' 
      : 'application/json'

    const { response, error } = await handleFetch(url, {
      method: 'POST',
      headers: {
        'Authorization': request.headers.get('Authorization') || '',
        'Content-Type': contentType,
      },
      body: JSON.stringify(body),
    })

    if (error) {
      console.error('Proxy POST fetch error:', error)
      return NextResponse.json({ 
        error: 'Proxy request failed',
        details: error instanceof Error ? error.message : String(error),
        type: 'fetch_error'
      }, { status: 500 })
    }

    if (!response!.ok) {
      const errorText = await response!.text()
      console.error('Proxy POST error:', {
        status: response!.status,
        statusText: response!.statusText,
        error: errorText
      })
      return NextResponse.json({ 
        error: 'Proxy request failed',
        details: {
          status: response!.status,
          statusText: response!.statusText,
          error: errorText
        }
      }, { status: response!.status })
    }

    // Handle potentially empty response for 201 Created
    const responseText = await response!.text();
    let data = {};
    
    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch (error) {
        console.log('Response was not JSON, using empty object');
      }
    }

    const validatedData = validateResponseData(data)
    console.log('Validated response data:', validatedData)
    
    return NextResponse.json(validatedData)
  } catch (error) {
    console.error('Proxy POST exception:', error)
    return NextResponse.json({ 
      error: 'Proxy request failed',
      details: error instanceof Error ? error.message : String(error),
      type: 'exception'
    }, { status: 500 })
  }
} 