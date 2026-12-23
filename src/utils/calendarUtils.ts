import type { CalendarEvent, Conference, CustomUserEvent } from '../types/conference';

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return formatISODate(d);
}

export function diffDays(fromIso: string, toIso: string): number {
  const a = parseISODate(fromIso);
  const b = parseISODate(toIso);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function formatShortKoDate(iso?: string): string {
  if (!iso) return '-';
  const [, m, d] = iso.split('-').map(Number);
  return `${m}/${d}`;
}

export function formatFullKoDate(iso?: string): string {
  if (!iso) return '-';
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}.${String(m).padStart(2, '0')}.${String(d).padStart(2, '0')}`;
}

export function formatRangeKo(start?: string, end?: string): string {
  if (!start) return '-';
  if (!end || start === end) return formatFullKoDate(start);
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  if (sy === ey && sm === em) {
    return `${sy}.${String(sm).padStart(2, '0')}.${String(sd).padStart(2, '0')}–${String(ed).padStart(2, '0')}`;
  }
  if (sy === ey) {
    return `${sy}.${String(sm).padStart(2, '0')}.${String(sd).padStart(2, '0')}–${String(em).padStart(2, '0')}.${String(ed).padStart(2, '0')}`;
  }
  return `${formatFullKoDate(start)}–${formatFullKoDate(end)}`;
}

export function projectConferenceEvents(
  conferences: Conference[],
  customEvents: CustomUserEvent[]
): CalendarEvent[] {
  const events: CalendarEvent[] = [];

  for (const conf of conferences) {
    const isEst = conf.dateStatus === 'estimated';
    const ms = conf.milestones;

    if (ms.abstract) {
      events.push({
        id: `${conf.id}-abs`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: `${conf.acronym} 초록 마감`,
        shortLabel: `[초록] ${conf.acronym}`,
        type: 'abstract',
        startDate: ms.abstract,
        endDate: ms.abstract,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (ms.submission) {
      events.push({
        id: `${conf.id}-sub`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: `${conf.acronym} 논문 투고 마감`,
        shortLabel: `[마감] ${conf.acronym}`,
        type: 'submission',
        startDate: ms.submission,
        endDate: ms.submission,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (ms.rebuttalStart) {
      events.push({
        id: `${conf.id}-reb`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: `${conf.acronym} 리버털 기간`,
        shortLabel: `[리버털] ${conf.acronym}`,
        type: 'rebuttal',
        startDate: ms.rebuttalStart,
        endDate: ms.rebuttalEnd || ms.rebuttalStart,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (ms.notification) {
      events.push({
        id: `${conf.id}-noti`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: `${conf.acronym} 합격 통보`,
        shortLabel: `[발표] ${conf.acronym}`,
        type: 'notification',
        startDate: ms.notification,
        endDate: ms.notification,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (ms.conferenceStart) {
      events.push({
        id: `${conf.id}-conf`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: `${conf.acronym} 학회 행사 (${conf.location})`,
        shortLabel: `${conf.acronym} · ${conf.location.split(',')[0]}`,
        type: 'conference',
        startDate: ms.conferenceStart,
        endDate: ms.conferenceEnd || ms.conferenceStart,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }
  }

  for (const ce of customEvents) {
    events.push({
      id: ce.id,
      acronym: ce.title,
      title: ce.title,
      shortLabel: ce.title,
      type: ce.type || 'custom',
      startDate: ce.startDate,
      endDate: ce.endDate || ce.startDate,
      domain: 'Custom',
      note: ce.note,
    });
  }

  return events;
}

export interface MonthWeekGrid {
  weeks: {
    dates: {
      iso: string;
      day: number;
      month: number;
      year: number;
      inCurrentMonth: boolean;
    }[];
  }[];
}

export function buildMonthGrid(year: number, monthIndex: number): MonthWeekGrid {
  // monthIndex: 0-11
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startDow = firstDayOfMonth.getDay(); // 0 = SUN
  const startDate = new Date(year, monthIndex, 1 - startDow);

  const lastDayOfMonth = new Date(year, monthIndex + 1, 0);
  const totalDaysNeeded = startDow + lastDayOfMonth.getDate();
  const numWeeks = totalDaysNeeded <= 35 ? 5 : 6;

  const weeks: MonthWeekGrid['weeks'] = [];
  const cursor = new Date(startDate);

  for (let w = 0; w < numWeeks; w++) {
    const dates = [];
    for (let d = 0; d < 7; d++) {
      dates.push({
        iso: formatISODate(cursor),
        day: cursor.getDate(),
        month: cursor.getMonth(),
        year: cursor.getFullYear(),
        inCurrentMonth: cursor.getMonth() === monthIndex && cursor.getFullYear() === year,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push({ dates });
  }

  return { weeks };
}

export interface PositionedWeekEvent {
  event: CalendarEvent;
  startCol: number; // 0..6
  span: number; // 1..7
  lane: number; // 0, 1, 2...
  isStart: boolean;
  isEnd: boolean;
  isMultiDay: boolean;
}

/**
 * Google Calendar-style week layout algorithm:
 * Places multi-day spanning bars (and single-day deadline pills) into non-overlapping horizontal lanes
 * across the 7 columns of a week row, sorting longer spans & conferences/submissions cleanly first.
 */
export function layoutWeekEvents(
  weekStartIso: string,
  weekEndIso: string,
  events: CalendarEvent[]
): PositionedWeekEvent[] {
  const overlapping = events.filter(
    (ev) => ev.startDate <= weekEndIso && ev.endDate >= weekStartIso
  );

  const typePriority: Record<string, number> = {
    conference: 0,
    rebuttal: 1,
    custom: 2,
    submission: 3,
    abstract: 4,
    notification: 5,
  };

  overlapping.sort((a, b) => {
    const aSpan = diffDays(a.startDate, a.endDate);
    const bSpan = diffDays(b.startDate, b.endDate);
    const aMulti = aSpan > 0 ? 1 : 0;
    const bMulti = bSpan > 0 ? 1 : 0;
    if (aMulti !== bMulti) return bMulti - aMulti; // Multi-day bars on top like Google Calendar
    if (a.startDate !== b.startDate) return a.startDate.localeCompare(b.startDate);
    if (bSpan !== aSpan) return bSpan - aSpan;
    return (typePriority[a.type] ?? 9) - (typePriority[b.type] ?? 9);
  });

  const lanes: boolean[][] = [];
  const placed: PositionedWeekEvent[] = [];

  for (const ev of overlapping) {
    const clampedStart = ev.startDate < weekStartIso ? weekStartIso : ev.startDate;
    const clampedEnd = ev.endDate > weekEndIso ? weekEndIso : ev.endDate;
    const startCol = diffDays(weekStartIso, clampedStart);
    const endCol = diffDays(weekStartIso, clampedEnd);
    const span = Math.max(1, endCol - startCol + 1);

    let laneIdx = 0;
    while (true) {
      if (!lanes[laneIdx]) {
        lanes[laneIdx] = Array(7).fill(false);
      }
      let fits = true;
      for (let c = startCol; c <= endCol; c++) {
        if (lanes[laneIdx][c]) {
          fits = false;
          break;
        }
      }
      if (fits) {
        for (let c = startCol; c <= endCol; c++) {
          lanes[laneIdx][c] = true;
        }
        break;
      }
      laneIdx++;
    }

    placed.push({
      event: ev,
      startCol,
      span,
      lane: laneIdx,
      isStart: ev.startDate >= weekStartIso,
      isEnd: ev.endDate <= weekEndIso,
      isMultiDay: ev.startDate !== ev.endDate,
    });
  }

  return placed;
}

export function generateICS(events: CalendarEvent[], calendarName = '2027 BK21 Academic Conference Calendar'): string {
  const formatIcsDate = (iso: string) => iso.replace(/-/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BK21-2027-Conf-Calendar//KO',
    `X-WR-CALNAME:${calendarName}`,
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    const dtStart = formatIcsDate(ev.startDate);
    const dtEnd = formatIcsDate(addDays(ev.endDate, 1)); // ICS all-day DTEND is exclusive
    const descParts = [
      `Domain: ${ev.domain}`,
      ev.bk21If ? `BK21 IF: ${ev.bk21If}` : '',
      ev.kiiseTier ? `KIISE: ${ev.kiiseTier}` : '',
      ev.isEstimated ? 'Status: Estimated based on 2026 schedule' : 'Status: Confirmed 2027 schedule',
      ev.note ? `Note: ${ev.note}` : '',
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@bk21-2027-calendar`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${ev.title.replace(/,/g, '\\,')}`,
      `DESCRIPTION:${descParts.join(' | ').replace(/,/g, '\\,')}`,
      ev.location ? `LOCATION:${ev.location.replace(/,/g, '\\,')}` : '',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n');
}

export function downloadICS(events: CalendarEvent[], filename: string, calendarName?: string) {
  const ics = generateICS(events, calendarName);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
