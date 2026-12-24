/* Keeps your ninja online, in the Claude account you are signed in to. This is an extra: the game only calls
   login after you press "Also save online". state is 'out', 'working', 'in', 'choose', 'stopped', or 'alone'
   when this player can only save on this computer. */
const Cloud = (() => {
  const PATIENCE = 15000;
  const NO_ANSWER = 'Your account did not answer. Your ninja is still safe on this computer.';
  const ELSEWHERE = 'Your ninja was saved from another computer or tab. Go to Account in the main menu and press Connect again to choose which one to keep.';
  let state = 'out', problem = '', doc = null, waiting = null, mark = {}, saving = null, keep = () => {}, tell = () => {};

  const change = (newState, why = '') => { state = newState; problem = why; tell(); };
  const remember = news => { mark = { ...mark, ...news }; keep(mark); };
  const inTime = promise => Promise.race([promise, new Promise((_, fail) => setTimeout(fail, PATIENCE, { code: 'too_slow' }))]);
  const notAllowed = error => error?.code === 'invalid_argument';

  const open = async () => {
    const use = async name => await window.claude?.use?.(name) ?? null;
    const [db, user] = await inTime(Promise.all([use('db'), use('user')]));
    const id = db && await user?.id();
    return id ? { id, doc: db.doc(`data/users/${id}/game`) } : null;
  };

  const load = async () => {
    const found = await inTime(doc.get());
    if (found.metadata?.fromCache) throw { code: 'unavailable' }; // an old copy could be wrong
    return found.exists ? Account.read(found.data()) : null;
  };

  const store = async here => {
    const at = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    remember({ dirty: false });
    try {
      await inTime(doc.set(JSON.parse(JSON.stringify({ ...here, at }))));
      remember({ at });
    } catch (error) {
      remember({ dirty: true });
      throw error;
    }
  };

  /* here is the ninja on this computer, or null. Resolves with the ninja to load, if there is a newer one. */
  const login = async here => {
    if (state === 'working') return null;
    change('working');
    try {
      const account = await open();
      if (!account) { change('alone'); return null; }
      if (mark.id !== account.id) mark = {}; // somebody else used this computer before
      doc = account.doc;
      const there = await load(), plan = Account.decide(here, there, mark);
      remember({ id: account.id });
      if (plan === 'ask') { waiting = there; change('choose'); return null; }
      if (plan === 'upload') await store(here);
      if (plan === 'download' || plan === 'same') remember({ at: there.at, dirty: false });
      change('in');
      return plan === 'download' ? there : null;
    } catch (error) {
      if (notAllowed(error)) change('alone'); else change('out', NO_ANSWER);
      return null;
    }
  };

  /* After 'choose'. Resolves with the ninja to load if you picked the one from your account. */
  const choose = async (which, here) => {
    const there = waiting;
    if (state !== 'choose') return null;
    change('working');
    try {
      if (which === 'here') await store(here);
      else remember({ at: there.at, dirty: false });
      waiting = null;
      change('in');
      return which === 'here' ? null : there;
    } catch (error) {
      change('choose', NO_ANSWER);
      return null;
    }
  };

  const saveOnce = async here => {
    try {
      const there = await load();
      if (there && there.at !== mark.at) return change('stopped', ELSEWHERE);
      await store(here);
      if (state === 'in') change('in');
    } catch (error) {
      if (state === 'in') change('in', NO_ANSWER);
    }
  };

  /* One save at a time. */
  const save = here => {
    if (state !== 'in') return Promise.resolve();
    saving = (saving || Promise.resolve()).then(() => state === 'in' ? saveOnce(here) : null);
    return saving;
  };

  /* The newer ninja could not be loaded, because you are already playing with the one from here. */
  const skip = () => { remember({ at: '', dirty: true }); change('stopped', ELSEWHERE); };

  const logout = () => { waiting = null; change('out'); };

  return {
    login, choose, save, skip, logout,
    start: ({ saved, onKeep, onChange }) => { mark = saved || {}; keep = onKeep; tell = onChange; },
    played: () => { if (mark.id && !mark.dirty) remember({ dirty: true }); },
    status: () => ({ state, problem, waiting }),
  };
})();
