import type {
  CalendarEvent,
  Conference,
  CustomUserEvent,
  EventType,
  Locale,
} from '../types/conference';
import { TRACK_TYPE_META } from '../types/conference';
import { deadlineInstant, deadlineKstLabel, deadlineOfficialLabel } from './deadlineUtils';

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
  customEvents: CustomUserEvent[],
  locale: Locale = 'ko'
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
        title:
          locale === 'ko'
            ? `${conf.acronym} 초록 마감`
            : `${conf.acronym} Abstract Deadline`,
        shortLabel: `[ABS] ${conf.acronym}`,
        type: 'abstract',
        deadlineTiming: ms.abstractTiming,
        startDate: ms.abstract,
        endDate: ms.abstract,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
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
        title:
          locale === 'ko'
            ? `${conf.acronym} 논문 투고 마감`
            : `${conf.acronym} Submission Deadline`,
        shortLabel: `[SUB] ${conf.acronym}`,
        type: 'submission',
        deadlineTiming: ms.submissionTiming,
        startDate: ms.submission,
        endDate: ms.submission,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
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
        title:
          locale === 'ko'
            ? `${conf.acronym} 리버털 기간`
            : `${conf.acronym} Rebuttal Period`,
        shortLabel: `[REB] ${conf.acronym}`,
        type: 'rebuttal',
        startDate: ms.rebuttalStart,
        endDate: ms.rebuttalEnd || ms.rebuttalStart,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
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
        title:
          locale === 'ko'
            ? `${conf.acronym} 합격 통보${ms.notificationApproximate ? ' (예정)' : ''}`
            : `${conf.acronym} Author Notification${ms.notificationApproximate ? ' (approx.)' : ''}`,
        shortLabel: `[NOTI] ${conf.acronym}`,
        type: 'notification',
        startDate: ms.notification,
        endDate: ms.notification,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (ms.cameraReady) {
      events.push({
        id: `${conf.id}-cr`,
        conferenceId: conf.id,
        acronym: conf.acronym,
        title: locale === 'ko'
          ? `${conf.acronym} 최종본 제출 마감`
          : `${conf.acronym} Camera-ready Deadline`,
        shortLabel: `[CR] ${conf.acronym}`,
        type: 'camera-ready',
        deadlineTiming: ms.cameraReadyTiming,
        startDate: ms.cameraReady,
        endDate: ms.cameraReady,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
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
        title:
          locale === 'ko'
            ? `${conf.acronym} 학회 행사 (${conf.location})`
            : `${conf.acronym} Conference (${conf.location})`,
        shortLabel: `${conf.acronym} · ${conf.location.split(',')[0]}`,
        type: 'conference',
        startDate: ms.conferenceStart,
        endDate: ms.conferenceEnd || ms.conferenceStart,
        domain: conf.domain,
        bk21If: conf.bk21If,
        kiiseTier: conf.kiiseTier,
        coreRank: conf.coreRank,
        ccfRank: conf.ccfRank,
        isEstimated: isEst,
        location: conf.location,
        note: conf.cycleNote,
      });
    }

    if (conf.extraTracks && conf.extraTracks.length > 0) {
      for (const tr of conf.extraTracks) {
        const trackMeta = TRACK_TYPE_META[tr.type];
        const trackTag = locale === 'ko' ? trackMeta.labelKo : trackMeta.labelEn;
        const trackName = locale === 'ko' ? tr.nameKo : tr.nameEn;
        if (tr.abstractDeadline && tr.abstractTiming) {
          events.push({
            id: `${conf.id}-trk-${tr.id}-abs`,
            conferenceId: conf.id,
            acronym: `${conf.acronym} (${trackTag})`,
            title: `${conf.acronym} · ${trackName} ${locale === 'ko' ? '초록 마감' : 'Abstract Deadline'}`,
            shortLabel: `[ABS/${trackTag}] ${conf.acronym}`,
            type: 'track',
            trackType: tr.type,
            startDate: tr.abstractDeadline,
            endDate: tr.abstractDeadline,
            deadlineTiming: tr.abstractTiming,
            domain: conf.domain,
            bk21If: conf.bk21If,
            kiiseTier: conf.kiiseTier,
            coreRank: conf.coreRank,
            ccfRank: conf.ccfRank,
            isEstimated: isEst,
            location: conf.location,
            note: trackName,
          });
        }
        events.push({
          id: `${conf.id}-trk-${tr.id}`,
          conferenceId: conf.id,
          acronym: `${conf.acronym} (${trackTag})`,
          title: `${conf.acronym} · ${trackName}`,
          shortLabel: `[${trackTag}] ${conf.acronym}`,
          type: 'track',
          trackType: tr.type,
          deadlineTiming: tr.deadlineTiming,
          startDate: tr.deadline,
          endDate: tr.deadline,
          domain: conf.domain,
          bk21If: conf.bk21If,
          kiiseTier: conf.kiiseTier,
          coreRank: conf.coreRank,
          ccfRank: conf.ccfRank,
          isEstimated: isEst,
          location: conf.location,
          note: trackName,
        });
      }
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
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startDow = firstDayOfMonth.getDay();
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
  startCol: number;
  span: number;
  lane: number;
  isStart: boolean;
  isEnd: boolean;
  isMultiDay: boolean;
}

