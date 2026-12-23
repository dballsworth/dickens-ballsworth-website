export interface CalendarEvent {
  venue: string;
  address: string;
  location: string; // Full location from calendar (without emoji)
  description?: string; // Event description with promotional text
  startDate: string; // ISO timestamp or local YYYY-MM-DD
  endDate: string;   // Exclusive for all-day events
  allDay: boolean;
  timeRange: string; // "10:00 PM - 1:00 AM"
}
