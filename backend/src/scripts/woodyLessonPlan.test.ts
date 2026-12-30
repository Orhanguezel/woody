import { expect, test } from 'bun:test';
import { lessons, planLesson, songChange } from './woodyLessonPlan';

test('rejects stale inputs and never duplicates inserted content', () => {
  for (const { slug, html } of lessons) {
    expect(() => planLesson(slug, '<p>changed</p>')).toThrow('Article changed');
    expect(planLesson(slug, html)).toBe(html);
  }
  expect(lessons[0].html.match(/href="\/tr\/preschool"/g)).toHaveLength(1);
  expect(lessons[0].html).toContain('data-analytics-link-id="blog:songs_preschool"');
});

test('song publication and rollback reject modified content', () => {
  for (const rollback of [true, false]) {
    expect(() => songChange('modified' + lessons[0].html, rollback, false)).toThrow('Article changed');
  }
});
