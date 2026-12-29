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
let deadlineInstant;
let Dashboard;
let AnnualMonths;
let Month;
let ExportModal;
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
  ({ deadlineInstant } = await vite.ssrLoadModule('/src/utils/deadlineUtils.ts'));
  ({ DashboardUpcomingView: Dashboard } = await vite.ssrLoadModule('/src/components/DashboardUpcomingView.tsx'));
  ({ AnnualMonthsView: AnnualMonths } = await vite.ssrLoadModule('/src/components/AnnualMonthsView.tsx'));
  ({ GoogleCalendarMonthView: Month } = await vite.ssrLoadModule('/src/components/GoogleCalendarMonthView.tsx'));
  ({ IcsExportModal: ExportModal } = await vite.ssrLoadModule('/src/components/IcsExportModal.tsx'));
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
  const unchanged = raw.filter((c) => !['sigir-2027', 'www-2027', 'icde-2027', 'kdd-2027'].includes(c.id));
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

test('ICDE round 2 official dates, approximate notification, and Pacific standard time', () => {
  const source = byId(raw, 'icde-2027');
  const view = byId(data, source.id);
  assert.equal(source.milestones.submission, '2026-11-11');
  assert.equal(source.milestones.cameraReady, '2027-03-10');
  assert.equal(view.milestones.submission, '2026-11-12');
  assert.equal(view.milestones.cameraReady, '2027-03-11');
  assert.equal(view.milestones.rebuttalStart, '2027-01-08');
  assert.equal(view.milestones.rebuttalEnd, '2027-01-15');
  assert.equal(view.milestones.notification, '2027-02-10');
  assert.equal(view.milestones.notificationApproximate, true);
  assert.equal(view.milestones.conferenceStart, '2027-05-17');
  assert.equal(view.milestones.conferenceEnd, '2027-05-21');
  const events = projectConferenceEvents([view], [], 'en');
  assert.match(byId(events, 'icde-2027-noti').title, /approx/);
  assert.equal(byId(events, 'icde-2027-cr').startDate, '2027-03-11');
  const ics = generateICS(events);
  assert.match(eventBlock(ics, 'icde-2027-sub'), /DTSTART:20261112T010000Z\r\nDURATION:PT1M/);
  const cr = eventBlock(ics, 'icde-2027-cr');
  // March 10 is still standard time: DST begins March 14, 2027.
  assert.match(cr, /DTSTART:20270311T010000Z\r\nDURATION:PT1M/);
  assert.match(cr, /2027-03-10 17:00 Pacific Time/);
  assert.match(cr, /2027-03-11 10:00 KST/);
  assert.match(eventBlock(ics, 'icde-2027-reb'), /DTSTART;VALUE=DATE:20270108\r\nDTEND;VALUE=DATE:20270116/);
  assert.match(eventBlock(ics, 'icde-2027-noti'), /DTSTART;VALUE=DATE:20270210/);
  assert.match(eventBlock(ics, 'icde-2027-conf'), /DTSTART;VALUE=DATE:20270517\r\nDTEND;VALUE=DATE:20270522/);
});

test('Pacific conversion handles both DST transitions independent of host TZ', () => {
  const timing = (officialDate) => ({ officialDate, time: '17:00', zone: 'Pacific Time', sourceUrl: 'https://icde2027.github.io/important-dates.html' });
  const cases = [
    ['2027-03-13', '2027-03-14T01:00:00.000Z'],
    ['2027-03-14', '2027-03-15T00:00:00.000Z'],
    ['2027-11-06', '2027-11-07T00:00:00.000Z'],
    ['2027-11-07', '2027-11-08T01:00:00.000Z'],
  ];
  for (const [date, expected] of cases) {
    assert.equal(deadlineInstant(timing(date)).toISOString(), expected);
  }
});

