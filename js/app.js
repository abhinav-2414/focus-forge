/* ===== FocusForge AI — Main App Controller ===== */

document.addEventListener('DOMContentLoaded', () => {
    /* ============================================================
       REFERENCES
       ============================================================ */
    const navBtns = document.querySelectorAll('.nav-links button');
    const startFocusBtn = document.getElementById('heroStartBtn');
    const dashboardBtn = document.getElementById('heroDashBtn');

    // Setup page
    const taskNameInput = document.getElementById('taskNameInput');
    const durationInput = document.getElementById('durationInput');
    const presetBtns = document.querySelectorAll('.duration-presets button');
    const beginSessionBtn = document.getElementById('beginSessionBtn');

    // Focus page
    const pauseBtn = document.getElementById('pauseBtn');
    const stopBtn = document.getElementById('stopBtn');
    const playBtn = document.getElementById('playBtn');
    const distractBtn = document.getElementById('distractBtn');

    // Coach page
    const apiKeyInput = document.getElementById('apiKeyInput');
    const saveKeyBtn = document.getElementById('saveKeyBtn');
    const analyzePatternsBtn = document.getElementById('analyzePatternsBtn');
    const getSuggestionsBtn = document.getElementById('getSuggestionsBtn');
    const weeklySummaryBtn = document.getElementById('weeklySummaryBtn');

    /* ============================================================
       SESSION STATE
       ============================================================ */
    let session = {
        taskName: '',
        plannedDuration: 0,
        startTime: null,
        endTime: null,
        actualDuration: 0,
        distractionsCount: 0,
        distractionReasons: [],
    };

    /* ============================================================
       NAVIGATION
       ============================================================ */
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => UI.showPage(btn.dataset.page));
    });

    if (startFocusBtn) startFocusBtn.addEventListener('click', () => UI.showPage('setup'));
    if (dashboardBtn) dashboardBtn.addEventListener('click', () => UI.showPage('dashboard'));

    /* ============================================================
       SETUP PAGE
       ============================================================ */
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            durationInput.value = btn.dataset.min;
            presetBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    if (beginSessionBtn) {
        beginSessionBtn.addEventListener('click', () => {
            const name = taskNameInput.value.trim();
            const mins = parseInt(durationInput.value, 10);
            if (!name) { UI.toast('Enter a task name', 'error'); return; }
            if (!mins || mins < 1) { UI.toast('Enter a valid duration', 'error'); return; }

            // Reset session
            session = {
                taskName: name,
                plannedDuration: mins * 60000,
                startTime: new Date().toISOString(),
                endTime: null,
                actualDuration: 0,
                distractionsCount: 0,
                distractionReasons: [],
            };

            // Configure timer
            Timer.configure({
                totalMs: mins * 60000,
                onTick: UI.updateTimer,
                onComplete: () => _endSession(true),
            });

            // Show focus page & start
            document.getElementById('focusTaskName').textContent = name;
            UI.updateDistractionCount(0);
            UI.showPage('focus');
            Timer.start();
            _updatePlayPauseUI('running');
        });
    }

    /* ============================================================
       FOCUS CONTROLS
       ============================================================ */
    if (playBtn) {
        playBtn.addEventListener('click', () => {
            const state = Timer.getState();
            if (state === 'paused') {
                Timer.resume();
                _updatePlayPauseUI('running');
            } else if (state === 'running') {
                Timer.pause();
                _updatePlayPauseUI('paused');
            } else if (state === 'idle') {
                Timer.start();
                _updatePlayPauseUI('running');
            }
        });
    }

    if (stopBtn) {
        stopBtn.addEventListener('click', () => _endSession(false));
    }

    function _endSession(natural) {
        const elapsed = Timer.stop();
        session.endTime = new Date().toISOString();
        session.actualDuration = elapsed;
        Store.saveSession(session);
        _updatePlayPauseUI('done');
        UI.toast(natural ? '🎉 Session complete!' : 'Session ended', natural ? 'success' : 'info');
        // Show dashboard after short delay
        setTimeout(() => UI.showPage('dashboard'), 1200);
    }

    function _updatePlayPauseUI(state) {
        if (!playBtn) return;
        if (state === 'running') {
            playBtn.innerHTML = '⏸';
            playBtn.title = 'Pause';
        } else if (state === 'paused') {
            playBtn.innerHTML = '▶';
            playBtn.title = 'Resume';
        } else {
            playBtn.innerHTML = '▶';
            playBtn.title = 'Start';
        }
    }

    /* ============================================================
       DISTRACTION TRACKING
       ============================================================ */
    if (distractBtn) {
        distractBtn.addEventListener('click', () => {
            UI.showDistractionModal((reason) => {
                session.distractionsCount++;
                session.distractionReasons.push(reason);
                UI.updateDistractionCount(session.distractionsCount);
            });
        });
    }

    /* ============================================================
       AI COACH — API KEY
       ============================================================ */
    if (saveKeyBtn) {
        saveKeyBtn.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (!key) { UI.toast('Enter your API key', 'error'); return; }
            Store.setApiKey(key);
            UI.renderCoach();
            UI.toast('API key saved!', 'success');
        });
    }

    /* ============================================================
       AI COACH — ANALYSIS BUTTONS
       ============================================================ */
    async function _runAI(btnId, containerId, aiMethod) {
        const key = Store.getApiKey();
        if (!key) { UI.toast('Add your Gemini API key first', 'error'); return; }

        const sessions = Store.getSessions();
        if (!sessions.length) { UI.toast('Complete at least one focus session first', 'error'); return; }

        UI.setLoading(btnId, true);
        try {
            const result = await aiMethod(sessions, key);
            UI.showInsight(containerId, result);
        } catch (err) {
            UI.showInsight(containerId, '❌ Error: ' + err.message);
        } finally {
            UI.setLoading(btnId, false);
        }
    }

    if (analyzePatternsBtn) {
        analyzePatternsBtn.addEventListener('click', () =>
            _runAI('analyzePatternsBtn', 'patternInsight', AI.analyzePatterns)
        );
    }
    if (getSuggestionsBtn) {
        getSuggestionsBtn.addEventListener('click', () =>
            _runAI('getSuggestionsBtn', 'suggestionInsight', AI.getSuggestions)
        );
    }
    if (weeklySummaryBtn) {
        weeklySummaryBtn.addEventListener('click', () =>
            _runAI('weeklySummaryBtn', 'weeklyInsight', AI.weeklySummary)
        );
    }

    /* ============================================================
       INIT — show landing page, update hero stats
       ============================================================ */
    UI.showPage('landing');
    const stats = Store.getStats();
    const heroSessions = document.getElementById('heroSessions');
    const heroFocus = document.getElementById('heroFocus');
    const heroEff = document.getElementById('heroEff');
    if (heroSessions) heroSessions.textContent = stats.totalSessions;
    if (heroFocus) heroFocus.textContent = stats.avgSessionMin + ' min';
    if (heroEff) heroEff.textContent = stats.efficiency + '%';
});
