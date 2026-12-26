import type { Conference, DeadlineTiming } from '../types/conference';

// An explicit UTC-12 offset avoids depending on the browser/host time zone.
export function deadlineInstant(timing: DeadlineTiming): Date {
  return new Date(`${timing.officialDate}T${timing.time}:00-12:00`);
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
