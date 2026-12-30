import { endpoint } from '../lib/relay.js';
import local from '../server/callback.js';
export default endpoint('callback', local);
