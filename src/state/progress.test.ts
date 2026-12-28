import { describe, expect, it } from 'vitest';
import { parseProgress, toggleLessonComplete } from './progress';

describe('learning progress', () => {
  it('falls back safely when stored progress is missing or malformed', () => {
    expect(parseProgress(null).completedLessonIds).toEqual([]);
    expect(parseProgress('{broken').completedLessonIds).toEqual([]);
    expect(parseProgress('{"completedLessonIds":"wrong"}').completedLessonIds).toEqual([]);
  });

  it('toggles a lesson without losing other completed lessons', () => {
    const initial = { completedLessonIds: ['pods'] };
    expect(toggleLessonComplete(initial, 'services').completedLessonIds).toEqual(['pods', 'services']);
    expect(toggleLessonComplete({ completedLessonIds: ['pods', 'services'] }, 'pods').completedLessonIds).toEqual(['services']);
  });
});
