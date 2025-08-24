import { supabase } from '../supabase'
import type {
  DatabaseEvent,
  EventInput,
  EventInsert,
  EventUpdate,
  EventResponse,
  EventsResponse
} from './eventsSchema'
import { transformEventInputToInsert, validateEventInput } from './eventsSchema'
import { generateEventEmbedding } from './embeddings'

/**
 * Create a new event with embedding
 */
export async function createEvent(eventInput: EventInput): Promise<EventResponse> {
  try {
    // Validate input
    const validationErrors = validateEventInput(eventInput)
    if (validationErrors.length > 0) {
      return {
        data: null,
        error: `Validation failed: ${validationErrors.join(', ')}`
      }
    }

    // Generate embedding for the event
    console.log('Generating embedding for new event...')
    let embedding: number[] | null = null
    
    try {
      embedding = await generateEventEmbedding(eventInput)
    } catch (embeddingError) {
      console.warn('Failed to generate embedding, continuing without it:', embeddingError)
      // Continue without embedding - we don't want embedding failure to prevent event creation
    }

    // Transform input to database format
    const eventInsert: EventInsert = {
      ...transformEventInputToInsert(eventInput),
      embedding: embedding
    }

    const { data, error } = await supabase
      .from('events')
      .insert(eventInsert)
      .select()
      .single()

    if (error) {
      console.error('Error creating event:', error)
      return { data: null, error: error.message }
    }

    console.log('Event created successfully with embedding:', data)
    return { data: data as DatabaseEvent, error: null }
  } catch (err) {
    console.error('Unexpected error creating event:', err)
    return { data: null, error: 'An unexpected error occurred while creating the event' }
  }
}

/**
 * Get all events
 */
export async function getAllEvents(): Promise<EventsResponse> {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching events:', error)
      return { data: null, error: error.message }
    }

    return { data: data as DatabaseEvent[], error: null }
  } catch (err) {
    console.error('Unexpected error fetching events:', err)
    return { data: null, error: 'An unexpected error occurred while fetching events' }
  }
}

/**
 * Get event by ID
 */
export async function getEventById(id: string): Promise<EventResponse> {
  try {
    if (!id) {
      return { data: null, error: 'Event ID is required' }
    }

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single()

    if (error) {
      console.error('Error fetching event:', error)
      return { data: null, error: error.message }
    }

    return { data: data as DatabaseEvent, error: null }
  } catch (err) {
    console.error('Unexpected error fetching event:', err)
    return { data: null, error: 'An unexpected error occurred while fetching the event' }
  }
}

/**
 * Update an existing event with optional embedding regeneration
 */
export async function updateEvent(
  id: string, 
  updates: Partial<EventInput>, 
  regenerateEmbedding: boolean = false
): Promise<EventResponse> {
  try {
    if (!id) {
      return { data: null, error: 'Event ID is required' }
    }

    // Validate updates
    const validationErrors = validateEventInput(updates)
    if (validationErrors.length > 0) {
      return {
        data: null,
        error: `Validation failed: ${validationErrors.join(', ')}`
      }
    }

    // Transform updates to database format
    const dbUpdates: EventUpdate = {}
    if (updates.eventLink !== undefined) dbUpdates.event_link = updates.eventLink
    if (updates.eventDescription !== undefined) dbUpdates.event_description = updates.eventDescription
    if (updates.eventSummary !== undefined) dbUpdates.event_summary = updates.eventSummary
    if (updates.venueName !== undefined) dbUpdates.venue_name = updates.venueName
    if (updates.venueAddress !== undefined) dbUpdates.venue_address = updates.venueAddress
    if (updates.venueType !== undefined) dbUpdates.venue_type = updates.venueType
    if (updates.startTime !== undefined) dbUpdates.start_time = updates.startTime
    if (updates.endTime !== undefined) dbUpdates.end_time = updates.endTime
    if (updates.cost !== undefined) dbUpdates.cost = updates.cost
    if (updates.otherHosts !== undefined) dbUpdates.other_hosts = updates.otherHosts
    if (updates.participantCount !== undefined) dbUpdates.participant_count = updates.participantCount
    if (updates.swagOrCash !== undefined) dbUpdates.swag_or_cash = updates.swagOrCash

    // Regenerate embedding if requested and content fields were updated
    if (regenerateEmbedding || updates.eventDescription || updates.eventSummary) {
      try {
        // Get current event data to merge with updates
        const currentEvent = await getEventById(id)
        if (currentEvent.data) {
          const fullEventData: EventInput = {
            eventLink: updates.eventLink ?? currentEvent.data.event_link,
            eventDescription: updates.eventDescription ?? currentEvent.data.event_description,
            eventSummary: updates.eventSummary ?? currentEvent.data.event_summary,
            venueName: updates.venueName ?? currentEvent.data.venue_name,
            venueAddress: updates.venueAddress ?? currentEvent.data.venue_address,
            venueType: updates.venueType ?? currentEvent.data.venue_type,
            startTime: updates.startTime ?? currentEvent.data.start_time,
            endTime: updates.endTime ?? currentEvent.data.end_time,
            cost: updates.cost ?? currentEvent.data.cost,
            otherHosts: updates.otherHosts ?? currentEvent.data.other_hosts,
            participantCount: updates.participantCount ?? currentEvent.data.participant_count,
            swagOrCash: updates.swagOrCash ?? currentEvent.data.swag_or_cash,
          }

          console.log('Regenerating embedding for updated event...')
          const embedding = await generateEventEmbedding(fullEventData)
          dbUpdates.embedding = embedding
        }
      } catch (embeddingError) {
        console.warn('Failed to regenerate embedding, continuing without it:', embeddingError)
      }
    }

    const { data, error } = await supabase
      .from('events')
      .update(dbUpdates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating event:', error)
      return { data: null, error: error.message }
    }

    console.log('Event updated successfully:', data)
    return { data: data as DatabaseEvent, error: null }
  } catch (err) {
    console.error('Unexpected error updating event:', err)
    return { data: null, error: 'An unexpected error occurred while updating the event' }
  }
}

