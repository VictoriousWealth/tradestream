const el = id => document.getElementById(id);
const ticket = el('ticket');
const money = n => n.toLocaleString('en-US', { style:'currency', currency:'USD' });
let user, busy = false, pending, previousOrders, cancelling;
const notice = text => { el('notice').textContent = text; };
async function api(path, body, key) {
  const res = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET', body: JSON.stringify(body),
    headers: {'Content-Type':'application/json', ...(user && {Authorization:'Bearer ' + user.access_token}),
      ...(key && {'Idempotency-Key':key})}, signal: AbortSignal.timeout(10000)
  });
  if (!res.ok) {
    if (res.status === 401 && user) signOut();
    const error = await res.json().catch(() => ({}));
    throw Error(error.message || ('Request failed: ' + res.status));
  }
  if (res.headers.get('content-type')?.includes('json')) return res.json();
}
function signOut() {
  user = pending = previousOrders = cancelling = undefined;
  el('desk').hidden = el('exit').hidden = true;
  el('login').hidden = false;
  for (const id of ['positions','orders','fills','totals','quote']) el(id).replaceChildren();
}
function table(id, columns, rows) {
  const t = el(id);
  t.replaceChildren();
  for (const field of columns) {
    const th = document.createElement('th');
    th.textContent = field;
    (t.rows[0] || t.insertRow()).append(th);
  }
  for (const values of rows) {
    const row = t.insertRow();
    for (const value of values) row.insertCell().append(value ?? '-');
  }
}
function cancel(o) {
  if (!['NEW','PARTIALLY_FILLED'].includes(o.status)) return '';
  const button = document.createElement('button');
  button.textContent = 'Cancel';
  button.onclick = async () => {
    button.disabled = true;
    try {
      await api('orders/' + o.id + '/cancel', {});
      cancelling = o.id;
      notice('Cancellation requested');
      await refresh();
    }
    catch (err) { notice(err.message); button.disabled = false; }
  };
  return button;
}
async function refresh() {
  if (!user || busy) return;
  busy = true;
  const current = user;
  const symbol = ticket.elements.ticker.value;
  try {
    const [balances, positions, orders, fills, quotes] = await Promise.all([
      'orders/balances', 'portfolio/' + user.user_id + '/positions', 'orders',
      'transactions/' + user.user_id, 'quotes/' + symbol
    ].map(path => api(path)));
    if (user !== current || symbol !== ticket.elements.ticker.value) return;
    const cash = balances.find(b => b.asset === 'USD');
    const pnl = positions.reduce((sum,p) => sum + p.realizedPnl + p.unrealizedPnl,0);
    el('totals').textContent = 'Available ' + money(cash.available) + ' / Held ' + money(cash.reserved) + ' / P&L ' + money(pnl);
    const best = side => quotes.find(q => q.side === side)?.price ?? 'none';
    el('quote').textContent = 'Bid ' + best('BUY') + ' / Ask ' + best('SELL');
    table('positions',['Symbol','Shares','Last','Value','Realized','Open P&L'],
      positions.map(p => [p.ticker,p.quantity,money(p.lastPrice),money(p.marketValue),money(p.realizedPnl),money(p.unrealizedPnl)]));
    const nextOrders = JSON.stringify(orders);
    if (previousOrders !== nextOrders) {
      table('orders',['Symbol','Side','Limit','Filled','Size','Status',''],
        orders.map(o => [o.ticker,o.side,o.price == null ? 'Market' : money(o.price),
          o.filledQuantity,o.quantity,o.status,cancel(o)]));
      previousOrders = nextOrders;
    }
    const final = orders.find(o => o.id === cancelling);
    if (final && ['CANCELED','FILLED','EXPIRED','REJECTED'].includes(final.status)) {
      notice(final.ticker + ' order: ' + final.status);
      cancelling = undefined;
    }
    table('fills',['Time','Symbol','Side','Shares','Price'],fills.content.map(t =>
      [new Date(t.executedAt).toLocaleTimeString(),t.ticker,t.side,t.quantity,money(t.price)]));
  } catch (err) { notice(err.message); } finally { busy = false; }
}
el('login').onsubmit = async event => {
  event.preventDefault();
  const creds = Object.fromEntries(new FormData(event.target));
  try {
    if (event.submitter.value === 'new') await api('users/register', creds);
    user = await api('auth/login', creds);
    const symbols = await api('orders/instruments');
    ticket.elements.ticker.replaceChildren(...symbols.map(s => new Option(s,s)));
    el('login').reset();
    el('login').hidden = true;
    el('desk').hidden = el('exit').hidden = false;
    notice('Signed in as ' + creds.username);
    await refresh();
  } catch (err) { signOut(); notice(err.message); }
};
el('exit').onclick = async () => {
  try { await api('auth/logout',{}); signOut(); notice('Signed out'); }
  catch (err) { notice(err.message); }
};
ticket.elements.type.onchange = () => { ticket.elements.price.disabled = ticket.elements.type.value === 'MARKET'; };
ticket.elements.ticker.onchange = () => { el('quote').textContent = ''; refresh(); };
ticket.onsubmit = async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(ticket));
  const button = ticket.querySelector('button');
  data.userId = user.user_id;
  const fingerprint = JSON.stringify(data);
  if (pending?.fingerprint !== fingerprint) pending = {fingerprint,key:crypto.randomUUID()};
  button.disabled = true;
  try {
    await api('orders',data,pending.key);
    pending = undefined;
    notice('Order accepted');
    await refresh();
  } catch (err) { notice(err.message); } finally { button.disabled = false; }
};
setInterval(refresh, 3000);
