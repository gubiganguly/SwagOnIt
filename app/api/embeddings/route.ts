import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { EventInput, createEventEmbeddingText } from '@/lib/supabase/events';

// Initialize OpenAI client (server-side only)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Generate an embedding vector for an event using OpenAI's text-embedding-3-small model
 */
async function generateEventEmbedding(eventInput: EventInput): Promise<number[]> {
  try {
    // Create a comprehensive text representation of the event
    const embeddingText = createEventEmbeddingText(eventInput)
    
    if (!embeddingText.trim()) {
      throw new Error('No content available to generate embedding')
    }

    console.log('Generating embedding for event text:', embeddingText.substring(0, 200) + '...')

    // Generate embedding using OpenAI's text-embedding-3-small model
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: embeddingText,
      encoding_format: 'float'
    })

    if (!response.data || response.data.length === 0) {
      throw new Error('No embedding data returned from OpenAI')
    }

    const embedding = response.data[0].embedding
    console.log('Generated embedding with', embedding.length, 'dimensions')

    return embedding
  } catch (error) {
    console.error('Error generating event embedding:', error)
    throw new Error(`Failed to generate embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * Generate embedding for a search query
 */
async function generateSearchEmbedding(query: string): Promise<number[]> {
  try {
    if (!query.trim()) {
      throw new Error('Query cannot be empty')
    }

    console.log('Generating search embedding for query:', query)

    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: query,
      encoding_format: 'float'
    })

    if (!response.data || response.data.length === 0) {
      throw new Error('No embedding data returned from OpenAI')
    }

    return response.data[0].embedding
  } catch (error) {
    console.error('Error generating search embedding:', error)
    throw new Error(`Failed to generate search embedding: ${error instanceof Error ? error.message : 'Unknown error'}`)
  }
}

/**
 * POST endpoint handler for generating embeddings
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    const { type, data } = body;

    // Validate OpenAI API key
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    let embedding: number[];

    if (type === 'event') {
      // Validate event data
      if (!data) {
        return NextResponse.json(
          { error: 'Event data is required' },
          { status: 400 }
        );
      }

      console.log('Generating embedding for event');
      embedding = await generateEventEmbedding(data);
    } else if (type === 'search') {
      // Validate search query
      if (!data || typeof data !== 'string' || data.trim().length === 0) {
        return NextResponse.json(
          { error: 'Search query is required and must be a non-empty string' },
          { status: 400 }
        );
      }

      console.log('Generating embedding for search query');
      embedding = await generateSearchEmbedding(data);
    } else {
      return NextResponse.json(
        { error: 'Invalid type. Must be "event" or "search"' },
        { status: 400 }
      );
    }

    console.log('Successfully generated embedding');

    // Return the embedding
    return NextResponse.json({
      success: true,
      embedding: embedding
    });

  } catch (error) {
    console.error('Embedding generation error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to generate embedding',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint handler for health check
 */
export async function GET() {
  return NextResponse.json({
    message: 'Embeddings API is running',
    status: 'healthy'
  });
}
