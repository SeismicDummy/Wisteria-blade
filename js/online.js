/* The connection to other players. It uses the "room" of the web page the game lives on.
   state is 'off', 'joining' or 'on'. problem says what went wrong, in words for the player. */
const Online = (() => {
  const PATIENCE = 12000, GLIDE = 12, FAR = 3;
  const NO_ROOM = 'Multiplayer could not connect you. Every player must be signed in to Claude and invited in the Share menu. The public link is only for playing alone.';
  const NO_ANSWER = 'The server did not answer. Try again in a moment.';
  const LOST = 'You lost the connection to the server. Join again in Multiplayer in the main menu.';
  let room = null, id = '', state = 'off', problem = '', tries = 0, lastSent = '', tell = () => {};
  const friends = new Map();

  const change = news => {
    ({ room = room, id = id, state = state, problem = '' } = news);
    tell();
  };
  const tooLong = () => new Promise(resolve => setTimeout(resolve, PATIENCE, null));

  const leave = (why = '') => {
    tries++;
    room?.leave().catch(() => {});
    friends.clear();
    lastSent = '';
    change({ room: null, id: '', state: 'off', problem: why });
  };

  /* Keeps where each friend is drawn, so they walk smoothly to the new place. */
  const update = peers => {
    const here = new Set();
    for (const { peer, sameTab, kind, presence } of peers) {
      const news = !sameTab && kind === 'viewer' && Friends.read(presence);
      if (!news) continue;
      here.add(peer);
      const old = friends.get(peer), { x: goalX, y: goalY } = news;
      const jump = !old || old.map !== news.map || Math.hypot(old.x - goalX, old.y - goalY) > FAR;
      const greeted = news.hello && old && news.hello.n !== old.hello?.n;
      friends.set(peer, { ...news, goalX, goalY, x: jump ? goalX : old.x, y: jump ? goalY : old.y, talked: greeted ? 0 : old?.talked ?? Infinity });
    }
    for (const peer of friends.keys()) if (!here.has(peer)) friends.delete(peer);
    tell();
  };

  const join = async newId => {
    leave();
    const mine = tries;
    change({ id: newId, state: 'joining' });
    try {
      const api = await Promise.race([window.claude?.use?.('room') ?? null, tooLong()]);
      if (mine !== tries) return false;
      if (!api) { leave(NO_ROOM); return false; }
      const joined = await api.join(Server.room(newId));
      if (mine !== tries) { joined.leave().catch(() => {}); return false; }
      change({ room: joined, state: 'on' });
      joined.onPeers(({ peers }) => { if (room === joined) update(peers); }, () => { if (room === joined) leave(LOST); });
      return true;
    } catch (error) {
      if (mine === tries) leave(error?.code === 'not_granted' || error?.code === 'not_permitted' ? NO_ROOM : NO_ANSWER);
      return false;
    }
  };

  /* Sends your card, but only when something changed. */
  const send = card => {
    const text = JSON.stringify(card);
    if (state !== 'on' || text === lastSent) return;
    lastSent = text;
    room.presence(card).catch(() => { lastSent = ''; });
  };

  const step = seconds => {
    const part = Math.min(1, seconds * GLIDE);
    for (const f of friends.values()) {
      f.x += (f.goalX - f.x) * part;
      f.y += (f.goalY - f.y) * part;
      f.talked += seconds;
    }
  };

  return {
    join, leave, send, step,
    onChange: listener => { tell = listener; },
    friends: () => [...friends.values()],
    status: () => ({ id, state, problem, players: state === 'on' ? friends.size + 1 : 0 }),
  };
})();
