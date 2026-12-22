import { RESOURCES, UPGRADES, nextCost, canAfford, stat } from './state.js';
import { PLANETS } from './world.js';
import { PROBES } from './pickups.js';

const $ = (id) => document.getElementById(id);

export function fmtDist(d) {
  if (d >= 100000) return `${Math.round(d / 1000)}k km`;
  if (d >= 10000) return `${(d / 1000).toFixed(1)}k km`;
  return `${Math.round(d)} km`;
}

export function createUI(handlers) {
  const res = $('resources');
  res.innerHTML = Object.entries(RESOURCES)
    .map(([k, r]) => `<div class="r" style="color:${r.color}"><span class="i">${r.icon}</span><b id="res-${k}">0</b><span>${r.name}</span></div>`)
    .join('');

  const markerEls = new Map();
  const markerBox = $('markers');
  let currentTab = 'upgrades';

  function setResources(s) {
    for (const k of Object.keys(RESOURCES)) $(`res-${k}`).textContent = s.res[k];
  }

  function setFlight({ speed, mode, throttle, fuel, fuelMax }) {
    $('speed-num').textContent = speed >= 10000 ? `${(speed / 1000).toFixed(1)}k` : Math.round(speed);
    const m = $('mode');
    m.textContent = mode === 'warp' ? 'WARP' : mode === 'boost' ? 'BOOST' : speed < 1 ? 'STOPPED' : 'CRUISE';
    m.className = mode;
    $('throttle-fill').style.width = `${throttle * 100}%`;
    $('fuel-fill').style.width = `${(fuel / fuelMax) * 100}%`;
    $('fuel-num').textContent = `${Math.floor(fuel)}/${fuelMax}`;
  }

  function setLocation(main, sub) {
    $('loc-main').textContent = main;
    $('loc-sub').textContent = sub || '';
  }

  function setStick(x, y) {
    const st = $('stick');
    const r = Math.min(window.innerWidth, window.innerHeight) * 0.5;
    st.style.left = `${window.innerWidth / 2 + x * r}px`;
    st.style.top = `${window.innerHeight / 2 + y * r}px`;
  }

  // markers: [{ key, cls, x, y, label, sub }]
  function setMarkers(list) {
    const seen = new Set();
    for (const m of list) {
      seen.add(m.key);
      let el = markerEls.get(m.key);
      if (!el) {
        el = document.createElement('div');
        el.innerHTML = '<div class="dot"></div><div class="t"></div>';
        markerBox.appendChild(el);
        markerEls.set(m.key, el);
      }
      el.className = `mk ${m.cls}${m.edge ? ' edge' : ''}`;
      el.style.left = `${m.x}px`;
      el.style.top = `${m.y}px`;
      const html = m.label ? `${m.label}${m.sub ? `<br><small>${m.sub}</small>` : ''}` : (m.sub ? `<small>${m.sub}</small>` : '');
      const t = el.lastChild;
      if (t.innerHTML !== html) t.innerHTML = html;
    }
    for (const [k, el] of markerEls) {
      if (!seen.has(k)) { el.remove(); markerEls.delete(k); }
    }
  }

  function toast(text, big = false) {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = `toast${big ? ' big' : ''}`;
    el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), 3300);
  }

  function floatText(text, color) {
    const el = document.createElement('div');
    el.className = 'float';
    el.style.color = color;
    el.style.left = `${window.innerWidth / 2 + (Math.random() - 0.5) * 60}px`;
    el.style.top = `${window.innerHeight / 2 - 40}px`;
    el.textContent = text;
    $('hud').appendChild(el);
    setTimeout(() => el.remove(), 1350);
  }

  function costHtml(s, cost) {
    return Object.entries(cost)
      .map(([k, v]) => `<span class="${s.res[k] < v ? 'short' : ''}" style="${s.res[k] < v ? '' : `color:${RESOURCES[k].color}`}">${RESOURCES[k].icon} ${v} ${RESOURCES[k].name}</span>`)
      .join(' &nbsp; ');
  }

  function renderUpgrades(s) {
    const wallet = Object.entries(RESOURCES).map(([k, r]) => `<span style="color:${r.color}">${r.icon} ${s.res[k]} ${r.name}</span>`).join('');
    const rows = Object.entries(UPGRADES).map(([key, u]) => {
      const lvl = s.up[key];
      const max = u.values.length;
      const cost = nextCost(s, key);
      const pips = u.values.map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
      const now = u.unit(stat(s, key));
      const next = cost ? u.unit(u.values[lvl]) : null;
      return `<div class="up">
        <h3>${u.name}<span class="pips">${pips}</span></h3>
        <p>${u.desc}</p>
        <div class="cost">${cost ? `Now: ${now} → ${next}<br>${costHtml(s, cost)}` : `Now: ${now} · Fully upgraded`}</div>
        <button data-buy="${key}" ${canAfford(s, cost) ? '' : 'disabled'}>${cost ? `Upgrade to ${lvl + 1}` : 'Max'}</button>
      </div>`;
    }).join('');
    return `<div class="wallet">${wallet}</div>${rows}`;
  }

  function renderLogbook(s) {
    const planets = PLANETS.map((p) => {
      const known = s.discovered[p.id];
      return known
        ? `<div class="log"><h3>${p.name}<small>${p.kind}</small></h3><p>${p.text}</p></div>`
        : `<div class="log unknown"><h3>Unknown world<small>${p.kind}</small></h3><p>Fly into its atmosphere to survey it.</p></div>`;
    }).join('');
    const found = PROBES.filter((p) => s.probes[p.id]);
    const probes = found.length
      ? found.map((p) => `<div class="log"><h3>${p.name}<small>found ${p.where}</small></h3><p>${p.text}</p></div>`).join('')
      : '<div class="log unknown"><p>No probes found yet. They glow green. A better scanner shows them from farther away.</p></div>';
    const n = Object.keys(s.discovered).length;
    return `<p style="margin-top:0;opacity:.75">Worlds surveyed: ${n} of ${PLANETS.length} · Probes found: ${found.length} of ${PROBES.length}</p>
      <h2 style="font-size:15px;opacity:.7;margin:14px 0 4px">Worlds of the Lumen system</h2>${planets}
      <h2 style="font-size:15px;opacity:.7;margin:18px 0 4px">Probe logs</h2>${probes}`;
  }

  function renderHelp() {
    return `<div class="help">
      <table>
        <tr><td>Mouse</td><td>Steer. Move the mouse away from the centre to turn; the orange dot shows your turn.</td></tr>
        <tr><td>Arrow keys</td><td>Steer without the mouse</td></tr>
        <tr><td>W / S or scroll</td><td>Speed up / slow down</td></tr>
        <tr><td>A / D</td><td>Roll</td></tr>
        <tr><td>Shift (hold)</td><td>Boost, uses fuel</td></tr>
        <tr><td>Space</td><td>Warp on or off (open space only, uses fuel)</td></tr>
        <tr><td>X</td><td>Stop</td></tr>
        <tr><td>C</td><td>Level out the ship</td></tr>
        <tr><td>U / L / H</td><td>Upgrades / Logbook / Help</td></tr>
        <tr><td>M</td><td>Sound on or off</td></tr>
        <tr><td>Esc</td><td>Close this window</td></tr>
      </table>
      <p>Fly close to glowing things to collect them: gold <b>stardust</b> drifts around every world, blue <b>sky gas</b> floats inside atmospheres, and purple <b>tech parts</b> hide in the asteroid fields and Aurelia's rings. Fly into a planet's atmosphere to survey it for <b>survey data</b>, and look for green <b>probes</b>.</p>
      <p>Fuel refills on its own when you are not boosting or warping, and faster near Lumen, the sun.</p>
      <p>Your progress saves on its own in this browser.</p>
      <button data-reset>Start a new journey (erases progress)</button>
    </div>`;
  }

  function renderPanel(s) {
    const body = $('panel-body');
    body.innerHTML = currentTab === 'upgrades' ? renderUpgrades(s) : currentTab === 'logbook' ? renderLogbook(s) : renderHelp();
    for (const b of document.querySelectorAll('.tabs [data-tab]')) b.classList.toggle('on', b.dataset.tab === currentTab);
  }

  function openPanel(tab, s) {
    currentTab = tab;
    $('panel').classList.remove('hidden');
    renderPanel(s);
  }
  function closePanel() { $('panel').classList.add('hidden'); }
  const panelOpen = () => !$('panel').classList.contains('hidden');

  for (const b of document.querySelectorAll('.tabs [data-tab]')) {
    b.addEventListener('click', () => { currentTab = b.dataset.tab; handlers.onTab(); });
  }
  $('panel-close').addEventListener('click', () => handlers.onClose());
  $('panel-body').addEventListener('click', (e) => {
    const buy = e.target.closest('[data-buy]');
    if (buy) handlers.onBuy(buy.dataset.buy);
    if (e.target.closest('[data-reset]')) handlers.onReset();
  });

  return {
    setResources, setFlight, setLocation, setStick, setMarkers, toast, floatText,
    openPanel, closePanel, panelOpen, renderPanel,
    get tab() { return currentTab; },
    showHud(v) { $('hud').classList.toggle('hidden', !v); },
  };
}
