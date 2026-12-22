// Player progress: resources, ship upgrades, discoveries. Saved in the browser.

export const RESOURCES = {
  dust: { name: 'Stardust', icon: '✦', color: '#ffd98a' },
  gas: { name: 'Sky gas', icon: '◉', color: '#7fe0ff' },
  tech: { name: 'Tech parts', icon: '⬢', color: '#b99cff' },
  data: { name: 'Survey data', icon: '◆', color: '#8dffb0' },
};

// cost[i] is the price of reaching level i + 2.
export const UPGRADES = {
  engine: {
    name: 'Engines', desc: 'Faster cruising, and faster boosts with Shift.',
    values: [80, 110, 150, 200, 260], unit: (v) => `${v} km/s cruise`,
    cost: [{ dust: 40 }, { dust: 120, gas: 6 }, { dust: 300, gas: 15, tech: 4 }, { dust: 600, gas: 30, tech: 10, data: 3 }],
  },
  warp: {
    name: 'Warp drive', desc: 'Crosses the system faster. Press Space in open space.',
    values: [40, 80, 160, 320], unit: (v) => `×${v} warp`,
    cost: [{ dust: 80, tech: 2 }, { dust: 220, tech: 6, data: 1 }, { dust: 500, tech: 14, data: 3 }],
  },
  fuel: {
    name: 'Fuel cells', desc: 'More fuel for boosting and warping, so you can fly farther.',
    values: [100, 160, 250, 400, 600], unit: (v) => `${v} fuel`,
    cost: [{ dust: 50 }, { dust: 140, gas: 8 }, { dust: 320, gas: 20 }, { dust: 650, gas: 40, tech: 6 }],
  },
  shield: {
    name: 'Heat shield', desc: 'Lets you fly deeper into atmospheres, where rarer sky gas floats.',
    values: [0.35, 0.6, 0.85, 1.0], unit: (v) => `${Math.round(v * 100)}% depth`,
    cost: [{ dust: 90, gas: 5 }, { dust: 250, gas: 18, tech: 3 }, { dust: 550, gas: 35, tech: 8, data: 4 }],
  },
  scanner: {
    name: 'Scanner', desc: 'Pulls in pickups from farther away and finds hidden probes.',
    values: [1, 2, 3, 4], unit: (v) => `range ${['short', 'medium', 'long', 'deep'][v - 1]}`,
    cost: [{ dust: 60 }, { dust: 180, tech: 3 }, { dust: 420, tech: 8, data: 2 }],
  },
};

export const SCAN = { magnet: [45, 75, 120, 180], probeRange: [6000, 15000, 40000, 120000], markRange: [600, 1200, 2500, 5000] };

const KEY = 'galaxy-explorer-save-v1';

export function newState() {
  return {
    res: { dust: 0, gas: 0, tech: 0, data: 0 },
    up: { engine: 1, warp: 1, fuel: 1, shield: 1, scanner: 1 },
    discovered: {},  // planet id -> timestamp
    probes: {},      // probe id -> timestamp
    totals: { dust: 0, gas: 0, tech: 0, data: 0 },
    ship: null,      // { p: [x,y,z], q: [x,y,z,w] }
    fuel: 100,
    playTime: 0,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    const base = newState();
    return { ...base, ...s, res: { ...base.res, ...s.res }, up: { ...base.up, ...s.up }, totals: { ...base.totals, ...s.totals } };
  } catch {
    return null;
  }
}

export function saveState(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
}

export function clearState() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function stat(s, key) {
  return UPGRADES[key].values[s.up[key] - 1];
}

export function nextCost(s, key) {
  const lvl = s.up[key];
  return UPGRADES[key].cost[lvl - 1] || null;
}

export function canAfford(s, cost) {
  return !!cost && Object.entries(cost).every(([k, v]) => s.res[k] >= v);
}

export function buy(s, key) {
  const cost = nextCost(s, key);
  if (!canAfford(s, cost)) return false;
  for (const [k, v] of Object.entries(cost)) s.res[k] -= v;
  s.up[key]++;
  return true;
}
