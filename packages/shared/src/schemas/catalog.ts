import { z } from 'zod';

/** Nhãn phân loại bộ từ để học sinh lọc trên trang Khám phá. */
/** `TEXTBOOK` là sách giáo khoa ở trường, `CENTER` là giáo trình của trung tâm. */
export const SET_CATEGORIES = ['CENTER', 'TEXTBOOK', 'TOPIC', 'OCCASION'] as const;
export const setCategorySchema = z.enum(SET_CATEGORIES);
export type SetCategory = z.infer<typeof setCategorySchema>;

export const SET_LEVELS = ['EASY', 'MEDIUM', 'HARD'] as const;
export const setLevelSchema = z.enum(SET_LEVELS);
export type SetLevel = z.infer<typeof setLevelSchema>;

/** Database lưu chuỗi, thêm chủ đề mới chỉ cần sửa danh sách này và bản dịch. */
export const SET_TOPICS = [
  'school',
  'family',
  'food',
  'animals',
  'body',
  'clothes',
  'home',
  'weather',
  'nature',
  'jobs',
  'environment',
  'technology',
  'transport',
  'places',
  'sports',
  'hobbies',
  'health',
  'holidays',
  'culture',
  'basics',
] as const;
export const setTopicSchema = z.enum(SET_TOPICS);
export type SetTopic = z.infer<typeof setTopicSchema>;

export const MIN_GRADE = 1;
export const MAX_GRADE = 12;
export const GRADES = Array.from({ length: MAX_GRADE }, (_, index) => index + MIN_GRADE);
export const gradeSchema = z.number().int().min(MIN_GRADE).max(MAX_GRADE);

export const SERIES_MAX_LENGTH = 100;
export const SERIES_ORDER_MAX = 999;

/**
 * Bộ không gắn lớp (bộ chủ đề, ôn thi) vẫn hợp với một lớp qua mức độ:
 * lớp 1 đến 4 là dễ, lớp 5 đến 7 là vừa, từ lớp 8 là khó.
 */
export function levelForGrade(grade: number): SetLevel {
  if (grade <= 4) return 'EASY';
  if (grade <= 7) return 'MEDIUM';
  return 'HARD';
}
