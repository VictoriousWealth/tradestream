// Browser ES module. Never execute input or follow redirects.
function words(line) {
  const result = [];
  let word = '', quote = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && quote !== "'") {
      if (++i === line.length) throw Error('Incomplete escape.');
      if (line[i] !== '\n') word += line[i];
    } else if (quote) {
      if (ch === quote) quote = '';
      else word += ch;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (/\s/.test(ch)) {
      if (word) result.push(word);
      word = '';
    } else word += ch;
  }
  if (quote) throw Error('Unclosed quote.');
  if (word) result.push(word);
  return result;
}

export function request(line, origin, session = {}) {
  // Keep raw shorthand JSON intact (quotes, escapes and apostrophes included).
  const post = /^POST\s+(\S+)\s+(\{[\s\S]*)$/i.exec(line);
  const [command, ...args] = post ? ['POST', post[1]] : words(line);
  const curl = command?.toLowerCase() === 'curl';
  let method = curl ? undefined : command?.toUpperCase();
  let target, body = post?.[2], include = false;
  const headers = new Headers();
  const next = () => {
    if (!args.length) throw Error('Missing flag value.');
    return args.shift();
  };
  while (args.length) {
    const flag = next();
    if (flag === '-X' || flag === '--request') method = next().toUpperCase();
    else if (/^-X(GET|POST)$/i.test(flag)) method = flag.slice(2).toUpperCase();
    else if (flag === '--include' || /^-[isS]+$/.test(flag)) include ||= flag.includes('i');
    else if (flag === '-H' || flag === '--header') {
      const header = next();
      const split = header.indexOf(':');
      const name = header.slice(0, split).trim().toLowerCase();
      if (split < 1 || !['content-type','accept','authorization','idempotency-key'].includes(name))
        throw Error('Allowed headers: Content-Type, Accept, Authorization, Idempotency-Key.');
      headers.set(name, header.slice(split + 1).trim());
    } else if (['-d','--data','--data-raw','--json'].includes(flag)) {
      if (body !== undefined) throw Error('Only one request body is supported.');
      body = next();
    } else if (!flag.startsWith('-') && !target) target = flag;
    else throw Error('Unexpected argument. Type help for supported syntax.');
  }
  method ??= body === undefined ? 'GET' : 'POST';
  if (!['GET','POST'].includes(method) || !target || (method === 'GET' && body !== undefined))
    throw Error('Use GET /path or POST /path with an optional JSON body.');

  function expand(value) {
    return value.replace(/\$(BASE|USER_ID|ORDER_ID)\b|\$\{(BASE|USER_ID|ORDER_ID)\}/g, (_, plain, braced) => {
      const key = plain || braced;
      const resolved = {BASE:origin, USER_ID:session.user_id, ORDER_ID:session.orderId}[key];
      if (!resolved) throw Error('$' + key + ' is not set.');
      return resolved;
    });
  }
  const url = new URL(expand(target), origin);
  if (url.origin !== origin || url.username || url.password || url.hash ||
      !(url.pathname === '/actuator/health' || url.pathname.startsWith('/api/')))
    throw Error('Use this gateway only: /actuator/health or /api/...');
  const auth = /^\/api\/(auth\/(login|refresh)|users\/register)$/.test(url.pathname);
  if (headers.has('Authorization')) {
    if (/^Bearer \$(TOKEN|\{TOKEN\})$/i.test(headers.get('Authorization'))) {
      if (!session.access_token) throw Error('Sign in to set $TOKEN.');
      headers.set('Authorization', 'Bearer ' + session.access_token);
    }
  } else if (!curl && session.access_token && !auth && url.pathname.startsWith('/api/')) {
    headers.set('Authorization', 'Bearer ' + session.access_token);
  }
  if (body !== undefined) {
    if (!auth) body = expand(body);
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  }
  return {url, include, options:{method, headers, body, redirect:'error', credentials:'omit', cache:'no-store'}};
}

// Allow only the order schema for writes. Never store expanded session values.
export function recallable(line) {
  if (/^POST \/api\/orders\/\$ORDER_ID\/cancel$/i.test(line)) return true;
  const order = /^POST \/api\/orders (\{.*\})$/i.exec(line);
  if (order) {
    try {
      const fields = JSON.parse(order[1]);
      return Object.entries(fields).every(([key,value]) => {
        if (key === 'userId') return value === '$USER_ID';
        if (['quantity','price'].includes(key)) return Number.isFinite(value);
        if (key === 'ticker') return typeof value === 'string' && /^[A-Z]{1,5}$/.test(value);
        return ['side','type','timeInForce'].includes(key) &&
          ['BUY','SELL','MARKET','LIMIT','GTC','FOK','IOC','DAY'].includes(value);
      }) && !/password|token|secret|authorization/i.test(line);
    } catch { return false; }
  }
  return /^(help|routes|clear|history|whoami|examples|logout|refresh|expect \d{3}|(?:GET|curl(?: -[isS]+)?) [a-z0-9./:$\-_]+)$/i.test(line)
    && !/token|password|bearer|@/i.test(line);
}

export function formatBody(text) {
  if (!text) return '';
  try {
    return JSON.stringify(JSON.parse(text), (key, value) =>
      /password|token|secret|authorization/i.test(key) ? '[redacted]' : value, 2);
  } catch {
    return text;
  }
}
