/* Makes the game an app you can install. Only on its own website: inside another page, like on claude.ai, it does nothing. */
{
  const ownWebsite = self === top && /^https?:$/.test(location.protocol) && 'serviceWorker' in navigator;
  const button = document.getElementById('install');
  let ask = null;
  if (ownWebsite) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));
    navigator.serviceWorker.register('sw.js').catch(() => {}); // the game also works without it
  }
  addEventListener('beforeinstallprompt', event => { event.preventDefault(); ask = event; button.hidden = false; });
  addEventListener('appinstalled', () => { button.hidden = true; });
  button.onclick = () => { ask?.prompt(); ask = null; button.hidden = true; };
}
