export class HtmlParser {
  /**
   * Extract users from Instagram HTML export.
   * Supports two known href patterns:
   *   followers: href="https://www.instagram.com/username"
   *   following: href="https://www.instagram.com/_u/username"
   * Also extracts the timestamp from the sibling <div> element.
   */
  static extractUsers(htmlString, type) {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlString, 'text/html');

      const users = [];
      const seen = new Set();

      // All anchor tags that link to instagram.com
      const anchors = doc.querySelectorAll('a[href*="instagram.com"]');

      anchors.forEach(anchor => {
        const href = anchor.getAttribute('href') || '';

        let username = null;

        // Pattern A: https://www.instagram.com/_u/USERNAME  (following.html)
        const muMatch = href.match(/instagram\.com\/_u\/([^/?#\s]+)/);
        if (muMatch) {
          username = muMatch[1];
        }

        // Pattern B: https://www.instagram.com/USERNAME  (followers_*.html)
        if (!username) {
          const directMatch = href.match(/instagram\.com\/([^/?#\s_][^/?#\s]*)/);
          if (directMatch && !directMatch[1].startsWith('_u')) {
            username = directMatch[1];
          }
        }

        if (!username || seen.has(username)) return;
        seen.add(username);

        // Try to extract timestamp from sibling div text (e.g. "Jun 15, 2026 7:44 am")
        let timestamp = null;
        const parentDiv = anchor.closest('div');
        if (parentDiv) {
          // Sibling div with date text
          const sibs = parentDiv.parentElement?.querySelectorAll('div');
          sibs?.forEach(sib => {
            const text = sib.textContent.trim();
            if (!timestamp && /[A-Z][a-z]+ \d{1,2}, \d{4}/.test(text)) {
              const parsed = Date.parse(text);
              if (!isNaN(parsed)) timestamp = Math.floor(parsed / 1000);
            }
          });
        }

        users.push({ username, timestamp });
      });

      return users;
    } catch (e) {
      console.error(`HtmlParser error (${type}):`, e);
      throw new Error(`Gagal memproses HTML ${type}: ${e.message}`);
    }
  }
}
