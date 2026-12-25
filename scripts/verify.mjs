import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {request, account, eventually, terminal, post, money, cancel} from './client.mjs';

const gateway = 'http://127.0.0.1:' + (process.env.GATEWAY_PORT || 18080);
for (const [file, mime] of Object.entries({
  '/':'text/html', '/terminal.js':'javascript', '/request.js':'javascript',
  '/terminal.css':'text/css'
})) {
  const response = await fetch(gateway + file, {redirect:'error', signal:AbortSignal.timeout(30000)});
  assert.equal(response.status,200,file);
  assert.ok(response.headers.get('content-type')?.includes(mime),file + ' has incorrect content type');
  const body = await response.text();
  assert.ok(body.length,file + ' is empty');
  if (file === '/') assert.doesNotMatch(body, /desk\.html|paper desk/i);
}
for (const file of ['/desk.html','/desk.js','/desk.css']) {
  const response = await fetch(gateway + file, {redirect:'error', signal:AbortSignal.timeout(30000)});
  assert.ok([401,403,404].includes(response.status),file + ' should be unavailable');
}
console.log('PASS terminal-only interface');

await request('/orders', null, undefined, 401);
const a = await account();
const b = await account();
const sell = {userId:a.user_id, ticker:'AAPL', side:'SELL', type:'LIMIT', timeInForce:'GTC', quantity:2, price:110};
const buy = {...sell, userId:b.user_id, side:'BUY', quantity:1.25, price:120};
const spoof = {'X-User-Id':a.user_id, 'X-Internal-Token':'fake'};
await post(b, sell, 403, spoof);
await request('/portfolio/' + a.user_id + '/positions', b, undefined, 403, spoof);
await request('/transactions/' + a.user_id, b, undefined, 403);
await request('/transactions/' + a.user_id + '?sort=invalid', a, undefined, 400);
for (const bad of [{price:0.001},{quantity:0.0000001},{ticker:'NOPE'},{price:null},{type:'MARKET'}])
  await post(a, {...sell,...bad}, 400);
await post(a, {...sell, quantity:11}, 409);
await post(b, {...buy, quantity:100}, 409);
console.log('PASS identity, rotation, owner checks and validation');

const key = {'Idempotency-Key':randomUUID()};
const [ask, duplicate] = await Promise.all([post(a,sell,202,key), post(a,sell,202,key)]);
assert.equal(ask.id, duplicate.id);
await post(a, {...sell,quantity:3}, 409, key);
await request('/orders/' + ask.id, b, undefined, 404);
await cancel(ask,b,404);
assert.equal((await money(a)).AAPL.reserved, 2);
const self = await post(a, {...buy,userId:a.user_id,timeInForce:'IOC'});
await terminal(self,a,'CANCELED');
const fok = await post(b, {...buy,quantity:3,timeInForce:'FOK'});
await terminal(fok,b,'REJECTED');
assert.equal((await money(b)).USD.reserved, 0);
const bid = await post(b,buy);
await terminal(bid,b,'FILLED');
const partial = await terminal(ask,a,'PARTIALLY_FILLED');
assert.equal(partial.filledQuantity,1.25);
assert.equal(partial.lastFillPrice,110);
await cancel(ask,a);
await terminal(ask,a,'CANCELED');
await cancel(ask,a);
await cancel(bid,b,409);
const left = await money(a);
const right = await money(b);
assert.equal(left.USD.available,10137.5);
assert.equal(right.USD.available,9862.5);
assert.equal(left.AAPL.available,8.75);
assert.equal(right.AAPL.available,11.25);
for (const row of [...Object.values(left),...Object.values(right)]) assert.equal(row.reserved,0);
console.log('PASS replay, self-trade prevention, FOK, partial fill, cancellation and conservation');

const tx = async user => (await eventually('/transactions/' + user.user_id, user, page => page.content.length === 1)).content[0];
const first = await tx(a);
const second = await tx(b);
assert.equal(first.tradeId,second.tradeId);
assert.equal(first.side,'SELL');
assert.equal(second.side,'BUY');
assert.equal(first.quantity,1.25);
const position = '/portfolio/' + a.user_id + '/positions/AAPL';
await eventually(position,a,p => p.quantity === 8.75 && p.realizedPnl === 12.5 && p.lastPrice === 110);
const summary = await request('/portfolio/' + a.user_id + '/summary',a);
assert.equal(summary.realizedPnl,12.5);
const candles = '/market-data/candles/AAPL';
await request(candles+'?limit=0',a,undefined,400);
await request(candles+'/latest?interval=bad',a,undefined,400);
for (const interval of ['1m','5m','1h','1d']) {
  await eventually(candles+'?interval='+interval,a,v => v[0]?.close === 110 && v[0].volume >= 1.25);
  for (let i=0;i<2;i++) assert.equal((await request(candles+'/latest?interval='+interval,a)).close,110);
}
const empty = await post(b, {...buy,price:null,type:'MARKET',timeInForce:'IOC'});
await terminal(empty,b,'CANCELED');
assert.equal((await money(b)).USD.available,9862.5);
const maker = await post(a, {...sell, ticker:'MSFT', quantity:1});
await eventually('/quotes/MSFT',b,depth => depth.some(level => level.side === 'SELL' && level.price === 110));
assert.deepEqual(await request('/quotes/MSFT',a),[]);
const take = await post(b, {...buy, ticker:'MSFT', timeInForce:'IOC', type:'MARKET', price:null});
assert.equal((await terminal(take,b,'CANCELED')).filledQuantity,1);
await terminal(maker,a,'FILLED');
assert.equal((await money(b)).USD.reserved,0);
const day = await post(a, {...sell,ticker:'TSLA',timeInForce:'DAY'});
await cancel(day,a);
await terminal(day,a,'CANCELED');
assert.equal((await money(a)).TSLA.reserved,0);
const race = await Promise.all([1,2].map(async () => {
  const response = await fetch('http://127.0.0.1:' + (process.env.GATEWAY_PORT || 18080) + '/api/orders', {
    method:'POST', headers:{Authorization:'Bearer '+b.access_token,'Content-Type':'application/json'},
    body: JSON.stringify({...buy,ticker:'NVDA',quantity:60})
  });
  return {code:response.status, data:await response.json()};
}));
assert.deepEqual(race.map(x=>x.code).sort(), [202,409]);
const held = race.find(x=>x.code === 202).data;
await cancel(held,b);
await terminal(held,b,'CANCELED');
assert.equal((await money(b)).USD.reserved,0);
console.log('PASS quoted depth, market IOC partial, immediate cancel and concurrent reservations');
for (const user of [a,b]) {
  await request('/auth/logout',user,{},204);
  await request('/orders',user,undefined,401);
  await request('/auth/refresh',null,{refreshToken:user.refresh_token},401);
}
console.log('PASS journal, portfolio, candles, empty market and logout');
