import { EventInput } from './eventsSchema'

/**
 * Generate an embedding vector for an event using the embeddings API
 * @param eventInput - The event data to generate an embedding for
 * @returns Promise<number[]> - The embedding vector (1536 dimensions)
 */
export async function generateEventEmbedding(eventInput: EventInput): Promise<number[]> {
  try {
    console.log('Calling embeddings API for event...')

    const response = await fetch('/api/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'event',
        data: eventInput
      })
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    
    if (!result.success || !result.embedding) {
      throw new Error('Invalid response from embeddings API')
    }

    console.log('Generated embedding with', result.embedding.length, 'dimensions')
    return result.embedding
  } catch (error) {
    console.error('Error generating event embedding:', error)
    throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Batch generate embeddings for multiple events
 * @param events - Array of event inputs to generate embeddings for
 * @returns Promise<number[][]> - Array of embedding vectors
 */
export async function generateEventEmbeddings(events: EventInput[]): Promise<number[][]> {
  try {
    console.log(`Generating embeddings for ${events.length} events`)

    // Generate embeddings one by one to avoid overwhelming the API
    const embeddings: number[][] = []
    
    for (const event of events) {
      const embedding = await generateEventEmbedding(event)
      embeddings.push(embedding)
    }

    return embeddings
  } catch (error) {
    console.error('Error generating event embeddings:', error)
    throw new Error(`Failed to generate embeddings: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Generate embedding for a search query
 * @param query - Search query text
 * @returns Promise<number[]> - The embedding vector for the query
 */
export async function generateSearchEmbedding(query: string): Promise<number[]> {
  try {
    if (!query.trim()) {
      throw new Error('Query cannot be empty')
    }

    console.log('Generating search embedding for query:', query)

    const response = await fetch('/api/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'search',
        data: query
      })
    })

    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`)
    }

    const result = await response.json()
    
    if (!result.success || !result.embedding) {
      throw new Error('Invalid response from embeddings API')
    }

    return result.embedding
  } catch (error) {
    console.error('Error generating search embedding:', error)
    throw new Error(`Failed to generate search embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}
