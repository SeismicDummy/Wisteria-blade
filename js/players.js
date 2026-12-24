/* Accounts made on this computer. Only a scrambled version of each password is kept (salt and hash),
   so nobody can read the passwords, not even the maker of the game. */
const Players = (() => {
  const ROUNDS = 100000, text = new TextEncoder();
  const tidy = name => String(name ?? '').trim().toLowerCase();
  const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  const goodName = name => typeof name === 'string' && /^[a-z0-9]{3,12}$/.test(name);

  /* What is wrong with a new username, or '' when it is fine. */
  const problem = (name, players) => {
    if (!goodName(tidy(name))) return 'Pick a username with 3 to 12 letters or numbers.';
    if ([...LOGINS, ...players].some(p => tidy(p.name) === tidy(name))) return 'Somebody already uses that username. Try another one!';
    return '';
  };

  const newPassword = () => {
    const [a, b, c, number] = crypto.getRandomValues(new Uint32Array(4)), word = n => SERVER_WORDS[n % SERVER_WORDS.length].toLowerCase();
    return `${word(a)}-${word(b)}-${word(c)}-${String(number % 10000).padStart(4, '0')}`;
  };

  const scramble = async (password, salt) => {
    const key = await crypto.subtle.importKey('raw', text.encode(tidy(password)), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: ROUNDS }, key, 256));
  };

  const create = async (name, password) => {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    return { name: tidy(name), salt, hash: await scramble(password, salt) };
  };

  /* Resolves with the username if the password is right, or ''. */
  const check = async (players, name, password) => {
    const player = players.find(p => p.name === tidy(name));
    return player && await scramble(password, player.salt) === player.hash ? player.name : '';
  };

  const read = saved => (Array.isArray(saved) ? saved : []).filter(p => goodName(p?.name) && p.salt && p.hash).map(({ name, salt, hash }) => ({ name, salt, hash }));

  return { tidy, problem, newPassword, create, check, read };
})();