/**
 * Delete an event
 */
export async function deleteEvent(id: string): Promise<{ error: string | null }> {
  try {
    if (!id) {
      return { error: 'Event ID is required' }
    }

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting event:', error)
      return { error: error.message }
    }

    console.log('Event deleted successfully')
    return { error: null }
  } catch (err) {
    console.error('Unexpected error deleting event:', err)
    return { error: 'An unexpected error occurred while deleting the event' }
  }
}

/**
 * Search events by similarity using vector embeddings
 */
export async function searchEventsBySimilarity(
  query: string, 
  limit: number = 10,
  threshold: number = 0.7
): Promise<EventsResponse> {
  try {
    if (!query.trim()) {
      return { data: null, error: 'Search query is required' }
    }

    // Generate embedding for the search query
    const { generateSearchEmbedding } = await import('./embeddings')
    const queryEmbedding = await generateSearchEmbedding(query)

    // Perform similarity search using pgvector
    const { data, error } = await supabase.rpc('search_events_by_similarity', {
      query_embedding: queryEmbedding,
      match_threshold: threshold,
      match_count: limit
    })

    if (error) {
      console.error('Error searching events by similarity:', error)
      return { data: null, error: error.message }
    }

    return { data: data as DatabaseEvent[], error: null }
  } catch (err) {
    console.error('Unexpected error searching events by similarity:', err)
    return { data: null, error: 'An unexpected error occurred while searching events' }
  }
}

/**
 * Get events by venue name (example of a custom query)
 */
export async function getEventsByVenue(venueName: string): Promise<EventsResponse> {
  try {
    if (!venueName) {
      return { data: null, error: 'Venue name is required' }
    }

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .ilike('venue_name', `%${venueName}%`)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching events by venue:', error)
      return { data: null, error: error.message }
    }

    return { data: data as DatabaseEvent[], error: null }
  } catch (err) {
    console.error('Unexpected error fetching events by venue:', err)
    return { data: null, error: 'An unexpected error occurred while fetching events' }
  }
}

/**
 * Get events within a date range
 */
export async function getEventsByDateRange(startDate: string, endDate: string): Promise<EventsResponse> {
  try {
    if (!startDate || !endDate) {
      return { data: null, error: 'Start date and end date are required' }
    }

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .gte('start_time', startDate)
      .lte('start_time', endDate)
      .order('start_time', { ascending: true })

    if (error) {
      console.error('Error fetching events by date range:', error)
      return { data: null, error: error.message }
    }

    return { data: data as DatabaseEvent[], error: null }
  } catch (err) {
    console.error('Unexpected error fetching events by date range:', err)
    return { data: null, error: 'An unexpected error occurred while fetching events' }
  }
}
