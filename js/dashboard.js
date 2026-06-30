import { Storage } from './storage.js';
import { Utils } from './utils.js';
import { Toast } from './toast.js';

document.addEventListener('DOMContentLoaded', async () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  // State
  let currentData = null;
  let historyData = [];
  let currentView = 'overview';
  
  // Sort State
  let sortState = {
    unfollowers: { column: 'date', order: 'desc' },
    nfb: { column: 'date', order: 'desc' },
    idfb: { column: 'date', order: 'desc' },
    mutuals: { column: 'date', order: 'desc' }
  };
  
  // Limit State
  let limitState = {
    unfollowers: '10',
    nfb: '10',
    idfb: '10',
    mutuals: '10'
  };

  // Elements
  const emptyState = document.getElementById('emptyState');
  const viewOverview = document.getElementById('view-overview');
  
  // Navigation
  const navItems = document.querySelectorAll('.nav-item');
  const viewSections = document.querySelectorAll('.view');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const view = item.getAttribute('data-view');
      switchView(view);
    });
  });

  function switchView(view) {
    if (!currentData && view !== 'timeline') return; // block if no data

    currentView = view;
    
    navItems.forEach(n => n.classList.remove('active'));
    document.querySelector(`[data-view="${view}"]`).classList.add('active');

    viewSections.forEach(s => s.classList.remove('active'));
    document.getElementById(`view-${view}`).classList.add('active');
    
    // Setup specific view
    if (view === 'timeline') {
      // Small delay to ensure browser paints the display:block before Chart.js reads dimensions
      setTimeout(() => renderTimeline(), 50);
    }
  }

  // Load Data
  async function init() {
    try {
      historyData = await Storage.getAllHistory();
      
      if (historyData.length === 0) {
        showEmptyState();
        return;
      }

      let activeId = Storage.getCurrentId();
      let dataRecord = historyData.find(h => h.id === activeId);
      
      if (!dataRecord) {
        // Fallback to latest
        dataRecord = historyData[0];
        Storage.setCurrentId(dataRecord.id);
      }

      currentData = dataRecord;
      document.getElementById('lastAnalysisDate').textContent = `Dianalisis: ${Utils.formatDate(currentData.timestamp)}`;
      
      renderDashboard();

    } catch (e) {
      console.error(e);
      Toast.error('Gagal memuat data dari database lokal.');
    }
  }

  function showEmptyState() {
    emptyState.classList.remove('hidden');
    viewOverview.classList.remove('active');
    // Hide sidebar items except timeline maybe, but just keep it simple
    document.querySelectorAll('.nav-item').forEach(el => el.style.pointerEvents = 'none');
  }

  function renderDashboard() {
    const stats = currentData.data.stats;
    
    // Overview Stats
    animateValue('statFollowers', stats.totalFollowers);
    animateValue('statFollowing', stats.totalFollowing);
    animateValue('statNotFollowingBack', stats.totalNotFollowingBack);
    animateValue('statMutuals', stats.totalMutuals);

    // Render Tables
    renderTable('tbodyNfb', currentData.data.notFollowingBack, 'nfbCount', 'nfb');
    renderTable('tbodyIdfb', currentData.data.idontFollowBack, 'idfbCount', 'idfb');
    renderTable('tbodyMutuals', currentData.data.mutuals, 'mutualCount', 'mutuals');

    // Render Unfollowers (compare with previous history)
    renderUnfollowers();
    
    // Render Overview Chart
    renderOverviewChart(stats);
    
    // Setup Search, Sort, Limit
    setupSearch();
    setupSort();
    setupLimit();
  }

  function animateValue(id, end, duration = 1000) {
    const obj = document.getElementById(id);
    if (!obj) return;
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      // easeOutQuart
      const ease = 1 - Math.pow(1 - progress, 4);
      obj.innerHTML = Math.floor(ease * end).toLocaleString('id-ID');
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  }

  function createRow(user) {
    const avatar = Utils.getAvatar(user.username);
    const dateStr = user.timestamp ? Utils.formatDate(user.timestamp) : '-';
    
    return `
      <tr>
        <td style="width: 50px;">
          <div class="avatar">
            <img src="${avatar}" alt="${user.username}" loading="lazy" onerror="this.src='https://api.dicebear.com/7.x/initials/svg?seed=${user.username}'">
          </div>
        </td>
        <td class="font-semibold tracking-tight text-foreground">${user.username}</td>
        <td class="text-muted-foreground whitespace-nowrap">${dateStr}</td>
        <td class="text-right" style="width: 80px;">
          <a href="https://instagram.com/${user.username}" target="_blank" class="btn btn-outline btn-icon rounded-full hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all" title="Buka Profil">
            <i data-lucide="external-link" class="w-4 h-4"></i>
          </a>
        </td>
      </tr>
    `;
  }

  function renderTable(tbodyId, dataArray, countId, targetKey) {
    const tbody = document.getElementById(tbodyId);
    const countEl = document.getElementById(countId);
    if (!tbody) return;

    if (countEl) countEl.textContent = dataArray.length.toLocaleString('id-ID');

    if (dataArray.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="py-16">
            <div class="empty-state">
              <div class="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4 border border-border">
                <i data-lucide="check-circle-2" class="w-8 h-8 text-muted-foreground"></i>
              </div>
              <h3 class="text-lg font-semibold tracking-tight mb-1">Semua Bersih!</h3>
              <p class="text-sm text-muted-foreground">Tidak ada profil yang masuk dalam daftar ini.</p>
            </div>
          </td>
        </tr>
      `;
      if (window.lucide) lucide.createIcons({ root: tbody });
      return;
    }

    // Apply Sorting
    const state = sortState[targetKey];
    let sortedData = [...dataArray];
    if (state) {
      sortedData.sort((a, b) => {
        if (state.column === 'username') {
          return state.order === 'asc' ? a.username.localeCompare(b.username) : b.username.localeCompare(a.username);
        } else if (state.column === 'date') {
          const timeA = a.timestamp || 0;
          const timeB = b.timestamp || 0;
          return state.order === 'asc' ? timeA - timeB : timeB - timeA;
        }
        return 0;
      });
    }

    // Apply Limit
    const limit = limitState[targetKey];
    let displayData = sortedData;
    if (limit !== 'all') {
      displayData = sortedData.slice(0, parseInt(limit, 10));
    }
    
    let html = '';
    for (const user of displayData) {
      html += createRow(user);
    }
    tbody.innerHTML = html;
    
    if (limit !== 'all' && dataArray.length > parseInt(limit, 10)) {
      tbody.innerHTML += `
        <tr>
          <td colspan="4" class="text-center text-muted-foreground py-4 text-sm bg-muted/20">
            Menampilkan ${limit} dari ${dataArray.length.toLocaleString('id-ID')} akun. Ubah batas tampilan untuk melihat sisanya.
          </td>
        </tr>
      `;
    }

    if (window.lucide) {
      lucide.createIcons({ root: tbody });
    }
  }

  function renderUnfollowers() {
    const tbody = document.getElementById('tableUnfollowers').querySelector('tbody');
    const countEl = document.getElementById('unfollowersCount');
    const exportBtn = document.getElementById('btnExportUnfollowers');

    // Need at least 2 history records to compare
    if (historyData.length < 2) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="py-16">
            <div class="empty-state">
              <div class="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4 border border-border">
                <i data-lucide="line-chart" class="w-8 h-8 text-muted-foreground"></i>
              </div>
              <h3 class="text-lg font-semibold tracking-tight mb-1">Butuh Riwayat</h3>
              <p class="text-sm text-muted-foreground max-w-[250px]">Belum ada riwayat sebelumnya. Unggah data baru lagi esok hari untuk melacak siapa yang unfollow.</p>
            </div>
          </td>
        </tr>
      `;
      if (window.lucide) lucide.createIcons({ root: tbody });
      exportBtn.style.display = 'none';
      return;
    }

    exportBtn.style.display = 'block';

    // Find previous data (next in array since it's sorted desc)
    const currentIndex = historyData.findIndex(h => h.id === currentData.id);
    let previousData = null;
    
    if (currentIndex < historyData.length - 1) {
      previousData = historyData[currentIndex + 1];
    } else {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center py-10 text-muted-foreground">Ini adalah data pertama Anda, tidak ada perbandingan.</td></tr>`;
      return;
    }

    // Unfollowers = present in previous followers, but not in current followers
    const currentFollowersSet = new Set(currentData.data.followers.map(f => f.username));
    const unfollowers = previousData.data.followers.filter(f => !currentFollowersSet.has(f.username));

    countEl.textContent = unfollowers.length.toLocaleString('id-ID');

    if (unfollowers.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="py-16">
            <div class="empty-state">
              <div class="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-4 border border-border">
                <i data-lucide="shield-check" class="w-8 h-8 text-primary"></i>
              </div>
              <h3 class="text-lg font-semibold tracking-tight mb-1">Aman Terkendali!</h3>
              <p class="text-sm text-muted-foreground max-w-[250px]">Tidak ada yang unfollow sejak ${Utils.formatDate(previousData.timestamp)}.</p>
            </div>
          </td>
        </tr>
      `;
      if (window.lucide) lucide.createIcons({ root: tbody });
      return;
    }

    // Apply Sorting
    const state = sortState['unfollowers'];
    let sortedData = [...unfollowers];
    if (state) {
      sortedData.sort((a, b) => {
        if (state.column === 'username') {
          return state.order === 'asc' ? a.username.localeCompare(b.username) : b.username.localeCompare(a.username);
        } else if (state.column === 'date') {
          const timeA = a.timestamp || 0;
          const timeB = b.timestamp || 0;
          return state.order === 'asc' ? timeA - timeB : timeB - timeA;
        }
        return 0;
      });
    }
    
    // Apply Limit
    const limit = limitState['unfollowers'];
    let displayData = sortedData;
    if (limit !== 'all') {
      displayData = sortedData.slice(0, parseInt(limit, 10));
    }

    let html = '';
    for (const user of displayData) {
      html += createRow(user);
    }
    tbody.innerHTML = html;
    
    if (limit !== 'all' && unfollowers.length > parseInt(limit, 10)) {
      tbody.innerHTML += `
        <tr>
          <td colspan="4" class="text-center text-muted-foreground py-4 text-sm bg-muted/20">
            Menampilkan ${limit} dari ${unfollowers.length.toLocaleString('id-ID')} akun. Ubah batas tampilan untuk melihat sisanya.
          </td>
        </tr>
      `;
    }

    if (window.lucide) {
      lucide.createIcons({ root: tbody });
    }

    // Setup export
    exportBtn.onclick = () => {
      const rows = [['Username', 'Profile URL']];
      unfollowers.forEach(u => rows.push([u.username, `https://instagram.com/${u.username}`]));
      Utils.exportCSV('unfollowers.csv', rows);
    };
  }

  let overviewChartInstance = null;
  function renderOverviewChart(stats) {
    const ctx = document.getElementById('overviewPieChart');
    if (!ctx) return;
    
    document.getElementById('legendMutuals').textContent = stats.totalMutuals.toLocaleString('id-ID');
    document.getElementById('legendNfb').textContent = stats.totalNotFollowingBack.toLocaleString('id-ID');
    
    const idfb = currentData.data.idontFollowBack ? currentData.data.idontFollowBack.length : 0;
    document.getElementById('legendIdfb').textContent = idfb.toLocaleString('id-ID');
    
    // Calculate Percentages
    const total = stats.totalMutuals + stats.totalNotFollowingBack + idfb;
    const mutualsPct = total > 0 ? ((stats.totalMutuals / total) * 100).toFixed(1) : 0;
    const nfbPct = total > 0 ? ((stats.totalNotFollowingBack / total) * 100).toFixed(1) : 0;
    const idfbPct = total > 0 ? ((idfb / total) * 100).toFixed(1) : 0;
    
    document.getElementById('legendMutualsPercent').textContent = `(${mutualsPct}%)`;
    document.getElementById('legendNfbPercent').textContent = `(${nfbPct}%)`;
    const legendIdfbPercentEl = document.getElementById('legendIdfbPercent');
    if (legendIdfbPercentEl) legendIdfbPercentEl.textContent = `(${idfbPct}%)`;
    
    // Animate Progress Bars
    if (window.gsap) {
      gsap.to('#progressMutuals', { width: `${mutualsPct}%`, duration: 1.5, ease: 'power2.out', delay: 0.5 });
      gsap.to('#progressNfb', { width: `${nfbPct}%`, duration: 1.5, ease: 'power2.out', delay: 0.6 });
      if (document.getElementById('progressIdfb')) {
        gsap.to('#progressIdfb', { width: `${idfbPct}%`, duration: 1.5, ease: 'power2.out', delay: 0.7 });
      }
    } else {
      document.getElementById('progressMutuals').style.width = `${mutualsPct}%`;
      document.getElementById('progressNfb').style.width = `${nfbPct}%`;
      if (document.getElementById('progressIdfb')) document.getElementById('progressIdfb').style.width = `${idfbPct}%`;
    }
    
    if (overviewChartInstance) {
      overviewChartInstance.destroy();
    }
    
    const style = getComputedStyle(document.body);
    const primaryColor = `hsl(${style.getPropertyValue('--primary')})`;
    const destructiveColor = `hsl(${style.getPropertyValue('--destructive')})`;
    const mutedColor = `hsl(${style.getPropertyValue('--muted-foreground')})`;
    
    overviewChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Mutualan', 'Gak Follback', 'Belum Difollback'],
        datasets: [{
          data: [stats.totalMutuals, stats.totalNotFollowingBack, idfb],
          backgroundColor: [primaryColor, destructiveColor, mutedColor],
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '75%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                let label = context.label || '';
                if (label) label += ': ';
                label += context.raw.toLocaleString('id-ID');
                return label;
              }
            }
          }
        }
      }
    });
  }

  let chartInstance = null;
  function renderTimeline() {
    const tbody = document.getElementById('tbodyHistory');
    
    // Render Table History
    let html = '';
    historyData.forEach((h, index) => {
      const isCurrent = h.id === currentData.id;
      html += `
        <tr class="${isCurrent ? 'bg-muted/30' : ''}">
          <td class="whitespace-nowrap">${Utils.formatDate(h.timestamp)}</td>
          <td class="truncate" style="max-width: 180px;">${h.data.fileName}</td>
          <td class="font-medium">${h.data.stats.totalFollowers}</td>
          <td class="text-muted-foreground">${h.data.stats.totalFollowing}</td>
          <td class="text-right">
            <button class="btn btn-outline btn-sm btn-load-history" data-id="${h.id}" ${isCurrent ? 'disabled' : ''}>
              ${isCurrent ? 'Dilihat' : 'Lihat'}
            </button>
            <button class="btn btn-ghost btn-icon btn-sm btn-del-history text-destructive ml-1" data-id="${h.id}">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </td>
        </tr>
      `;
    });
    tbody.innerHTML = html;

    if (window.lucide) {
      lucide.createIcons({ root: tbody });
    }

    // Attach events
    document.querySelectorAll('.btn-load-history').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        Storage.setCurrentId(id);
        window.location.reload();
      });
    });
    
    document.querySelectorAll('.btn-del-history').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        if(confirm('Apakah Anda yakin ingin menghapus riwayat data ini secara permanen?')) {
          const id = e.currentTarget.getAttribute('data-id');
          try {
            await Storage.deleteData(id);
            Toast.show('Riwayat berhasil dihapus', 'default');
            
            // Reload if current is deleted
            if (id === currentData.id) {
              Storage.setCurrentId(null);
            }
            
            setTimeout(() => {
              window.location.reload();
            }, 800);
          } catch(err) {
            Toast.show('Gagal menghapus riwayat', 'destructive');
          }
        }
      });
    });

    // Render Chart
    const canvasEl = document.getElementById('timelineChart');
    if (!canvasEl) return;
    
    // Pastikan tinggi di-reset agar Chart.js bisa responsif
    canvasEl.style.height = '260px';
    const ctx = canvasEl.getContext('2d');
    
    // Sort chronological for chart
    const chartData = [...historyData].sort((a, b) => a.timestamp - b.timestamp);
    
    const labels = chartData.map(d => new Intl.DateTimeFormat('id', { month:'short', day:'numeric'}).format(new Date(d.timestamp)));
    const followers = chartData.map(d => d.data.stats.totalFollowers);
    const following = chartData.map(d => d.data.stats.totalFollowing);

    if (chartInstance) {
      chartInstance.destroy();
    }
    
    // Get CSS Variables
    const style = getComputedStyle(document.body);
    const primaryHsl = style.getPropertyValue('--primary').trim();
    const secondaryHsl = style.getPropertyValue('--chart-2') ? style.getPropertyValue('--chart-2').trim() : '280 65% 60%';
    
    const primaryColor = `hsl(${primaryHsl})`;
    const primaryBgColor = `hsl(${primaryHsl} / 0.2)`;
    const secondaryColor = `hsl(${secondaryHsl})`;
    const textColor = `hsl(${style.getPropertyValue('--foreground').trim()})`;

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Followers',
            data: followers,
            borderColor: primaryColor,
            backgroundColor: primaryBgColor,
            tension: 0.4,
            fill: true
          },
          {
            label: 'Following',
            data: following,
            borderColor: secondaryColor,
            backgroundColor: 'transparent',
            tension: 0.4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        color: textColor,
        scales: {
          y: {
            beginAtZero: false,
            grid: {
              color: `hsl(${style.getPropertyValue('--border')})`
            },
            ticks: { color: textColor }
          },
          x: {
            grid: {
              color: `hsl(${style.getPropertyValue('--border')})`
            },
            ticks: { color: textColor }
          }
        },
        plugins: {
          legend: {
            labels: { color: textColor }
          }
        }
      }
    });
  }

  // Search Logic
  function setupSearch() {
    const searchInput = document.getElementById('globalSearch');
    
    searchInput.addEventListener('input', Utils.debounce((e) => {
      const q = e.target.value.toLowerCase();
      
      // Filter the active view table
      const activeTable = document.querySelector('.view.active tbody');
      if (!activeTable) return;

      const rows = activeTable.querySelectorAll('tr');
      rows.forEach(row => {
        if (row.children.length > 1) { // skip empty msgs
          const username = row.children[1].textContent.toLowerCase();
          if (username.includes(q)) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        }
      });
    }, 300));
  }

  function setupSort() {
    document.querySelectorAll('select.sort-select').forEach(select => {
      select.addEventListener('change', (e) => {
        const val = e.target.value; // e.g. "date-desc"
        const target = e.target.getAttribute('data-target');
        
        const [column, order] = val.split('-');
        
        sortState[target].column = column;
        sortState[target].order = order;

        // Re-render the specific table
        if (target === 'unfollowers') {
          renderUnfollowers();
        } else if (target === 'nfb') {
          renderTable('tbodyNfb', currentData.data.notFollowingBack, 'nfbCount', 'nfb');
        } else if (target === 'idfb') {
          renderTable('tbodyIdfb', currentData.data.idontFollowBack, 'idfbCount', 'idfb');
        } else if (target === 'mutuals') {
          renderTable('tbodyMutuals', currentData.data.mutuals, 'mutualCount', 'mutuals');
        }
      });
      
      // Initialize select value from state
      if (sortState[select.getAttribute('data-target')]) {
         const state = sortState[select.getAttribute('data-target')];
         select.value = `${state.column}-${state.order}`;
      }
    });
  }

  function setupLimit() {
    document.querySelectorAll('select.limit-select').forEach(select => {
      select.addEventListener('change', (e) => {
        const val = e.target.value; // e.g. "10", "20", "50", "all"
        const target = e.target.getAttribute('data-target');
        
        limitState[target] = val;

        // Re-render the specific table
        if (target === 'unfollowers') {
          renderUnfollowers();
        } else if (target === 'nfb') {
          renderTable('tbodyNfb', currentData.data.notFollowingBack, 'nfbCount', 'nfb');
        } else if (target === 'idfb') {
          renderTable('tbodyIdfb', currentData.data.idontFollowBack, 'idfbCount', 'idfb');
        } else if (target === 'mutuals') {
          renderTable('tbodyMutuals', currentData.data.mutuals, 'mutualCount', 'mutuals');
        }
      });
      
      // Initialize select value from state
      if (limitState[select.getAttribute('data-target')]) {
         select.value = limitState[select.getAttribute('data-target')];
      }
    });
  }

  // Sidebar Mobile Toggle
  const menuToggle = document.getElementById('menuToggle');
  const sidebar = document.getElementById('sidebar');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });
  }

  // ── LOGOUT ────────────────────────────────────────────────────────────
  async function doLogout() {
    const confirmed = confirm(
      'Logout akan menghapus SEMUA data analisis yang tersimpan di browser ini.\n\n' +
      'Data yang dihapus tidak bisa dikembalikan.\n\n' +
      'Lanjutkan?'
    );
    if (!confirmed) return;

    try {
      await Storage.clearAll();
      Toast.show('Semua data berhasil dihapus. Mengalihkan...', 'default');
      setTimeout(() => { window.location.href = 'index.html'; }, 900);
    } catch (e) {
      console.error('[Logout]', e);
      Toast.error('Gagal menghapus data: ' + e.message);
    }
  }

  document.getElementById('btnLogout')?.addEventListener('click', doLogout);
  document.getElementById('btnLogoutTop')?.addEventListener('click', doLogout);

  // Export Buttons
  document.getElementById('btnExportNfb')?.addEventListener('click', () => {
    const rows = [['Username', 'Profile URL']];
    currentData.data.notFollowingBack.forEach(u => rows.push([u.username, `https://instagram.com/${u.username}`]));
    Utils.exportCSV('not_following_back.csv', rows);
  });

  // GSAP initial load
  gsap.fromTo('.gs-stat', 
    { y: 20, opacity: 0 }, 
    { y: 0, opacity: 1, duration: 0.5, stagger: 0.1, ease: 'power2.out' }
  );

  init();
});
