import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCalendar} from '../scripts/sync-calendar.mjs';
test('calendar accepts valid all-day events only',()=>{const text='BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20270114\nSUMMARY:Festival\\, day\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20270231\nSUMMARY:Invalid\nEND:VEVENT\nEND:VCALENDAR';const events=parseCalendar(text,'https://example.org/calendar');assert.equal(events.length,1);assert.equal(events[0].date,'2027-01-14');assert.equal(events[0].title,'Festival, day')});
