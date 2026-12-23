import IcalExpander from 'ical-expander';
import sanitizeHtml from 'sanitize-html';
import { formatTimeRange } from './dateFormat';
import type { CalendarEvent } from './types';

const CALENDAR_URL = 'https://calendar.google.com/calendar/ical/dickensandballsworth%40gmail.com/public/basic.ics';
const HOUR = 3_600_000;
const easternDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });

type Schedule = {
  events: CalendarEvent[];
  status: 'current' | 'stale' | 'unavailable';
};

let cache: { events: CalendarEvent[]; time: number } | undefined;
let pending: Promise<Schedule> | undefined;

function upcoming(events: CalendarEvent[], now: Date) {
  return events.filter(event => event.allDay
    ? event.endDate > easternDay.format(now)
    : Date.parse(event.endDate) > now.getTime());
}

export async function fetchCalendarEvents(): Promise<Schedule> {
  const now = new Date();
  if (cache && now.getTime() - cache.time < HOUR) {
    return { status: 'current', events: upcoming(cache.events, now) };
  }
  // Concurrent requests on the same Netlify instance share a single refresh.
  pending ??= refresh().finally(() => { pending = undefined; });
  return pending;
}

async function refresh(): Promise<Schedule> {
  try {
    const response = await fetch(CALENDAR_URL, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`Calendar HTTP ${response.status}`);
    const events = parseCalendar(await response.text(), new Date());
    cache = { events, time: Date.now() };
    return { status: 'current', events };
  } catch (error) {
    console.error('Calendar refresh failed', error instanceof Error ? error.name : 'Unknown error');
    const events = cache && Date.now() - cache.time < 24 * HOUR
      ? upcoming(cache.events, new Date()) : [];
    return { status: events.length ? 'stale' : 'unavailable', events };
  }
}

export function parseCalendar(ics: string, now: Date): CalendarEvent[] {
  if (!/^BEGIN:VCALENDAR\b/i.test(ics.trim()) || !/END:VCALENDAR$/i.test(ics.trim())) {
    throw new Error('Incomplete calendar');
  }
  const expander = new IcalExpander({ ics, maxIterations: 5000 });
  const until = new Date(now);
  until.setUTCFullYear(until.getUTCFullYear() + 1);
  // Include yesterday in the expansion so date-only events survive UTC midnight.
  const expanded = expander.between(new Date(now.getTime() - 24 * HOUR), until);
  const events: CalendarEvent[] = [];
  for (const entry of [...expanded.events, ...expanded.occurrences]) {
    // An edited occurrence carries its own venue, description and status.
    const item = entry.item ?? entry;
    const status = item.component.getFirstPropertyValue('status');
    const visibility = item.component.getFirstPropertyValue('class');
    if (status === 'CANCELLED' || visibility === 'PRIVATE' || visibility === 'CONFIDENTIAL') continue;
    const start = entry.startDate.toJSDate();
    const end = entry.endDate.toJSDate();
    const allDay = entry.startDate.isDate;
    const location = String(item.location || '');
    const venue = String(item.summary || location || 'TBA');
    const parts = location.split(',');
    const address = parts.length > 1 && !/^\s*\d/.test(location)
      ? parts.slice(1).join(',').trim() : location;
    events.push({
      venue, location, address, allDay,
      description: cleanDescription(item.description || ''),
      startDate: allDay ? entry.startDate.toString() : start.toISOString(),
      endDate: allDay ? entry.endDate.toString() : end.toISOString(),
      timeRange: allDay ? 'All day' : formatTimeRange(start, end),
    });
  }
  return upcoming(events, now).sort((a, b) => Date.parse(a.startDate) - Date.parse(b.startDate));
}

function cleanDescription(description: string) {
  return sanitizeHtml(description, {
    allowedTags: ['a', 'strong', 'em', 'br', 'u'],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    exclusiveFilter: frame => frame.tag === 'a' && /^https?:\/\/(meet|support)\.google\.com\//i.test(frame.attribs.href || ''),
  })
    .replace(/https?:\/\/(meet|support)\.google\.com\/[^\s<]*/gi, '')
    .replace(/join\s+with\s+google\s+meet:?|learn\s+more\s+about\s+meet\s+at:?/gi, '')
    .trim();
}