test('KDD cycle 2 preserves source dates and tracks, exports research deadlines at AoE', () => {
  const source = byId(raw, 'kdd-2027');
  const view = byId(data, source.id);
  for (const [key, official, kst] of [
    ['abstract','2027-01-18','2027-01-19'],
    ['submission','2027-01-25','2027-01-26'],
    ['cameraReady','2027-05-17','2027-05-18'],
  ]) {
    assert.equal(source.milestones[key], official);
    assert.equal(view.milestones[key], kst);
  }
  assert.equal(view.milestones.rebuttalStart, '2027-03-22');
  assert.equal(view.milestones.rebuttalEnd, '2027-04-04');
  assert.equal(view.milestones.notification, '2027-05-03');
  assert.deepEqual(view.extraTracks, source.extraTracks);
  for (const locale of ['ko', 'en']) {
    const events = projectConferenceEvents([view], [], locale);
    const ics = generateICS(events);
    assert.match(eventBlock(ics,'kdd-2027-abs'), /DTSTART:20270119T115900Z/);
    assert.match(eventBlock(ics,'kdd-2027-sub'), /DTSTART:20270126T115900Z/);
    assert.match(eventBlock(ics,'kdd-2027-cr'), /DTSTART:20270518T115900Z\r\nDURATION:PT1M/);
    assert.match(eventBlock(ics,'kdd-2027-cr'), /2027-05-18 20:59 KST/);
    assert.match(eventBlock(ics,'kdd-2027-reb'), /DTSTART;VALUE=DATE:20270322\r\nDTEND;VALUE=DATE:20270405/);
    assert.match(eventBlock(ics,'kdd-2027-noti'), /DTSTART;VALUE=DATE:20270503/);
    assert.match(eventBlock(ics,'kdd-2027-conf'), /DTSTART;VALUE=DATE:20270801\r\nDTEND;VALUE=DATE:20270806/);
    assert.match(eventBlock(ics,'kdd-2027-trk-kdd27-special'), /DTSTART;VALUE=DATE:20270125/);
  }
});

test('ICDE and KDD detail renders official source clock, KST and camera-ready in KO and EN', () => {
  for (const locale of ['ko', 'en']) {
    for (const id of ['icde-2027', 'kdd-2027']) {
      const conference = byId(data, id);
      const html = renderToStaticMarkup(React.createElement(DetailModal, {
        locale, conference, referenceDate: '2026-12-29', isStarred: false,
        onToggleStar() {}, onClose() {}, onJumpToMonth() {},
      }));
      if (id === 'icde-2027') {
        assert.match(html, /2027-03-11 10:00 KST/);
        assert.match(html, /2027-03-10 17:00 Pacific Time/);
        assert.match(html, locale === 'ko' ? /2027\.02\.10.*예정/ : /2027\.02\.10.*approx\./);
      } else {
        assert.match(html, /2027-01-19 20:59 KST/);
        assert.match(html, /2027-01-26 20:59 KST/);
        assert.match(html, /2027-05-18 20:59 KST/);
        assert.match(html, /2027-01-25 23:59 AoE/);
      }
      assert.match(html, /Camera-ready/);
    }
  }
});

test('camera-ready is a distinct included event in dashboard, annual/monthly views and ICS selector', () => {
  const conferences = [byId(data, 'icde-2027'), byId(data, 'kdd-2027')];
  const conferenceMap = new Map(conferences.map(c => [c.id,c]));
  const starredIds = new Set(conferenceMap.keys());
  const noop = () => {};
  for (const locale of ['ko','en']) {
    const events = projectConferenceEvents(conferences, [], locale);
    const dashboard = renderToStaticMarkup(React.createElement(Dashboard, {
      locale, conferences, referenceDate: '2027-03-01', starredIds, onToggleStar: noop,
      onSelectConference: noop, onOpenMonth: noop, onOpenDirectoryWithDomain: noop,
    }));
    assert.match(dashboard, locale === 'ko' ? /CR · 최종본 마감/ : /CR · Camera-ready/);
    const annual = renderToStaticMarkup(React.createElement(AnnualMonths, {
      locale, year: 2027, events, conferenceMap, onSelectMonth: noop, onSelectConference: noop,
    }));
    assert.match(annual, />CR<\/span>/);
    const month = renderToStaticMarkup(React.createElement(Month, {
      locale, year: 2027, monthIndex: 2, referenceDate: '2027-03-01', events, conferenceMap,
      sidebarOpen: true, searchQuery: '', starredOnly: false,
      onChangeSearch: noop, onSelectMonth: noop, onSelectConference: noop,
      onOpenCreateEvent: noop, onDeleteCustomEvent: noop, onJumpAnnualMonths: noop,
      onOpenIcsModal: noop, onToggleStarredOnly: noop,
    }));
    assert.match(month, /CR ICDE 2027/);
    const modal = renderToStaticMarkup(React.createElement(ExportModal, {
      isOpen: true, locale, allConferences: conferences, filteredConferences: conferences,
      starredIds, customEvents: [], onClose: noop,
    }));
    assert.match(modal, /Camera-ready/);
    assert.ok(modal.includes('text-[#1a73e8]">' + events.length + '</strong>'));
  }
});
