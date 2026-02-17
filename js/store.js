/* ===== FocusForge AI — Storage Layer ===== */

const Store = (() => {
    const KEYS = {
        sessions: 'ff_sessions',
        apiKey: 'ff_gemini_key',
        prefs: 'ff_prefs',
    };

    /* ---------- helpers ---------- */
    function _get(key) {
        try { return JSON.parse(localStorage.getItem(key)); }
        catch { return null; }
    }
    function _set(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    }

    /* ---------- Sessions ---------- */
    function getSessions() {
        return _get(KEYS.sessions) || [];
    }

    function saveSession(session) {
        const sessions = getSessions();
        session.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        sessions.push(session);
        _set(KEYS.sessions, sessions);
        return session;
    }

    function clearSessions() {
        localStorage.removeItem(KEYS.sessions);
    }

    /* ---------- Stats helpers ---------- */
    function getStats() {
        const sessions = getSessions();
        const totalFocusMs = sessions.reduce((s, x) => s + (x.actualDuration || 0), 0);
        const totalPlannedMs = sessions.reduce((s, x) => s + (x.plannedDuration || 0), 0);
        const totalDistractions = sessions.reduce((s, x) => s + (x.distractionsCount || 0), 0);
        const efficiency = totalPlannedMs > 0
            ? Math.round((totalFocusMs / totalPlannedMs) * 100)
            : 0;
        return {
            totalSessions: sessions.length,
            totalFocusMs,
            totalPlannedMs,
            totalDistractions,
            efficiency: Math.min(efficiency, 100),
            avgSessionMin: sessions.length
                ? Math.round(totalFocusMs / sessions.length / 60000)
                : 0,
        };
    }

    /* Aggregate focus minutes per weekday (0=Sun … 6=Sat) */
    function getWeekdayData() {
        const buckets = [0, 0, 0, 0, 0, 0, 0];
        getSessions().forEach(s => {
            const d = new Date(s.startTime).getDay();
            buckets[d] += (s.actualDuration || 0) / 60000;
        });
        return buckets;
    }

    /* ---------- API key ---------- */
    function getApiKey() { return localStorage.getItem(KEYS.apiKey) || 'AIzaSyB2AAA9Ror5C6jipnsdfCz_3lfzVSTeC4w'; }
    function setApiKey(key) { localStorage.setItem(KEYS.apiKey, key); }

    /* ---------- Preferences ---------- */
    function getPrefs() { return _get(KEYS.prefs) || {}; }
    function setPrefs(p) { _set(KEYS.prefs, p); }

    return {
        getSessions, saveSession, clearSessions,
        getStats, getWeekdayData,
        getApiKey, setApiKey,
        getPrefs, setPrefs,
    };
})();
