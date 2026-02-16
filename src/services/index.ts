// ============================================
// EXPORTAÇÃO DOS SERVIÇOS
// ============================================

export {
  requestCalendarPermission,
  hasCalendarPermission,
  createCalendarEvent,
  deleteCalendarEvent,
} from './calendarService';
export type { CalendarEventData, CalendarEventResult } from './calendarService';

export { venueRepository } from './venueRepository';
export type { IVenueRepository } from './venueRepository';

export { artistRepository } from './artistRepository';
export type { IArtistRepository } from './artistRepository';

export { showRepository } from './showRepository';
export type { IShowRepository } from './showRepository';

export { supabase } from './supabase';
export { userRepository } from './userRepository';

export { cloudShowRepository } from './cloudShowRepository';
export { syncService } from './syncService';
export { contactRepository } from './contactRepository';
export { sharedShowRepository } from './sharedShowRepository';
export { notificationService } from './notificationService';
export { showCostRepository } from './showCostRepository';
export type { IShowCostRepository } from './showCostRepository';