export function layoutWeekEvents(
  weekStartIso: string,
  weekEndIso: string,
  events: CalendarEvent[]
): PositionedWeekEvent[] {
  const overlapping = events.filter(
    (ev) => ev.startDate <= weekEndIso && ev.endDate >= weekStartIso
  );

  const typePriority: Record<EventType, number> = {
    conference: 0,
    rebuttal: 1,
    custom: 2,
    submission: 3,
    'camera-ready': 4,
    track: 5,
    abstract: 6,
    notification: 7,
  };

  overlapping.sort((a, b) => {
    const aSpan = diffDays(a.startDate, a.endDate);
    const bSpan = diffDays(b.startDate, b.endDate);
    const aMulti = aSpan > 0 ? 1 : 0;
    const bMulti = bSpan > 0 ? 1 : 0;
    if (aMulti !== bMulti) return bMulti - aMulti;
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

export function generateICS(
  events: CalendarEvent[],
  calendarName = 'AI Conference Watch 2027'
): string {
  const formatIcsDate = (iso: string) => iso.replace(/-/g, '');
  const formatIcsInstant = (date: Date) =>
    date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const escapeText = (value: string) => value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
  const stamp = formatIcsInstant(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI-Conference-Watch//DongA-DSL//EN',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
    'CALSCALE:GREGORIAN',
  ];

  for (const ev of events) {
    const dtStart = formatIcsDate(ev.startDate);
    const dtEnd = formatIcsDate(addDays(ev.endDate, 1));
    const instant = ev.deadlineTiming && !ev.isEstimated
      ? deadlineInstant(ev.deadlineTiming)
      : undefined;
    const descParts = [
      `Domain: ${ev.domain}`,
      ev.bk21If ? `BK21 IF: ${ev.bk21If}` : '',
      ev.coreRank && ev.coreRank !== 'N/A' ? `CORE: ${ev.coreRank}` : '',
      ev.ccfRank && ev.ccfRank !== 'N/A' ? `CCF: ${ev.ccfRank}` : '',
      ev.kiiseTier ? `KIISE: ${ev.kiiseTier}` : '',
      ev.isEstimated ? 'Status: Estimated (based on 2026)' : 'Status: Confirmed 2027',
      instant && ev.deadlineTiming
        ? `Official deadline: ${deadlineOfficialLabel(ev.deadlineTiming)}; KST: ${deadlineKstLabel(ev.deadlineTiming)}; Source: ${ev.deadlineTiming.sourceUrl}`
        : '',
      ev.note ? `Note: ${ev.note}` : '',
    ].filter(Boolean);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@ai-conference-watch.datasciencelabs.org`,
      `DTSTAMP:${stamp}`,
      ...(instant
        ? [`DTSTART:${formatIcsInstant(instant)}`, 'DURATION:PT1M']
        : [`DTSTART;VALUE=DATE:${dtStart}`, `DTEND;VALUE=DATE:${dtEnd}`]),
      `SUMMARY:${escapeText(ev.title)}`,
      `DESCRIPTION:${escapeText(descParts.join(' | '))}`,
      ev.location ? `LOCATION:${escapeText(ev.location)}` : '',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.filter(Boolean).join('\r\n') + '\r\n';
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
