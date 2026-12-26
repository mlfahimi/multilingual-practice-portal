// Give visitors following a link from 7.7 a fresh document even if the
// browser still has the old 7.6 page cached. Keep canonical links clean.
const revision = '7.7.20261223-3';
export function releaseLinks(html, lang, page) {
  return html.replace(/href="(\/(de|en|fa)\/(?:impressum\.html|datenschutz\.html)?)(#[^"]*)?"/g,
    (_, path, locale, anchor = '') => {
      if (page === 'index' && lang === locale && anchor && path === '/' + lang + '/') {
        return 'href="' + anchor + '"';
      }
      return 'href="' + path + '?v=' + revision + anchor + '"';
    });
}
