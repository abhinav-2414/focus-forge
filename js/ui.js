/* ===== FocusForge AI — UI Module ===== */

const UI = (() => {
    /* ---------- Page navigation ---------- */
    const pages = ['landing', 'setup', 'focus', 'dashboard', 'coach'];
    let currentPage = 'landing';

    function showPage(id) {
        pages.forEach(p => {
            const el = document.getElementById(p);
            if (el) el.classList.toggle('hidden', p !== id);
        });
        // update nav buttons
        document.querySelectorAll('.nav-links button').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.page === id);
        });
        currentPage = id;

        // trigger page-specific init
        if (id === 'dashboard') renderDashboard();
        if (id === 'coach') renderCoach();
    }

    /* ---------- Timer display ---------- */
    function updateTimer({ remaining, progress }) {
        const mins = Math.floor(remaining / 60000);
        const secs = Math.floor((remaining % 60000) / 1000);
        const display = document.getElementById('timerTime');
        if (display) display.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        // SVG ring
        const ring = document.getElementById('timerRingProgress');
        if (ring) {
            const circumference = 2 * Math.PI * 120;
            ring.style.strokeDasharray = circumference;
            ring.style.strokeDashoffset = circumference * (1 - progress);
        }

        // label
        const label = document.getElementById('timerLabel');
        if (label) {
            const state = Timer.getState();
            label.textContent = state === 'running' ? 'focusing' : state === 'paused' ? 'paused' : 'completed';
        }
    }

    /* ---------- Distraction counter ---------- */
    function updateDistractionCount(count) {
        const el = document.getElementById('distractionCountVal');
        if (el) el.textContent = count;
    }

    /* ---------- Show / hide distraction modal ---------- */
    function showDistractionModal(onSelect) {
        const overlay = document.getElementById('distractionModal');
        overlay.classList.remove('hidden');

        // attach reason handlers
        overlay.querySelectorAll('.reason-btn').forEach(btn => {
            btn.onclick = () => {
                onSelect(btn.dataset.reason);
                hideDistractionModal();
            };
        });

        // close button
        overlay.querySelector('.modal-close').onclick = () => hideDistractionModal();
        overlay.addEventListener('click', e => {
            if (e.target === overlay) hideDistractionModal();
        }, { once: true });
    }

    function hideDistractionModal() {
        document.getElementById('distractionModal').classList.add('hidden');
    }

    /* ---------- DASHBOARD rendering ---------- */
    function renderDashboard() {
        const stats = Store.getStats();
        const sessions = Store.getSessions();

        // Stat cards
        _setText('statSessions', stats.totalSessions);
        _setText('statFocusTime', _formatMs(stats.totalFocusMs));
        _setText('statDistractions', stats.totalDistractions);
        _setText('statAvgSession', stats.avgSessionMin + ' min');

        // Efficiency ring
        _renderEfficiencyRing(stats.efficiency);

        // Weekday bar chart
        _renderBarChart();

        // Session history table
        _renderSessionTable(sessions);
    }

    function _formatMs(ms) {
        const totalMin = Math.round(ms / 60000);
        if (totalMin < 60) return totalMin + ' min';
        const h = Math.floor(totalMin / 60);
        const m = totalMin % 60;
        return `${h}h ${m}m`;
    }

    function _renderEfficiencyRing(pct) {
        const el = document.getElementById('effRingProgress');
        const txt = document.getElementById('effPct');
        if (!el) return;
        const circumference = 2 * Math.PI * 65;
        el.style.strokeDasharray = circumference;
        el.style.strokeDashoffset = circumference * (1 - pct / 100);
        // color
        if (pct >= 75) el.style.stroke = 'var(--success)';
        else if (pct >= 40) el.style.stroke = 'var(--warning)';
        else el.style.stroke = 'var(--danger)';
        if (txt) txt.textContent = pct + '%';
    }

    function _renderBarChart() {
        const data = Store.getWeekdayData();
        const max = Math.max(...data, 1);
        const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const container = document.getElementById('barChart');
        if (!container) return;
        container.innerHTML = '';
        data.forEach((val, i) => {
            const wrap = document.createElement('div');
            wrap.className = 'bar-wrap';
            const bar = document.createElement('div');
            bar.className = 'bar';
            bar.style.height = (val / max * 100) + '%';
            bar.title = Math.round(val) + ' min';
            const lbl = document.createElement('div');
            lbl.className = 'bar-label';
            lbl.textContent = labels[i];
            wrap.appendChild(bar);
            wrap.appendChild(lbl);
            container.appendChild(wrap);
        });
    }

    function _renderSessionTable(sessions) {
        const tbody = document.getElementById('sessionTableBody');
        const noData = document.getElementById('noDataMsg');
        if (!tbody) return;
        tbody.innerHTML = '';
        if (!sessions.length) {
            if (noData) noData.classList.remove('hidden');
            return;
        }
        if (noData) noData.classList.add('hidden');

        // Show most recent first, up to 20
        const list = sessions.slice(-20).reverse();
        list.forEach(s => {
            const tr = document.createElement('tr');
            const planned = Math.round((s.plannedDuration || 0) / 60000);
            const actual = Math.round((s.actualDuration || 0) / 60000);
            const eff = planned > 0 ? Math.round((s.actualDuration / s.plannedDuration) * 100) : 0;
            const badgeClass = eff >= 80 ? 'badge-green' : eff >= 50 ? 'badge-amber' : 'badge-red';
            const date = new Date(s.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

            tr.innerHTML = `
        <td>${s.taskName}</td>
        <td>${planned} min</td>
        <td>${actual} min</td>
        <td>${s.distractionsCount}</td>
        <td><span class="badge ${badgeClass}">${Math.min(eff, 100)}%</span></td>
        <td>${date}</td>
      `;
            tbody.appendChild(tr);
        });
    }

    /* ---------- COACH rendering ---------- */
    function renderCoach() {
        // Check API key status
        const key = Store.getApiKey();
        const statusEl = document.getElementById('keyStatus');
        if (statusEl) {
            if (key) {
                statusEl.className = 'key-status saved';
                statusEl.textContent = '✓ API key saved';
            } else {
                statusEl.className = 'key-status missing';
                statusEl.textContent = '⚠ Enter your Gemini API key to unlock AI features';
            }
        }
        // Pre-fill key field
        const input = document.getElementById('apiKeyInput');
        if (input && key) input.value = key;
    }

    /* ---------- AI insights display ---------- */
    function showInsight(containerId, text) {
        const el = document.getElementById(containerId);
        if (!el) return;
        // Simple markdown-ish rendering
        let html = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n• /g, '\n<li>')
            .replace(/\n- /g, '\n<li>')
            .replace(/\n(\d+)\. /g, '\n<li>')
            .replace(/\n/g, '<br>');
        // Wrap <li>s in <ul>
        if (html.includes('<li>')) {
            html = html.replace(/(<li>.*?)(?=<br><br>|$)/gs, '<ul>$1</ul>');
        }
        el.innerHTML = html;
    }

    function setLoading(btnId, loading) {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        btn.disabled = loading;
        const spinner = btn.querySelector('.spinner');
        const label = btn.querySelector('.btn-label');
        if (spinner) spinner.classList.toggle('hidden', !loading);
        if (label) label.textContent = loading ? 'Analyzing…' : btn.dataset.label;
    }

    /* ---------- helpers ---------- */
    function _setText(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    }

    /* ---------- Toast notifications ---------- */
    function toast(msg, type = 'info') {
        const el = document.createElement('div');
        el.style.cssText = `
      position: fixed; bottom: 32px; left: 50%; transform: translateX(-50%);
      padding: 14px 28px; border-radius: 999px; font-size: .9rem; font-weight: 500;
      color: #fff; z-index: 999;
      background: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--primary)'};
      box-shadow: 0 8px 32px rgba(0,0,0,.4);
      animation: fade-up .3s ease both;
    `;
        el.textContent = msg;
        document.body.appendChild(el);
        setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2500);
        setTimeout(() => el.remove(), 3000);
    }

    return {
        showPage, updateTimer, updateDistractionCount,
        showDistractionModal, hideDistractionModal,
        renderDashboard, renderCoach,
        showInsight, setLoading, toast,
    };
})();
