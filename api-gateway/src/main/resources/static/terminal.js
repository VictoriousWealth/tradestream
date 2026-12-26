import {request, recallable, formatBody} from './request.js';

const el = id => document.getElementById(id);
const line = el('line'), secret = el('secret'), screen = el('screen'), log = el('log');
// Only the separately built public site opts into the in-tab simulator.
const demo = document.body.hasAttribute('data-sandbox') ? await import('./demo.js') : null;
const commands = ['help','routes','examples',...(demo ? ['demo'] : ['login','register','refresh','logout']),'whoami',
  'history','clear','expect','GET','POST','curl'];
const services = [
  ['api-gateway', 'GET /actuator/health'],
  ...(demo ? [] : [
    ['user-registration', 'POST /api/users/register'],
    ['auth-service', 'POST /api/auth/login', 'POST /api/auth/refresh', 'POST /api/auth/logout']
  ]),
  ['orders-service', 'GET /api/orders/instruments', 'GET /api/orders/balances', 'GET /api/orders',
    'POST /api/orders', 'GET /api/orders/$ORDER_ID', 'POST /api/orders/$ORDER_ID/cancel'],
  ['matching-engine', 'GET /api/quotes/AAPL'],
  ['portfolio-service', 'GET /api/portfolio/$USER_ID/summary', 'GET /api/portfolio/$USER_ID/positions'],
  ['transaction-processor', 'GET /api/transactions/$USER_ID'],
  ...(demo ? [] : [['market-data-consumer', 'GET /api/market-data/candles/AAPL?interval=1m&limit=5']])
];
const routes = services.flatMap(([, ...paths]) => paths);
const examples = [
  'curl -i $BASE/actuator/health',
  'expect 200',
  'curl /api/orders',
  'expect 401',
  'register demo_user',
  'login demo_user',
  'curl -H "Authorization: Bearer $TOKEN" $BASE/api/orders/balances',
  'GET /api/portfolio/$USER_ID/summary',
  'POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"BUY","quantity":1,"type":"LIMIT","price":90,"timeInForce":"GTC"}',
  'expect 202',
  'GET /api/orders/$ORDER_ID',
  'POST /api/orders/$ORDER_ID/cancel',
  'logout'
];
const help = `routes / examples    Show endpoints or a sample workflow
login NAME           Prompt for a password and store a session in this tab
register NAME        Create a paper account, then use login
whoami / refresh     Inspect or renew your session
logout               Revoke all sessions for this account
GET /path            Request with session auth if signed in
POST /path {json}    Submit JSON with session auth if signed in
curl [flags] URL     Explicit auth only. -i -s -S -X -H -d --json --data-raw
expect CODE          Check the last HTTP status, e.g. expect 200
history / clear      Show safe history or clear scrollback
Tab / Up / Down      Complete or recall commands
Ctrl+C / Escape      Cancel input or stop waiting (writes may still complete)
Shift+Enter          New line. Enter runs a single request.

$BASE = this gateway. $USER_ID and Bearer $TOKEN use your login.
$ORDER_ID = last accepted order in this tab. 202 does not mean filled.
Use login instead of pasting secrets. No pipes, scripts or OS commands.`;

let session = demo?.session ?? {}, challenge, controller, lastStatus;
const history = [];
let cursor = 0, draft = '';

function part(text, style = '') {
  const span = document.createElement('span');
  span.className = style;
  span.textContent = text;
  return span;
}

function banner() {
  // Five-column pixel glyphs keep the wordmark sharp at any terminal width.
  const glyphs = {
    T:[31,4,4,4,4,4,4], R:[30,17,17,30,20,18,17], A:[14,17,17,31,17,17,17],
    D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], S:[15,16,16,14,1,1,30],
    M:[17,27,21,21,17,17,17]
  };
  let d = '';
  [...'TRADESTREAM'].forEach((char, i) => glyphs[char].forEach((row,y) => {
    for (let x = 0; x < 5; x++) if (row & (16 >> x)) d += 'M'+(i*60+x*10)+' '+(y*10)+'h10v9h-10Z';
  }));
  const path = document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d', d);
  path.setAttribute('fill','currentColor');
  el('banner').setAttribute('viewBox','0 0 650 70');
  el('banner').append(path);
}

function prompt() {
  return [part((session.name || 'guest') + '@tradestream','identity'),part(':~','path'),part('$')];
}

function resize() {
  line.style.height = 'auto';
  if (!line.hidden) line.style.height = Math.min(line.scrollHeight, screen.clientHeight * .5) + 'px';
}

function ready() {
  line.hidden = !!challenge;
  secret.hidden = !challenge;
  el('prompt').replaceChildren(...(challenge ? [part('Password:', 'identity')] : prompt()));
  line.readOnly = secret.readOnly = !!controller;
  if (!controller) (challenge ? secret : line).focus({preventScroll:true});
  resize();
  screen.scrollTop = screen.scrollHeight;
}

