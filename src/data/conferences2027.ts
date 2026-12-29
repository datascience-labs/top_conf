import rawConferences from './conferences.json';
import rawUpdateMeta from './updateMeta.json';
import type { Conference, UpdateMeta } from '../types/conference';
import { withKstPlanningDates } from '../utils/deadlineUtils';

export const CONFERENCES_2027: Conference[] = (rawConferences as Conference[]).map(withKstPlanningDates);
export const UPDATE_META: UpdateMeta = rawUpdateMeta as UpdateMeta;
