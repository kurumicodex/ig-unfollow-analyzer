import { JsonParser } from './json-parser.js';
import { HtmlParser } from './html-parser.js';

/**
 * ZipParser — Auto-detect Instagram export structure
 *
 * Instagram ZIP exports bisa punya berbagai struktur folder tergantung
 * pilihan user saat download. Parser ini scan SEMUA file di ZIP dan
 * identifikasi berdasarkan nama file saja (bukan path).
 *
 * Known paths:
 *   connections/followers_and_following/followers_1.html   ← HTML export
 *   connections/followers_and_following/following.html
 *   followers_and_following/followers_1.json               ← JSON export
 *   followers_and_following/following.json
 *   your_instagram_activity/followers_and_following/...    ← full export
 *   followers_1.json                                       ← older/root
 *   followers.json
 */
export class ZipParser {

  // Regex yang mengenali filename follower (apapun subfoldernya)
  static FOLLOWER_RE = /^followers(_\d+)?\.(json|html)$/i;
  // Regex untuk following
  static FOLLOWING_RE = /^following\.(json|html)$/i;

  static async parse(file, onProgress) {
    if (!window.JSZip) throw new Error('JSZip library tidak tersedia.');

    try {
      onProgress(5, 'Membaca file ZIP...');
      const zip = await JSZip.loadAsync(file);

      const allPaths = Object.keys(zip.files).filter(f => !zip.files[f].dir);
      console.log('[ZipParser] Total files:', allPaths.length);
      console.log('[ZipParser] All paths:', allPaths);

      // ── Auto-detect berdasarkan basename ──────────────────────────────
      const followerFiles = [];
      const followingFiles = [];
      const unknownFiles   = [];

      for (const path of allPaths) {
        const base = path.split('/').pop(); // ambil nama file saja
        if (this.FOLLOWER_RE.test(base)) {
          followerFiles.push(path);
        } else if (this.FOLLOWING_RE.test(base)) {
          followingFiles.push(path);
        } else {
          unknownFiles.push(path);
        }
      }

      console.log('[ZipParser] Follower files found:', followerFiles);
      console.log('[ZipParser] Following files found:', followingFiles);
      console.log('[ZipParser] Unrecognized files:', unknownFiles);

      // ── Validasi ──────────────────────────────────────────────────────
      if (followerFiles.length === 0 && followingFiles.length === 0) {
        throw new Error(
          'Tidak ditemukan file followers atau following dalam ZIP ini.\n' +
          'File yang ada: ' + allPaths.map(p => p.split('/').pop()).join(', ') + '\n\n' +
          'Pastikan ZIP berasal dari Instagram dengan data "Followers and Following".'
        );
      }

      // Jika salah satu tidak ada, beri pesan spesifik
      if (followerFiles.length === 0) {
        throw new Error(
          'File followers tidak ditemukan. ' +
          'ZIP hanya berisi: ' + allPaths.map(p => p.split('/').pop()).join(', ')
        );
      }
      if (followingFiles.length === 0) {
        throw new Error(
          'File following tidak ditemukan. ' +
          'ZIP hanya berisi: ' + allPaths.map(p => p.split('/').pop()).join(', ')
        );
      }

      // ── Parse Followers ───────────────────────────────────────────────
      onProgress(25, `Membaca ${followerFiles.length} file followers...`);
      let followersData = [];
      for (const path of followerFiles) {
        const ext  = path.split('.').pop().toLowerCase();
        const text = await zip.files[path].async('string');
        const parsed = ext === 'json'
          ? JsonParser.extractUsers(text, 'followers')
          : HtmlParser.extractUsers(text, 'followers');
        console.log(`[ZipParser] ${path} → ${parsed.length} followers`);
        followersData = followersData.concat(parsed);
      }

      // ── Parse Following ───────────────────────────────────────────────
      onProgress(60, `Membaca ${followingFiles.length} file following...`);
      let followingData = [];
      for (const path of followingFiles) {
        const ext  = path.split('.').pop().toLowerCase();
        const text = await zip.files[path].async('string');
        const parsed = ext === 'json'
          ? JsonParser.extractUsers(text, 'following')
          : HtmlParser.extractUsers(text, 'following');
        console.log(`[ZipParser] ${path} → ${parsed.length} following`);
        followingData = followingData.concat(parsed);
      }

      // ── Deduplicate ───────────────────────────────────────────────────
      onProgress(85, 'Menghapus duplikat...');
      followersData = this._dedupe(followersData);
      followingData = this._dedupe(followingData);

      console.log(`[ZipParser] Final → ${followersData.length} followers | ${followingData.length} following`);

      if (!followersData.length) {
        throw new Error('Data followers kosong setelah parsing. File mungkin corrupt atau format tidak dikenali.');
      }
      if (!followingData.length) {
        throw new Error('Data following kosong setelah parsing. File mungkin corrupt atau format tidak dikenali.');
      }

      onProgress(95, 'Siap dianalisis...');
      return { followers: followersData, following: followingData };

    } catch (e) {
      console.error('[ZipParser] Fatal error:', e);
      throw e;
    }
  }

  static _dedupe(arr) {
    const map = new Map();
    for (const u of arr) {
      if (u.username && !map.has(u.username)) map.set(u.username, u);
    }
    return Array.from(map.values());
  }
}
