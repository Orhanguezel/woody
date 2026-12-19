import type { WoodyOgTemplate } from '@shared/shared-types/woody-seo-catalog';

export const WOODY_OG_ARTWORK: Record<WoodyOgTemplate, string> = {
  brand: 'classroom-v2.png',
  education: 'classroom-v2.png',
  academy: 'academy-v2.png',
  catalog: 'materials-v2.png',
  digital: 'digital-v2.png',
  editorial: 'home-learning-v2.png',
  corporate: 'materials-v2.png',
  legal: 'materials-v2.png',
  local: 'classroom-v2.png',
};

export function woodyOgArtwork(pageKey: string, template: WoodyOgTemplate): string {
  if (pageKey === 'home-tutor' && template === 'education') return 'home-learning-v2.png';
  if (pageKey === 'about' && template === 'corporate') return 'classroom-v2.png';
  return WOODY_OG_ARTWORK[template];
}
