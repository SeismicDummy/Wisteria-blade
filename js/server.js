/* Rules for server IDs, like WOLF-4821. */
const Server = (() => {
  const newId = (roll = Math.random) =>
    `${SERVER_WORDS[Math.floor(roll() * SERVER_WORDS.length)]}-${1000 + Math.floor(roll() * 9000)}`;

  /* Turns what someone typed into a real ID, or '' if it is not one. */
  const clean = text => {
    const [, word, number] = String(text).toUpperCase().match(/^\s*([A-Z]+)[\s-]*(\d{4})\s*$/) || [];
    return SERVER_WORDS.includes(word) ? `${word}-${number}` : '';
  };

  const room = id => `wisteria-${id.toLowerCase()}`;

  return { newId, clean, room };
})();
