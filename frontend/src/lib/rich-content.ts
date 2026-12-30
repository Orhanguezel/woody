export function wrapRichContentTables(html: string): string {
  if (!html || !/<table\b/i.test(html)) return html;

  return html
    .replace(/<table\b/gi, '<div class="blog-table-scroll"><table')
    .replace(/<\/table>/gi, '</table></div>');
}

const examples = [
  { id: 'haftalik-ders-plani', title: 'Örnek haftalık ders planı' },
  { id: 'sinif-ici-akis', title: 'Sınıf içi örnek akış' },
];

export function lessonLinks(content: string) {
  let html = content;
  const links = examples.filter(({ id, title }) => {
    const heading = `<h2>${title}</h2>`;
    if (!html.includes(heading) || html.indexOf(heading) !== html.lastIndexOf(heading)) return false;
    if (new RegExp(`\\bid\\s*=\\s*["']?${id}(?:["'\\s>]|$)`, 'i').test(html)) return false;
    html = html.replace(heading, `<h2 id="${id}" tabindex="-1" class="scroll-mt-32">${title}</h2>`);
    return true;
  });
  return { html, links };
}
