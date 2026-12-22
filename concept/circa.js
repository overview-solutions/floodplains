// Local, read-only host for the existing Circaevum GL viewer.
(() => {
  'use strict';
  const origin = 'http://localhost:8080';
  const layerId = 'Short’s Family Farm';
  const colors = ['#66dfc5', '#f4b973', '#82c8ff', '#d5aeff', '#b8d783'];
  let current;

  function dateField(value) {
    if (typeof value !== 'string') return value;
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? {date: value} : {dateTime: value};
  }

  function instant(value) {
    const field = dateField(value);
    // GL calendar dates use local days. Noon keeps a date-only focus on its labeled day.
    const date = new Date(field?.date ? field.date + 'T12:00:00' : field?.dateTime);
    return Number.isFinite(date.getTime()) ? date.toISOString() : null;
  }

  function focus(selectedISO) {
    const date = instant(selectedISO);
    if (!current || !date) return;
    current.date = date;
    if (current.ready) {
      current.send({type: 'CIRCAEVUM_FIT_VIEW', focus: date, zoom: 4});
      current.send({type: 'CIRCAEVUM_REFRESH_EVENT_LAYERS'});
    }
  }

  function dispose() {
    if (!current) return;
    clearTimeout(current.timeout);
    window.removeEventListener('message', current.receive);
    current.root.remove();
    current = null;
  }

  function mount(container, events, selectedISO, onStatus = () => {}) {
    dispose();
    const styles = new Map();
    const records = events.map(event => {
      const category = event.category || layerId;
      if (!styles.has(category)) {
        styles.set(category, {visible: true, color: event.color || colors[styles.size % colors.length]});
      }
      return {...event, category, dtstart: dateField(event.dtstart), dtend: dateField(event.dtend)};
    });
    const root = document.createElement('div');
    root.style.cssText = 'position:relative;width:100%;height:100%;background:#101a24;color:#e6f2f3';
    const frame = document.createElement('iframe');
    frame.title = 'Short’s Family Farm in Circaevum';
    frame.referrerPolicy = 'no-referrer';
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0;visibility:hidden';
    const notice = document.createElement('div');
    notice.setAttribute('role', 'status');
    notice.style.cssText = 'position:absolute;inset:0;display:grid;justify-items:center;align-content:center;gap:14px;text-align:center;padding:20px';
    notice.textContent = 'Connecting to the local Circaevum viewer…';
    root.append(frame, notice);

    const session = current = {
      root,
      date: instant(selectedISO) || instant(records[0]?.dtstart),
      ready: false,
      send(message) { frame.contentWindow.postMessage(message, origin); },
      receive(event) {
        if (event.origin !== origin || event.source !== frame.contentWindow ||
            event.data?.type !== 'CIRCAEVUM_READY' || current !== session) return;
        session.ready = true;
        clearTimeout(session.timeout);
        notice.remove();
        frame.style.visibility = 'visible';
        // fullSet retains dates outside the initial quarter when the viewer changes years.
        session.send({
          type: 'CIRCAEVUM_INGEST_EVENTS', layerId, events: records,
          options: {fullSet: true, visible: true, timelineEventFilter: 'all',
            layerStyles: Object.fromEntries(styles)}
        });
        focus(session.date);
        onStatus('Local viewer · ' + records.length + (records.length === 1 ? ' event sent' : ' events sent'));
      }
    };
    function unavailable() {
      if (current !== session || session.ready) return;
      clearTimeout(session.timeout);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Reconnect';
      retry.style.cssText = 'background:#e6f2f3;color:#101a24;border:0;border-radius:6px;padding:10px 16px;cursor:pointer';
      retry.onclick = () => mount(container, events, session.date, onStatus);
      notice.replaceChildren('Circaevum did not respond. Start the local GL viewer on localhost:8080.', retry);
      onStatus('Local viewer unavailable');
    }
    window.addEventListener('message', session.receive);
    frame.onerror = unavailable;
    session.timeout = setTimeout(unavailable, 10000);
    frame.src = origin + '/?viewer=1&skipIntro=1';
    container.replaceChildren(root);
    onStatus('Connecting to Circaevum…');
  }

  window.farmOrbit = Object.freeze({mount, focus, dispose});
})();
