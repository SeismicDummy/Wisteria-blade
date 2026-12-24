/* Ninja codes: your ninja, its look and its account as one long text, to move them to another website or phone. */
const Transfer = (() => {
  const START = 'NINJA1.';
  const pack = ({ save, look, player }) =>
    START + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ save, look, player: player || null }))));

  /* A save only has numbers and simple words. Anything else did not come from the game. */
  const simple = value => {
    if (typeof value === 'string') return /^[\p{L}\p{M}\p{N}_ .,'-]*$/u.test(value);
    if (value && typeof value === 'object') return Object.entries(value).every(([key, inside]) => simple(key) && simple(inside));
    return true;
  };

  const tidy = code => String(code).replace(/\s/g, '');
  const open = code => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(tidy(code).slice(START.length)), c => c.charCodeAt(0))));

  /* Returns { save, look, player }, or null if the code cannot be used. */
  const unpack = code => {
    try {
      if (!tidy(code).startsWith(START)) return null;
      const data = open(code);
      const entry = Account.read({ ...data, at: 'code' }), [player = null] = Players.read([data.player]);
      if (!entry || !simple(data.save) || !Number.isFinite(entry.save.gold) || (data.player && !player)) return null;
      return { save: entry.save, look: entry.look, player };
    } catch {
      return null;
    }
  };

  /* Why a code cannot be used: 'start' or 'end' is missing, this game is 'older' than the ninja, it is 'broken', or '' when it is fine. */
  const problem = code => {
    if (unpack(code)) return '';
    if (!tidy(code).startsWith(START)) return 'start';
    try {
      const map = open(code).save?.map;
      return typeof map === 'string' && !Object.hasOwn(MAP_NAMES, map) ? 'older' : 'broken';
    } catch {
      return 'end';
    }
  };

  return { pack, unpack, problem };
})();
