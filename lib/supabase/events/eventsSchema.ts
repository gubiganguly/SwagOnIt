// Database types for the events table
export interface DatabaseEvent {
  id: string
  event_link: string | null
  event_description: string | null
  event_summary: string | null
  venue_name: string | null
  venue_address: string | null
  venue_type: string | null
  start_time: string | null
  end_time: string | null
  cost: number
  other_hosts: string[]
  participant_count: number | null
  swag_or_cash: string[]
  embedding: number[] | null  // pgvector embedding
  created_at: string
  updated_at: string
}

// Input type for creating events (matches your existing EventData interface)
export interface EventInput {
  eventLink: string | null
  eventDescription: string | null
  eventSummary: string | null
  venueName: string | null
  venueAddress: string | null
  venueType: string | null
  startTime: string | null
  endTime: string | null
  cost: number
  otherHosts: string[]
  participantCount: number | null
  swagOrCash: string[]
}

// Type for inserting into database (optional fields)
export interface EventInsert {
  id?: string
  event_link?: string | null
  event_description?: string | null
  event_summary?: string | null
  venue_name?: string | null
  venue_address?: string | null
  venue_type?: string | null
  start_time?: string | null
  end_time?: string | null
  cost?: number
  other_hosts?: string[]
  participant_count?: number | null
  swag_or_cash?: string[]
  embedding?: number[] | null  // pgvector embedding
  created_at?: string
  updated_at?: string
}

// Type for updating database records
export interface EventUpdate {
  event_link?: string | null
  event_description?: string | null
  event_summary?: string | null
  venue_name?: string | null
  venue_address?: string | null
  venue_type?: string | null
  start_time?: string | null
  end_time?: string | null
  cost?: number
  other_hosts?: string[]
  participant_count?: number | null
  swag_or_cash?: string[]
  embedding?: number[] | null  // pgvector embedding
  updated_at?: string
}

// Response types for API operations
export interface EventResponse {
  data: DatabaseEvent | null
  error: string | null
}

export interface EventsResponse {
  data: DatabaseEvent[] | null
  error: string | null
}

// Transform function to convert frontend data to database format
export function transformEventInputToInsert(eventInput: EventInput): EventInsert {
  return {
    event_link: eventInput.eventLink,
    event_description: eventInput.eventDescription,
    event_summary: eventInput.eventSummary,
    venue_name: eventInput.venueName,
    venue_address: eventInput.venueAddress,
    venue_type: eventInput.venueType,
    start_time: eventInput.startTime,
    end_time: eventInput.endTime,
    cost: eventInput.cost,
    other_hosts: eventInput.otherHosts,
    participant_count: eventInput.participantCount,
    swag_or_cash: eventInput.swagOrCash,
  }
}

// Transform function to convert database data to frontend format
export function transformDatabaseEventToInput(dbEvent: DatabaseEvent): EventInput {
  return {
    eventLink: dbEvent.event_link,
    eventDescription: dbEvent.event_description,
    eventSummary: dbEvent.event_summary,
    venueName: dbEvent.venue_name,
    venueAddress: dbEvent.venue_address,
    venueType: dbEvent.venue_type,
    startTime: dbEvent.start_time,
    endTime: dbEvent.end_time,
    cost: dbEvent.cost,
    otherHosts: dbEvent.other_hosts,
    participantCount: dbEvent.participant_count,
    swagOrCash: dbEvent.swag_or_cash,
  }
}

// Validation functions
export function validateEventInput(eventInput: Partial<EventInput>): string[] {
  const errors: string[] = []
  
  // Add validation rules as needed
  if (eventInput.cost !== undefined && eventInput.cost < 0) {
    errors.push('Cost cannot be negative')
  }
  
  if (eventInput.participantCount !== undefined && eventInput.participantCount !== null && eventInput.participantCount < 0) {
    errors.push('Participant count cannot be negative')
  }
  
  if (eventInput.startTime && eventInput.endTime) {
    const start = new Date(eventInput.startTime)
    const end = new Date(eventInput.endTime)
    if (start >= end) {
      errors.push('End time must be after start time')
    }
  }
  
  return errors
}

// Helper function to create a text representation of an event for embedding
export function createEventEmbeddingText(eventInput: EventInput): string {
  const parts: string[] = []
  
  if (eventInput.eventSummary) parts.push(`Summary: ${eventInput.eventSummary}`)
  if (eventInput.eventDescription) parts.push(`Description: ${eventInput.eventDescription}`)
  if (eventInput.venueName) parts.push(`Venue: ${eventInput.venueName}`)
  if (eventInput.venueType) parts.push(`Venue Type: ${eventInput.venueType}`)
  if (eventInput.venueAddress) parts.push(`Location: ${eventInput.venueAddress}`)
  if (eventInput.startTime) parts.push(`Start Time: ${eventInput.startTime}`)
  if (eventInput.endTime) parts.push(`End Time: ${eventInput.endTime}`)
  parts.push(`Cost: ${eventInput.cost === 0 ? 'Free' : `$${eventInput.cost}`}`)
  if (eventInput.participantCount) parts.push(`Expected Participants: ${eventInput.participantCount}`)
  if (eventInput.otherHosts.length > 0) parts.push(`Other Hosts: ${eventInput.otherHosts.join(', ')}`)
  if (eventInput.swagOrCash.length > 0) parts.push(`Offering: ${eventInput.swagOrCash.join(', ')}`)
  
  return parts.join('\n')
}
