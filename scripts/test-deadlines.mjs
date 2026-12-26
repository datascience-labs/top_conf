import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let vite;
let data;
let projectConferenceEvents;
let generateICS;
let DetailModal;
const raw = JSON.parse(await readFile(new URL('../src/data/conferences.json', import.meta.url), 'utf8'));
const byId = (rows, id) => rows.find((row) => row.id === id);

before(async () => {
  vite = await createServer({
    server: { middlewareMode: true, watch: null, hmr: false },
    appType: 'custom',
    configFile: false,
  });
  ({ CONFERENCES_2027: data } = await vite.ssrLoadModule('/src/data/conferences2027.ts'));
  ({ projectConferenceEvents, generateICS } = await vite.ssrLoadModule('/src/utils/calendarUtils.ts'));
  ({ ConferenceDetailModal: DetailModal } = await vite.ssrLoadModule('/src/components/ConferenceDetailModal.tsx'));
});
after(async () => vite?.close());

function eventBlock(ics, id) {
  const block = ics.split('BEGIN:VEVENT\r\n').find((part) => part.startsWith(`UID:${id}@`));
  assert.ok(block, `missing event ${id}`);
  return block.split('END:VEVENT')[0];
}

test('SIGIR canonical source dates, KST display, and no invented rebuttal', () => {
  const source = byId(raw, 'sigir-2027');
  const view = byId(data, source.id);
  assert.equal(source.milestones.abstract, '2027-01-14');
  assert.equal(source.milestones.submission, '2027-01-21');
  assert.equal(view.milestones.abstract, '2027-01-15');
  assert.equal(view.milestones.submission, '2027-01-22');
  assert.equal(view.milestones.notification, '2027-04-05');
  assert.equal(view.milestones.rebuttalStart, undefined);
  assert.equal(view.milestones.rebuttalEnd, undefined);
  const events = projectConferenceEvents([view], []);
  assert.equal(events.some((event) => event.type === 'rebuttal'), false);
  assert.equal(byId(events, 'sigir-2027-sub').startDate, '2027-01-22');
  const short = byId(view.extraTracks, 'sigir27-short');
  assert.equal(short.deadline, '2027-02-05');
  assert.equal(short.abstractDeadline, '2027-01-31');
  assert.equal(byId(view.extraTracks, 'sigir27-student').deadline, '2027-02-26');
  assert.ok(byId(events, 'sigir-2027-trk-sigir27-short-abs'));
});

test('WWW official 2026 rebuttal dates and 2027 notification remain date-only', () => {
  const source = byId(raw, 'www-2027');
  const view = byId(data, source.id);
  assert.equal(view.milestones.abstract, '2026-10-19');
  assert.equal(view.milestones.submission, '2026-10-26');
  assert.equal(view.milestones.rebuttalStart, '2026-12-15');
  assert.equal(view.milestones.rebuttalEnd, '2026-12-20');
  assert.equal(view.milestones.notification, '2027-01-04');
  assert.equal(source.milestones.submission, '2026-10-25');
  const ics = generateICS(projectConferenceEvents([view], []));
  assert.match(eventBlock(ics, 'www-2027-reb'), /DTSTART;VALUE=DATE:20261215\r\nDTEND;VALUE=DATE:20261221/);
  assert.match(eventBlock(ics, 'www-2027-noti'), /DTSTART;VALUE=DATE:20270104/);
  assert.match(eventBlock(ics, 'www-2027-sub'), /DTSTART:20261026T115900Z/);
  assert.match(eventBlock(ics, 'www-2027-trk-www27-resource'), /DTSTART:20261218T115900Z/);
});

test('verified deadlines export the exact UTC instant in either locale', () => {
  const sigir = byId(data, 'sigir-2027');
  for (const locale of ['ko', 'en']) {
    const ics = generateICS(projectConferenceEvents([sigir], [], locale));
    const sub = eventBlock(ics, 'sigir-2027-sub');
    assert.match(sub, /DTSTART:20270122T115900Z\r\nDURATION:PT1M/);
    assert.match(sub, /2027-01-21 23:59 AoE/);
    assert.match(sub, /2027-01-22 20:59 KST/);
    assert.match(sub, /DTSTAMP:\d{8}T\d{6}Z/);
    assert.match(eventBlock(ics, 'sigir-2027-abs'), /DTSTART:20270115T115900Z/);
    assert.match(eventBlock(ics, 'sigir-2027-trk-sigir27-short-abs'), /DTSTART:20270131T115900Z/);
    assert.match(eventBlock(ics, 'sigir-2027-trk-sigir27-short'), /DTSTART:20270205T115900Z/);
    const conference = eventBlock(ics, 'sigir-2027-conf');
    assert.match(conference, /DTSTART;VALUE=DATE:20270719\r\nDTEND;VALUE=DATE:20270725/);
    const uids = [...ics.matchAll(/^UID:(.+)$/gm)].map((m) => m[1]);
    assert.equal(uids.length, new Set(uids).size);
  }
});

test('other venues and custom events keep original all-day dates', () => {
  const unchanged = raw.filter((c) => !['sigir-2027', 'www-2027'].includes(c.id));
  for (const conf of unchanged) {
    assert.deepEqual(byId(data, conf.id), conf);
  }
  const events = projectConferenceEvents(unchanged.slice(0, 1), [
    { id: 'test-event', title: 'Local planning, not a deadline', type: 'custom', startDate: '2027-02-15', endDate: '2027-02-16' },
  ]);
  const ics = generateICS(events);
  assert.match(eventBlock(ics, 'test-event'), /DTSTART;VALUE=DATE:20270215\r\nDTEND;VALUE=DATE:20270217/);
  assert.ok(!ics.includes('DURATION:PT1M'));
});

test('conference detail actually renders the official and KST deadline in KO and EN', () => {
  const conference = byId(data, 'sigir-2027');
  for (const locale of ['ko', 'en']) {
    const html = renderToStaticMarkup(React.createElement(DetailModal, {
      locale, conference, referenceDate: '2026-12-26', isStarred: false,
      onToggleStar() {}, onClose() {}, onJumpToMonth() {},
    }));
    assert.match(html, /2027-01-22 20:59 KST/);
    assert.match(html, /2027-01-21 23:59 AoE/);
    assert.match(html, /2027-01-31 20:59 KST/);
  }
});
