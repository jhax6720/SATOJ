import { setting } from '../lib/settings.js';
import { readCookie, cookie, redirect, secret, digest, site, rpc, Fault } from '../lib/server.js';
export default {
  async fetch(req) {
    const clear = cookie('state', '', 0);
    try {
      const q = new URL(req.url).searchParams;
      const state = readCookie(req, 'state');
      if (
        req.method !== 'GET' ||
        new URL(req.url).origin !== site() ||
        !state ||
        !/^[a-f0-9]{64}$/.test(state) ||
        digest(state) !== q.get('state') ||
        !q.get('code')
      )
        return redirect('/?error=cancel', clear);
      const body = new URLSearchParams({
        client_id: setting('DISCORD_CLIENT_ID'),
        client_secret: setting('DISCORD_CLIENT_SECRET'),
        grant_type: 'authorization_code',
        code: q.get('code'),
        redirect_uri: site() + '/api/callback',
      });
      const token = await fetch('https://discord.com/api/v10/oauth2/token', {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(8000),
      });
      if (!token.ok) return redirect('/?error=oauth', clear);
      const { access_token } = await token.json();
      if (!access_token) return redirect('/?error=oauth', clear);
      const profile = await fetch('https://discord.com/api/v10/users/@me', {
        headers: { Authorization: 'Bearer ' + access_token },
        signal: AbortSignal.timeout(8000),
      });
      if (!profile.ok) return redirect('/?error=oauth', clear);
      const { id } = await profile.json();
      if (typeof id !== 'string' || !/^\d{17,20}$/.test(id)) return redirect('/?error=oauth', clear);
      const session = secret();
      await rpc(digest(session), 'login', { id });
      return redirect('/', clear, cookie('session', session, 86400));
    } catch (e) {
      return redirect(
        '/?error=' + (e instanceof Fault && e.status === 403 ? 'denied' : 'config'),
        clear,
      );
    }
  },
};
