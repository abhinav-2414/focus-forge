/* ===== FocusForge AI — Gemini API Integration ===== */

const AI = (() => {
    const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

    /**
     * Core request to Gemini
     */
    async function _call(prompt, apiKey) {
        const res = await fetch(`${API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1024,
                },
            }),
        });
        if (!res.ok) {
            const err = await res.text();
            throw new Error(`Gemini API error (${res.status}): ${err}`);
        }
        const data = await res.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response from AI.';
    }

    /* ---------- Build a user-data summary string ---------- */
    function _buildDataContext(sessions) {
        if (!sessions.length) return 'No session data available yet.';

        const recent = sessions.slice(-15);          // last 15 sessions
        const lines = recent.map(s => {
            const dur = Math.round((s.actualDuration || 0) / 60000);
            const plan = Math.round((s.plannedDuration || 0) / 60000);
            const time = new Date(s.startTime).toLocaleString();
            const eff = plan > 0 ? Math.round((s.actualDuration / s.plannedDuration) * 100) : 0;
            const reasons = (s.distractionReasons || []).join(', ') || 'none';
            return `• ${s.taskName} | Planned: ${plan}min | Actual: ${dur}min | Efficiency: ${eff}% | Distractions: ${s.distractionsCount} (${reasons}) | Time: ${time}`;
        });
        return lines.join('\n');
    }

    /* ---------- AI Feature 1: Focus Pattern Analysis ---------- */
    async function analyzePatterns(sessions, apiKey) {
        const data = _buildDataContext(sessions);
        const prompt = `You are FocusForge AI, an expert productivity analyst.

Analyze the following focus session data and identify patterns:

${data}

Provide your analysis in this format:
1. **Key Patterns**: Identify 2-3 clear patterns in the user's focus behavior (time of day, session length, task types).
2. **Distraction Analysis**: Which distractions are most common and when do they occur?
3. **Focus Drop Reasons**: Why does focus seem to drop based on the data?

Keep the response concise, actionable, and encouraging. Use bullet points. Do not use markdown headers.`;
        return _call(prompt, apiKey);
    }

    /* ---------- AI Feature 2: Personalized Focus Suggestions ---------- */
    async function getSuggestions(sessions, apiKey) {
        const data = _buildDataContext(sessions);
        const prompt = `You are FocusForge AI, a personal productivity coach.

Based on this user's focus session history:

${data}

Provide personalized suggestions:
1. **Best Focus Time**: When should they schedule deep work?
2. **Ideal Session Length**: What duration works best for them?
3. **Break Strategy**: How should they structure breaks?
4. **Environment Tips**: Specific tips to reduce their most common distractions.
5. **Quick Win**: One easy change they can make today.

Be specific (refer to their actual data), concise, and encouraging. Use bullet points. Do not use markdown headers.`;
        return _call(prompt, apiKey);
    }

    /* ---------- AI Feature 3: Weekly Focus Summary ---------- */
    async function weeklySummary(sessions, apiKey) {
        // Filter to last 7 days
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const recent = sessions.filter(s => new Date(s.startTime).getTime() > weekAgo);
        const data = _buildDataContext(recent);
        const prompt = `You are FocusForge AI, a motivational productivity assistant.

Here is the user's focus data from the past 7 days:

${data}

Generate a weekly productivity summary:
1. **Week Overview**: Total sessions, total focus time, overall efficiency.
2. **Wins**: What went well? Celebrate achievements.
3. **Improvement Areas**: Where can they improve?
4. **Motivation**: A short encouraging message to keep them going.
5. **Challenge**: Suggest a specific focus challenge for next week.

Be warm, specific, and actionable. Use bullet points. Do not use markdown headers.`;
        return _call(prompt, apiKey);
    }

    return { analyzePatterns, getSuggestions, weeklySummary };
})();
