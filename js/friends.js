/* What players tell each other, and how to read it safely. Never trust what another computer sends! */
const Friends = (() => {
  const between = (n, low, high) => Math.max(low, Math.min(high, n));
  const { first, second } = NICKNAMES;

  const newName = (roll = Math.random) => [first, second].map(list => Math.floor(roll() * list.length));
  const nickname = name => {
    const [a, b] = Array.isArray(name) ? [first[name[0]], second[name[1]]] : [];
    return a && b ? `${a} ${b}` : '';
  };

  /* Everything other players may know about you. */
  const card = (hero, { look, name, dir, moving, running, fighting, hello = null }) => ({
    name, look, hello, dir, moving: moving ? 1 : 0, running: running ? 1 : 0, fighting: fighting ? 1 : 0, lv: hero.lv, mochi: hero.mochi ? 1 : 0,
    map: hero.map, x: Math.round(hero.x * 100) / 100, y: Math.round(hero.y * 100) / 100,
  });

  const readHello = hello => GREETINGS.some(g => g.id === hello?.id) && Number.isInteger(hello.n) ? { id: hello.id, n: hello.n } : null;

  /* Checks a card from someone else. Returns null if it makes no sense. */
  const read = sent => {
    const name = nickname(sent?.name);
    if (!name || !Number.isFinite(sent.x) || !Number.isFinite(sent.y)) return null;
    return {
      name, look: Look.clean(sent.look), hello: readHello(sent.hello), mochi: !!sent.mochi, moving: !!sent.moving, running: !!sent.running, fighting: !!sent.fighting,
      dir: [0, 1, 2, 3].includes(sent.dir) ? sent.dir : 0, lv: Number.isFinite(sent.lv) ? between(Math.floor(sent.lv), 1, 999) : 1,
      map: Object.hasOwn(MAP_NAMES, sent.map) ? sent.map : '', x: between(sent.x, 0, 99), y: between(sent.y, 0, 99),
    };
  };

  /* The friends who are close enough to help you fight. */
  const near = (friends, { map, x, y }) =>
    friends.filter(f => f.map === map && Math.hypot(f.x - x, f.y - y) <= HELP.reach).slice(0, HELP.most);

  /* You only see friends on your own map, so this says where the others are. */
  const elsewhere = (friends, map) => {
    const away = friends.filter(f => f.map !== map);
    if (away.length > 1) return `${away.length} friends are in other places`;
    return away.length ? `${away[0].name} is in ${MAP_NAMES[away[0].map] || 'the main menu'}` : '';
  };

  return { newName, nickname, card, read, near, elsewhere };
})();
