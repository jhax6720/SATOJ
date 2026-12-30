import { setting } from '../lib/settings.js';
import { digest, site, redirect, cookie, secret, failure, Fault } from '../lib/server.js';
export default {
  async fetch(req) {
    try {
      if (req.method !== 'GET') throw new Fault('허용되지 않는 요청입니다.', 405);
      const url = site();
      if (new URL(req.url).origin !== url) return redirect(url + '/api/login');
      if (!setting('DISCORD_CLIENT_ID') || !setting('DISCORD_CLIENT_SECRET'))
        return redirect('/?error=config');
      const state = secret();
      const params = new URLSearchParams({
        client_id: setting('DISCORD_CLIENT_ID'),
        redirect_uri: url + '/api/callback',
        response_type: 'code',
        scope: 'identify',
        state: digest(state),
      });
      return redirect('https://discord.com/oauth2/authorize?' + params, cookie('state', state, 600));
    } catch (e) {
      return failure(e);
    }
  },
};
