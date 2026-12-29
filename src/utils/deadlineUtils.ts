import type { Conference, DeadlineTiming } from '../types/conference';

// Official AoE is fixed UTC-12. Pacific Time follows the Los Angeles DST rules.
const pacificOffset = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  timeZoneName: 'longOffset',
});

export function deadlineInstant(timing: DeadlineTiming): Date {
  const wallTime = `${timing.officialDate}T${timing.time}:00`;
  if (timing.zone === 'AoE') return new Date(`${wallTime}-12:00`);

  // At the only supported Pacific deadline time (17:00), the UTC probe is
  // already after any morning DST transition on that same local date.
  const offset = pacificOffset.formatToParts(new Date(`${wallTime}Z`))
    .find((part) => part.type === 'timeZoneName')?.value;
  if (!offset || !/^GMT[+-]\d{2}:\d{2}$/.test(offset)) {
    throw new Error('Unable to resolve the published Pacific deadline offset');
  }
  return new Date(`${wallTime}${offset.slice(3)}`);
}

export function deadlineKstDate(timing: DeadlineTiming): string {
  return new Date(deadlineInstant(timing).getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function deadlineKstLabel(timing: DeadlineTiming): string {
  const kst = new Date(deadlineInstant(timing).getTime() + 9 * 60 * 60 * 1000).toISOString();
  return `${kst.slice(0, 10)} ${kst.slice(11, 16)} KST`;
}

export function deadlineOfficialLabel(timing: DeadlineTiming): string {
  return `${timing.officialDate} ${timing.time} ${timing.zone}`;
}

// JSON dates remain the dates from the CFP. The app's planning dates are KST
// only for deadlines with verified timing; date-only events remain unchanged.
export function withKstPlanningDates(conf: Conference): Conference {
  if (conf.dateStatus !== 'confirmed') return conf;
  const ms = conf.milestones;
  return {
    ...conf,
    milestones: {
      ...ms,
      ...(ms.abstractTiming && { abstract: deadlineKstDate(ms.abstractTiming) }),
      ...(ms.submissionTiming && { submission: deadlineKstDate(ms.submissionTiming) }),
      ...(ms.cameraReadyTiming && { cameraReady: deadlineKstDate(ms.cameraReadyTiming) }),
    },
    ...(conf.extraTracks && {
      extraTracks: conf.extraTracks.map((tr) => ({
        ...tr,
        ...(tr.deadlineTiming && { deadline: deadlineKstDate(tr.deadlineTiming) }),
        ...(tr.abstractTiming && { abstractDeadline: deadlineKstDate(tr.abstractTiming) }),
      })),
    }),
  };
}