function output(entry, value, style = '') {
  const div = document.createElement('div');
  div.className = 'output ' + style;
  div.append(value);
  entry.append(div);
  return div;
}

function suggest(value) {
  if (controller || challenge) return;
  line.value = value;
  ready();
  line.setSelectionRange(value.length, value.length);
}

function choice(entry, value) {
  const button = document.createElement('button');
  button.textContent = value;
  button.className = 'path';
  button.onclick = () => suggest(value);
  output(entry, button);
}

function gateway(ok) {
  if (demo) return;
  el('status').textContent = ok ? 'Connected' : 'Unavailable';
  el('status').className = ok ? 'ok' : 'error';
}

function clear() {
  log.replaceChildren();
  el('intro').hidden = true;
}

async function send(entry, req, name) {
  const {url, options, include} = req;
  const path = url.pathname;
  const health = path === '/actuator/health';
  lastStatus = undefined;
  controller = new AbortController();
  options.signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]);
  el('timing').textContent = 'Request pending';
  ready();
  const start = performance.now();
  let response, text;
  try {
    response = demo ? demo.send(url,options) : await fetch(url, options);
    text = await response.text();
  } catch (error) {
    if (health) gateway(false);
    el('timing').textContent = 'No response';
    const message = error.name === 'AbortError' ? 'Interrupted' :
      error.name === 'TimeoutError' ? 'Timed out' : 'Unable to reach gateway';
    throw Error(message + (options.method === 'POST' ? '. Check state before retrying a write.' : '.'));
  }
  const ms = Math.round(performance.now() - start);
  lastStatus = response.status;
  if (health) gateway(response.ok);
  el('timing').textContent = lastStatus + ' / ' + ms + ' ms';
  const status = output(entry, part(lastStatus + ' ' + response.statusText, response.ok ? 'ok' : 'error'));
  status.append(part('   ' + options.method + ' ' + path + '   ' + ms + ' ms', 'meta'));
  if (include) {
    const lines = [];
    response.headers.forEach((value, key) => {
      if (!/auth|token|cookie|secret/i.test(key)) lines.push(key + ': ' + value);
    });
    output(entry, lines.join('\n'), 'meta');
  }
  const identity = ['/api/auth/login','/api/auth/refresh'].includes(path);
  if (response.ok && identity) {
    const data = JSON.parse(text);
    if (!data.access_token || !data.user_id) throw Error('Unexpected session response.');
    if (session.user_id && data.user_id !== session.user_id) {
      clear();
      log.append(entry);
    }
    session = {...data, name:name || (path.endsWith('refresh') ? session.name : 'user'),
      orderId:session.user_id === data.user_id ? session.orderId : undefined};
    output(entry,'Session ready. $USER_ID and $TOKEN set.', 'ok');
  }
  if (response.ok && path === '/api/auth/logout') {
    session = {};
    history.length = cursor = 0;
    clear();
    log.append(entry);
    output(entry,'Signed out.', 'ok');
  }
  if (path === '/api/orders' && options.method === 'POST' && lastStatus === 202) {
    session.orderId = JSON.parse(text).id;
    output(entry, 'Accepted, not necessarily filled. Check GET /api/orders/$ORDER_ID.', 'meta');
  }
  if (text) {
    const body = formatBody(text);
    const div = output(entry, '');
    for (const token of body.split(/("(?:[^"\\]|\\.)*"(?=:))/g))
      div.append(token.endsWith('"') && token.startsWith('"') ? part(token,'key') : token);
  }
  if (!demo && lastStatus === 401) output(entry,'Check credentials or use login NAME. curl requires explicit auth.', 'meta');
  if (options.method === 'POST' && !response.ok && path === '/api/orders')
    output(entry,'$ORDER_ID has not changed.', 'meta');
}

