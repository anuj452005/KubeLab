export interface LearningProgress {
  completedLessonIds: string[];
}

export const emptyProgress: LearningProgress = { completedLessonIds: [] };

export function parseProgress(raw: string | null): LearningProgress {
  if (!raw) return emptyProgress;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !('completedLessonIds' in parsed)) return emptyProgress;
    const ids = (parsed as { completedLessonIds: unknown }).completedLessonIds;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) return emptyProgress;
    return { completedLessonIds: [...new Set(ids)] };
  } catch {
    return emptyProgress;
  }
}

export function toggleLessonComplete(progress: LearningProgress, lessonId: string): LearningProgress {
  const complete = progress.completedLessonIds.includes(lessonId);
  return {
    completedLessonIds: complete
      ? progress.completedLessonIds.filter((id) => id !== lessonId)
      : [...progress.completedLessonIds, lessonId],
  };
}
