import rawConferences from './conferences.json';
import rawUpdateMeta from './updateMeta.json';
import type { Conference, UpdateMeta } from '../types/conference';

export const CONFERENCES_2027: Conference[] = rawConferences as Conference[];
export const UPDATE_META: UpdateMeta = rawUpdateMeta as UpdateMeta;
