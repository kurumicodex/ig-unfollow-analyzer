import { Toast } from './toast.js';
import { Storage } from './storage.js';
import { ZipParser } from './zip-parser.js';
import { JsonParser } from './json-parser.js';
import { HtmlParser } from './html-parser.js';

// Basename-only matching — same as ZipParser, path-independent
const FOLLOWER_RE = /^followers(_\d+)?\.(json|html)$/i;
const FOLLOWING_RE = /^following\.(json|html)$/i;

document.addEventListener('DOMContentLoaded', () => {
  const dropZone      = document.getElementById('dropZone');
  const fileInput     = document.getElementById('fileInput');
  const btnSelectFile = document.getElementById('btnSelectFile');
  const fileInfo      = document.getElementById('fileInfo');
  const fileName      = document.getElementById('fileName');
  const fileSize      = document.getElementById('fileSize');
  const loadingOverlay= document.getElementById('loadingOverlay');
  const loadingText   = document.getElementById('loadingText');
  const progressBar   = document.getElementById('progressBar');

  // ── Drag & Drop ────────────────────────────────────────────────────────
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(ev => {
    dropZone.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); });
    document.body.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); });
  });

  ['dragenter', 'dragover'].forEach(ev =>
    dropZone.addEventListener(ev, () => dropZone.classList.add('dragover'))
  );
  ['dragleave', 'drop'].forEach(ev =>
    dropZone.addEventListener(ev, () => dropZone.classList.remove('dragover'))
  );

  dropZone.addEventListener('drop', e => {
    const files = e.dataTransfer.files;
    if (files.length) handleFiles(Array.from(files));
  });

  // ── File picker ────────────────────────────────────────────────────────
  btnSelectFile.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', function () {
    if (this.files.length) handleFiles(Array.from(this.files));
  });

  // ── Main handler ───────────────────────────────────────────────────────
  async function handleFiles(files) {
    if (!files.length) return;

    const totalSize  = files.reduce((acc, f) => acc + f.size, 0);
    const displayName = files.length === 1 ? files[0].name : `${files.length} file dipilih`;

    // Show file info row
    fileInfo.style.display = 'flex';
    fileName.textContent = displayName;
    fileSize.textContent  = (totalSize / 1024 / 1024).toFixed(2) + ' MB';

    try {
      showLoading();

      let parsedData;

      // ── ZIP — delegate entirely to ZipParser (auto-detect all paths) ──
      if (files.length === 1 && files[0].name.toLowerCase().endsWith('.zip')) {
        parsedData = await ZipParser.parse(files[0], updateProgress);

      // ── Loose JSON / HTML files ────────────────────────────────────────
      } else {
        let followersList = [];
        let followingList = [];

        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const base = file.name; // keep original case for display
          const baseLow = base.toLowerCase();

          updateProgress(10 + (i / files.length) * 75, `Memproses ${base}...`);

          const text = await readFileAsText(file);

          if (FOLLOWER_RE.test(baseLow)) {
            const parsed = baseLow.endsWith('.json')
              ? JsonParser.extractUsers(text, 'followers')
              : HtmlParser.extractUsers(text, 'followers');
            followersList = followersList.concat(parsed);
            console.log(`[Upload] ${base} → ${parsed.length} followers`);

          } else if (FOLLOWING_RE.test(baseLow)) {
            const parsed = baseLow.endsWith('.json')
              ? JsonParser.extractUsers(text, 'following')
              : HtmlParser.extractUsers(text, 'following');
            followingList = followingList.concat(parsed);
            console.log(`[Upload] ${base} → ${parsed.length} following`);

          } else {
            console.warn(`[Upload] File diabaikan (tidak dikenali): ${base}`);
          }
        }

        // Deduplicate
        const dedupe = arr => {
          const map = new Map();
          arr.forEach(u => { if (u.username && !map.has(u.username)) map.set(u.username, u); });
          return Array.from(map.values());
        };

        const followers = dedupe(followersList);
        const following  = dedupe(followingList);

        // Validation
        if (!followers.length && !following.length) {
          throw new Error(
            `Tidak ada file yang dikenali.\n` +
            `File diterima: ${files.map(f => f.name).join(', ')}\n` +
            `Pastikan nama file adalah followers_1.json/html dan following.json/html.`
          );
        }
        if (!followers.length) {
          throw new Error('File followers tidak ditemukan. Sertakan file followers_1.json atau followers_1.html.');
        }
        if (!following.length) {
          throw new Error('File following tidak ditemukan. Sertakan file following.json atau following.html.');
        }

        parsedData = { followers, following };
      }

      // ── Analyze ────────────────────────────────────────────────────────
      updateProgress(90, 'Menganalisis data...');
      const result = analyzeData(parsedData.followers, parsedData.following);

      // ── Save ───────────────────────────────────────────────────────────
      updateProgress(97, 'Menyimpan ke database lokal...');
      const analysisId = 'analysis_' + Date.now();
      const fileDate   = files[0].lastModified ? new Date(files[0].lastModified) : new Date();

      await Storage.saveData(analysisId, {
        fileName: displayName,
        date: fileDate.toISOString(),
        ...result
      });
      Storage.setCurrentId(analysisId);

      updateProgress(100, 'Selesai!');
      Toast.success('Analisis selesai! Mengalihkan ke dashboard...');

      setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);

    } catch (e) {
      console.error('[Upload] Error:', e);
      hideLoading();
      Toast.error(e.message || 'Terjadi kesalahan saat memproses file.');
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────
  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload  = e => resolve(e.target.result);
      reader.onerror = () => reject(new Error('Gagal membaca file: ' + file.name));
      reader.readAsText(file);
    });
  }

  function showLoading() {
    loadingOverlay.classList.add('active');
    updateProgress(0, 'Memulai...');
  }
  function hideLoading() {
    loadingOverlay.classList.remove('active');
  }
  function updateProgress(pct, text) {
    progressBar.style.width = `${pct}%`;
    if (text && loadingText) loadingText.textContent = text;
  }

  // ── Analysis ───────────────────────────────────────────────────────────
  function analyzeData(followers, following) {
    const followerSet = new Set(followers.map(f => f.username));
    const followingSet = new Set(following.map(f => f.username));

    const notFollowingBack = following.filter(f => !followerSet.has(f.username));  // kita follow, mereka tidak
    const idontFollowBack  = followers.filter(f => !followingSet.has(f.username)); // mereka follow, kita tidak
    const mutuals          = followers.filter(f => followingSet.has(f.username));  // saling follow

    return {
      stats: {
        totalFollowers:       followers.length,
        totalFollowing:       following.length,
        totalNotFollowingBack: notFollowingBack.length,
        totalIdontFollowBack: idontFollowBack.length,
        totalMutuals:         mutuals.length,
      },
      followers,
      following,
      notFollowingBack,
      idontFollowBack,
      mutuals
    };
  }
});
