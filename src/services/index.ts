// ============================================
// EXPORTAÇÃO DOS SERVIÇOS
// ============================================

export { serviceRepository } from './serviceRepository';
export type { IServiceRepository } from './serviceRepository';

export { appointmentRepository } from './appointmentRepository';
export type { IAppointmentRepository, UpdateAppointmentDTO } from './appointmentRepository';

export {
  requestCalendarPermission,
  hasCalendarPermission,
  createCalendarEvent,
  deleteCalendarEvent,
} from './calendarService';
export type { CalendarEventData, CalendarEventResult } from './calendarService';

// Novos repositórios para eventos
export { venueRepository } from './venueRepository';
export type { IVenueRepository } from './venueRepository';

export { artistRepository } from './artistRepository';
export type { IArtistRepository } from './artistRepository';

export { showRepository } from './showRepository';
export type { IShowRepository } from './showRepository';
