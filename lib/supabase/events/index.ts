// Export all types
export type {
  DatabaseEvent,
  EventInput,
  EventInsert,
  EventUpdate,
  EventResponse,
  EventsResponse
} from './eventsSchema'

// Export utility functions
export {
  transformEventInputToInsert,
  transformDatabaseEventToInput,
  validateEventInput,
  createEventEmbeddingText
} from './eventsSchema'

// Export all CRUD functions
export {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getEventsByVenue,
  getEventsByDateRange,
  searchEventsBySimilarity
} from './eventsModel'

// Export embedding functions
export {
  generateEventEmbedding,
  generateEventEmbeddings,
  generateSearchEmbedding
} from './embeddings'