function execute(entry, raw) {
  const [cmd, arg, ...extra] = raw.split(/\s+/);
  const api = value => request(value, location.origin, session);
  if (demo && ['register','login','refresh','logout'].includes(cmd.toLowerCase()))
    return output(entry,'No credentials needed. This guest sandbox resets on reload.', 'meta');
  if (challenge) {
    const {action, username} = challenge;
    challenge = undefined;
    const req = api('POST /api/' + (action === 'login' ? 'auth/login' : 'users/register'));
    req.options.headers.set('Content-Type','application/json');
    req.options.body = JSON.stringify({username, password:raw});
    return send(entry, req, username);
  }
  switch (cmd.toLowerCase()) {
    case 'demo':
      if (demo) return demo.showDemo(suggest);
      return output(entry,'Use examples for a sample workflow.');
    case 'help': return output(entry,demo?.help ?? help);
    case 'examples':
      output(entry,'Click a line to edit it. Run one at a time. Orders use simulated funds.');
      return (demo?.examples ?? examples).forEach(value => choice(entry,value));
    case 'routes':
      for (const [service,...paths] of services) {
        output(entry,service,'ok');
        paths.forEach(value => choice(entry,value));
      }
      return;
    case 'history': return output(entry, history.join('\n'));
    case 'clear': return clear();
    case 'whoami': return output(entry,session.user_id || 'Guest. Use login NAME.');
    case 'register':
    case 'login':
      if (!arg || extra.length) throw Error('Usage: ' + cmd + ' NAME (password prompted separately)');
      challenge = {action:cmd.toLowerCase(), username:arg};
      return;
    case 'refresh':
      if (!session.refresh_token) throw Error('Use login NAME first.');
      return send(entry, api('POST /api/auth/refresh ' + JSON.stringify({refreshToken:session.refresh_token})));
    case 'logout':
      if (!session.access_token) throw Error('Not signed in.');
      return send(entry, api('POST /api/auth/logout'));
    case 'expect':
      if (!/^\d{3}$/.test(arg) || extra.length) throw Error('Usage: expect 200');
      if (!lastStatus) throw Error('Run a request first.');
      const pass = lastStatus === Number(arg);
      return output(entry,(pass ? 'PASS' : 'FAIL') + '  expected ' + arg + ', received ' + lastStatus,pass ? 'ok' : 'error');
    case 'curl':
    case 'get':
    case 'post':
      return send(entry, api(raw));
    default: throw Error('Unknown command. Type help to see the available commands.');
  }
}

async function run() {
  if (controller) return;
  const raw = challenge ? secret.value : line.value.trim();
  if (!raw) return;
  const remember = !challenge && recallable(raw);
  const entry = document.createElement('div');
  entry.className = 'entry';
  if (challenge) entry.append('Password: [hidden]');
  else if (/^(login|register) \S+$/i.test(raw)) entry.append(...prompt(), ' ', raw.split(' ')[0], ' [username]');
  else entry.append(...prompt(), ' ', remember ? raw : '[input hidden]');
  log.append(entry);
  if (log.children.length > 100) log.firstChild.remove();
  if (remember && history.at(-1) !== raw) history.push(raw);
  if (history.length > 100) history.shift();
  cursor = history.length;
  draft = line.value = secret.value = '';
  try {
    await execute(entry, raw);
  } catch (error) {
    output(entry, error instanceof TypeError ? 'Invalid request URL or header.' : error.message, 'error');
  } finally {
    controller = undefined;
    ready();
  }
}

function recall(direction) {
  if (cursor === history.length) draft = line.value;
  cursor = Math.max(0, Math.min(cursor + direction,history.length));
  suggest(history[cursor] ?? draft);
}

function complete() {
  if (controller || challenge) return;
  const prefix = line.value.toLowerCase();
  const candidates = prefix.includes(' ') ? routes : commands;
  const matches = candidates.filter(value => value.toLowerCase().startsWith(prefix));
  if (matches.length === 1) suggest(matches[0] + (candidates === commands ? ' ' : ''));
  else if (matches.length) output(log,matches.join('  '),'meta');
  ready();
}

line.placeholder = ' ';
line.addEventListener('input',resize);
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  run();
};
document.addEventListener('keydown',event => {
  if (event.isComposing || event.target !== line && event.target !== secret) return;
  if (event.key === 'Escape' || event.ctrlKey && event.key === 'c' &&
      !window.getSelection().toString() && event.target.selectionStart === event.target.selectionEnd) {
    controller?.abort();
    challenge = undefined;
    secret.value = line.value = '';
    ready();
  } else if (event.ctrlKey && event.key === 'l' && !controller) {
    clear();
    ready();
  } else if (event.key === 'Enter' && !event.shiftKey) run();
  else if (challenge || controller) return;
  else if (event.key === 'Tab' && !event.shiftKey && line.value) complete();
  else if (event.key === 'ArrowUp' && !line.value.includes('\n')) recall(-1);
  else if (event.key === 'ArrowDown' && !line.value.includes('\n')) recall(1);
  else return;
  event.preventDefault();
});
screen.onclick = event => {
  if (!event.target.closest('button,textarea,input') && !window.getSelection().toString())
    (challenge ? secret : line).focus({preventScroll:true});
};
for (const button of document.querySelectorAll('[data-line]')) button.onclick = () => {
  suggest(button.dataset.line);
  if (!challenge && button.dataset.line !== 'login ') run();
};
el('complete').onclick = complete;
el('previous').onclick = () => recall(-1);
el('clear').onclick = () => { if (!controller) clear(); ready(); };
el('expand').onclick = () => {
  el('expand').setAttribute('aria-pressed',document.body.classList.toggle('expanded'));
  ready();
};
if (demo) el('demo').onclick = () => demo.showDemo(suggest);
el('host').textContent = demo ? 'tradestream  /  sandbox' : location.host + '  /  gateway';
banner();
line.value = 'curl /actuator/health';
run();
