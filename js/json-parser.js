export class JsonParser {
  /**
   * Extract users from Instagram JSON export.
   *
   * Known JSON formats from Instagram:
   *
   * Format A (followers_1.json) — array of objects:
   *   [ { "string_list_data": [{ "href": "...", "value": "username", "timestamp": 1234567 }] } ]
   *
   * Format B (following.json) — object with key wrapping array:
   *   { "relationships_following": [ { "string_list_data": [...] } ] }
   *
   * Format C (older) — simple array of strings:
   *   ["username1", "username2"]
   */
  static extractUsers(jsonData, type) {
    try {
      let data;
      if (typeof jsonData === 'string') {
        data = JSON.parse(jsonData);
      } else {
        data = jsonData;
      }

      const users = [];
      const seen = new Set();

      const processItem = item => {
        if (!item || typeof item !== 'object') return;

        // Format A / B: string_list_data array
        if (Array.isArray(item.string_list_data)) {
          item.string_list_data.forEach(entry => {
            const username = entry.value || entry.href?.split('/').filter(Boolean).pop();
            if (username && !seen.has(username)) {
              seen.add(username);
              users.push({
                username,
                timestamp: entry.timestamp || null
              });
            }
          });
        }
      };

      if (Array.isArray(data)) {
        // Format A: direct array
        data.forEach(item => {
          if (typeof item === 'string') {
            // Format C: plain string array
            if (!seen.has(item)) { seen.add(item); users.push({ username: item, timestamp: null }); }
          } else {
            processItem(item);
          }
        });
      } else if (data && typeof data === 'object') {
        // Format B: object with one or more keys containing arrays
        Object.values(data).forEach(val => {
          if (Array.isArray(val)) {
            val.forEach(item => {
              if (typeof item === 'string') {
                if (!seen.has(item)) { seen.add(item); users.push({ username: item, timestamp: null }); }
              } else {
                processItem(item);
              }
            });
          }
        });
      }

      return users;

    } catch (e) {
      console.error(`[JsonParser] Failed to parse ${type}:`, e);
      throw new Error(`Format JSON "${type}" tidak dikenali. Pastikan file berasal langsung dari Instagram.`);
    }
  }
}
