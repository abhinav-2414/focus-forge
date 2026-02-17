/* ===== FocusForge AI — Timer Engine ===== */

const Timer = (() => {
    let _interval = null;
    let _state = 'idle';   // idle | running | paused | done
    let _startTs = 0;
    let _elapsed = 0;        // ms already counted (before pause)
    let _totalMs = 0;        // planned duration in ms
    let _onTick = null;
    let _onComplete = null;

    const TICK_MS = 250;        // update frequency

    function configure({ totalMs, onTick, onComplete }) {
        _totalMs = totalMs;
        _onTick = onTick;
        _onComplete = onComplete;
        _elapsed = 0;
        _state = 'idle';
    }

    function start() {
        if (_state === 'done') return;
        _state = 'running';
        _startTs = Date.now();
        _interval = setInterval(_tick, TICK_MS);
    }

    function pause() {
        if (_state !== 'running') return;
        clearInterval(_interval);
        _elapsed += Date.now() - _startTs;
        _state = 'paused';
        _fireOnTick();
    }

    function resume() {
        if (_state !== 'paused') return;
        start();
    }

    function stop() {
        clearInterval(_interval);
        if (_state === 'running') {
            _elapsed += Date.now() - _startTs;
        }
        _state = 'done';
        return _elapsed;
    }

    function reset() {
        clearInterval(_interval);
        _elapsed = 0;
        _state = 'idle';
    }

    function _tick() {
        const current = _elapsed + (Date.now() - _startTs);
        if (current >= _totalMs) {
            clearInterval(_interval);
            _elapsed = _totalMs;
            _state = 'done';
            _fireOnTick();
            if (_onComplete) _onComplete();
            return;
        }
        _fireOnTick();
    }

    function _fireOnTick() {
        if (!_onTick) return;
        const current = _state === 'running'
            ? _elapsed + (Date.now() - _startTs)
            : _elapsed;
        const remaining = Math.max(0, _totalMs - current);
        const progress = _totalMs > 0 ? Math.min(current / _totalMs, 1) : 0;
        _onTick({ remaining, progress, elapsedMs: current, totalMs: _totalMs, state: _state });
    }

    function getState() { return _state; }
    function getElapsed() {
        if (_state === 'running') return _elapsed + (Date.now() - _startTs);
        return _elapsed;
    }

    return { configure, start, pause, resume, stop, reset, getState, getElapsed };
})();
