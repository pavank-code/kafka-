import { Lesson } from './types';
import { kafkaLesson } from './lessons/kafka';
import { rateLimiterLesson } from './lessons/rateLimiter';
import { distributedCacheLesson } from './lessons/distributedCache';
import { keyValueStoreLesson } from './lessons/keyValueStore';
import { distributedLockLesson } from './lessons/distributedLock';
import { uniqueIdGeneratorLesson } from './lessons/uniqueIdGenerator';

export const ALL_LESSONS: Lesson[] = [
  kafkaLesson,
  rateLimiterLesson,
  distributedCacheLesson,
  keyValueStoreLesson,
  distributedLockLesson,
  uniqueIdGeneratorLesson,
];

export const LESSON_MAP: Record<string, Lesson> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson])
);
