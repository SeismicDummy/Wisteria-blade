/* Rules for the ninja in your account and the ninja on this computer. An entry is { save, look, at }.
   at is a new stamp for every save in the account. mark is what this computer remembers: the last stamp
   it knew (at), and if you played here since then (dirty). */
const Account = (() => {
  const played = entry => entry.save.time || 0;
  const same = (a, b) => JSON.stringify([a.save, a.look]) === JSON.stringify([b.save, b.look]);

  /* 'upload', 'download', 'same', 'nothing', or 'ask' when only the player can know. */
  const decide = (here, account, mark) => {
    if (!account) return here ? 'upload' : 'nothing';
    if (!here) return 'download';
    if (same(here, account)) return 'same';
    const nothingNewThere = mark.at === account.at, nothingNewHere = !!mark.at && !mark.dirty;
    if (nothingNewThere && played(here) >= played(account)) return 'upload';
    if (!nothingNewThere && nothingNewHere && played(account) >= played(here)) return 'download';
    return 'ask';
  };

  /* Checks what came out of the account. Returns null if it is not a real save. */
  const read = data => {
    const { save, look, at } = data || {};
    if (!at || !Number.isFinite(save?.lv) || !Object.hasOwn(MAP_NAMES, save.map)) return null;
    return { save, look: Look.clean(look), at };
  };

  const describe = entry => {
    const minutes = Math.max(1, Math.round(played(entry) / 60));
    return `Level ${entry.save.lv}, ${entry.save.gold} gold, ${minutes} minute${minutes > 1 ? 's' : ''} played`;
  };

  return { decide, read, describe };
})();
