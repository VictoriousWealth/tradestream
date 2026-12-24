import { login, post, request, cancel } from './client.mjs';
import { setTimeout as pause } from 'node:timers/promises';

const user = await login();
const symbols = await request('/orders/instruments',user);
const quotes = [];
const seconds = Number(process.argv[2] || 180);
if (!Number.isInteger(seconds) || seconds < 1 || seconds > 600) throw Error('Specify 1-600 seconds');
let stopping = false;
process.once('SIGINT', () => { stopping = true; });
process.once('SIGTERM', () => { stopping = true; });
try {
  for (const ticker of symbols) {
    for (const side of ['BUY','SELL']) {
      if (stopping) break;
      quotes.push(await post(user,{userId:user.user_id, ticker, side, quantity:5,
        type:'LIMIT', timeInForce:'DAY', price:side==='BUY' ? 99 : 101}));
    }
  }
  console.log('Demo liquidity at 99 / 101 for up to',seconds,'seconds. Ctrl-C to withdraw.');
  for (let i=0; i<seconds && !stopping; i++) await pause(1000);
} finally {
  for (const quote of quotes) {
    const current = await request('/orders/'+quote.id,user);
    if (['NEW','PARTIALLY_FILLED'].includes(current.status))
      await cancel(quote,user).catch(err => { console.error(err.message); process.exitCode=1; });
  }
  await request('/auth/logout',user,{},204);
}
