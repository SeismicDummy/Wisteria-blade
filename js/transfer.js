/* Ninja codes: your ninja, its look and its account as one long text, to move them to another website or phone. */
const Transfer = (() => {
  const START = 'NINJA1.';
  const pack = ({ save, look, player }) =>
    START + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ save, look, player: player || null }))));

  /* A save only has numbers and simple words. Anything else did not come from the game. */
  const simple = value => {
    if (typeof value === 'string') return /^[\w .,'-]*$/.test(value);
    if (value && typeof value === 'object') return Object.entries(value).every(([key, inside]) => simple(key) && simple(inside));
    return true;
  };

  /* Returns { save, look, player }, or null if it is not a whole code. */
  const unpack = code => {
    try {
      const text = String(code).replace(/\s/g, '');
      if (!text.startsWith(START)) return null;
      const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.slice(START.length)), c => c.charCodeAt(0))));
      const entry = Account.read({ ...data, at: 'code' }), [player = null] = Players.read([data.player]);
      if (!entry || !simple(data.save) || !Number.isFinite(entry.save.gold) || (data.player && !player)) return null;
      return { save: entry.save, look: entry.look, player };
    } catch {
      return null;
    }
  };

  return { pack, unpack };
})();
