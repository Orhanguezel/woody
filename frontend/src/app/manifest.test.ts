import { expect, mock, test } from 'bun:test';
const icons: Record<string, string> = { site_favicon:'/assets/mark.svg',site_app_icon_512:'/assets/app.png' };
mock.module('@/i18n/server', () => ({ fetchSetting: async (name:string) => ({ value:icons[name] }) }));
const {default:manifest}=await import('./manifest');
test('manifest follows configured site icons and deduplicates them', async () => {
  const page = await manifest();
  expect(page.icons?.map(i => i.src)).toEqual(['/assets/app.png','/assets/mark.svg']);
  expect(page.icons?.[1].sizes).toBe('any');
  icons.site_favicon = JSON.stringify({url: icons.site_app_icon_512});
  expect((await manifest()).icons).toHaveLength(1);
});

