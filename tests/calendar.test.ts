import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchCalendarEvents, parseCalendar } from '../src/utils/calendar';

const start = new Date('2027-01-01T12:00:00Z');
const event = ['UID:gig', 'SUMMARY:Original', 'LOCATION:One Street', 'DTSTART:20270102T000000Z', 'DTEND:20270102T020000Z'];
function calendar(...entries: string[][]) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', ...entries.flatMap(e => ['BEGIN:VEVENT', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
}

test('changed and cancelled occurrences are independent', () => {
  const shows = parseCalendar(calendar(
    [...event, 'RRULE:FREQ=WEEKLY;COUNT=4'],
    ['UID:gig', 'RECURRENCE-ID:20270109T000000Z', 'DTSTART:20270109T010000Z', 'DTEND:20270109T030000Z',
     'SUMMARY:New Room', 'LOCATION:Two Street', 'DESCRIPTION:New doors time'],
    ['UID:gig', 'RECURRENCE-ID:20270116T000000Z', 'DTSTART:20270116T000000Z', 'DTEND:20270116T020000Z', 'STATUS:CANCELLED'],
  ), start);
  assert.deepEqual(shows.map(s => s.venue), ['Original', 'New Room', 'Original']);
  assert.equal(shows[1].location, 'Two Street');
  assert.equal(shows[1].description, 'New doors time');
  assert.equal(shows[1].timeRange, '8:00 PM - 10:00 PM');
});

test('private and cancelled events are omitted', () => {
  for (const flag of ['STATUS:CANCELLED', 'CLASS:PRIVATE', 'CLASS:CONFIDENTIAL']) {
    assert.equal(parseCalendar(calendar([...event, flag]), start).length, 0);
  }
});

test('date-only shows stay on the correct Eastern calendar day', () => {
  const ics = calendar(['UID:day', 'SUMMARY:Festival', 'DTSTART;VALUE=DATE:20270105', 'DTEND;VALUE=DATE:20270106']);
  const [show] = parseCalendar(ics, new Date('2027-01-06T03:00Z'));
  assert.equal(show.startDate, '2027-01-05');
  assert.equal(show.timeRange, 'All day');
  assert.equal(parseCalendar(ics, new Date('2027-01-06T05:00Z')).length, 0);
});

test('weekly local times survive daylight saving time', () => {
  const shows = parseCalendar(calendar(['UID:dst', 'DTSTART;TZID=America/New_York:20270312T210000',
    'DTEND;TZID=America/New_York:20270312T230000', 'RRULE:FREQ=WEEKLY;COUNT=2']), start);
  assert.deepEqual(shows.map(show => show.timeRange), ['9:00 PM - 11:00 PM', '9:00 PM - 11:00 PM']);
});

test('descriptions preserve venue links and discard unrelated markup and meeting links', () => {
  const [show] = parseCalendar(calendar([...event,
    'DESCRIPTION:<div><a href="https://example.org/" style="color:red">Venue</a> <a href="https://meet.google.com/test">Meet</a></div>']), start);
  assert.equal(show.description, '<a href="https://example.org/">Venue</a>');
});

test('outages, invalid responses and a successfully empty calendar have distinct handling', async t => {
  const responses = [new Response('', { status: 503 }), new Response('<html></html>'), new Response(calendar())];
  const request = t.mock.method(globalThis, 'fetch', async () => responses.shift()!);
  assert.equal((await fetchCalendarEvents()).status, 'unavailable');
  assert.equal((await fetchCalendarEvents()).status, 'unavailable');
  const [a,b] = await Promise.all([fetchCalendarEvents(), fetchCalendarEvents()]);
  assert.deepEqual(a, { status: 'current', events: [] });
  assert.deepEqual(b, a);
  assert.deepEqual(await fetchCalendarEvents(), a);
  assert.equal(request.mock.callCount(), 3);
});
