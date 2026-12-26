const symbols = ['AAPL','AMZN','GOOG','MSFT','NVDA','TSLA'];
const round = n => Math.round(n * 1e8) / 1e8;
const reply = (data,status=200) => Response.json(data,{status,statusText:{
  200:'OK',202:'Accepted',400:'Bad Request',401:'Unauthorized',403:'Forbidden',
  404:'Not Found',409:'Conflict'
}[status]});
const error = (message,status=400) => reply({message},status);
const priceFor = side => side === 'BUY' ? 101 : 99;
const quotes = [{side:'BUY',price:99,quantity:5},{side:'SELL',price:101,quantity:5}];

export function createSandbox() {
  const session = {user_id:'demo',name:'demo',access_token:'sandbox'};
  const orders = [], trades = [], keys = new Map();
  let cash = 10000;
  const positions = symbols.map(ticker => ({ticker,quantity:10,avgCost:100,lastPrice:100,realizedPnl:0}));

  function balances() {
    const assets = [{asset:'USD',available:cash}, ...positions.map(p => ({asset:p.ticker,available:p.quantity}))];
    for (const a of assets) {
      let reserved = 0;
      for (const o of orders) {
        if (!['NEW','PARTIALLY_FILLED'].includes(o.status)) continue;
        if (a.asset === 'USD' && o.side === 'BUY') reserved += o.price * o.remainingQuantity;
        if (a.asset === o.ticker && o.side === 'SELL') reserved += o.remainingQuantity;
      }
      a.reserved = round(reserved);
      a.available = round(a.available - reserved);
    }
    return assets;
  }

  function place(body,key) {
    let data;
    try { data = JSON.parse(body); } catch { return error('Expected a JSON order. Try examples.'); }
    if (!data || data.userId !== session.user_id) return error('Use "$USER_ID" for this demo account.',403);
    if (key && keys.has(key)) {
      const old = keys.get(key);
      return old.body === body ? reply(old.order,202) : error('Idempotency key already used.',409);
    }
    const {ticker,quantity,price,side,type,timeInForce} = data;
    const p = positions.find(item => item.ticker === ticker);
    const market = type === 'MARKET', buy = side === 'BUY';
    if (!p || !['BUY','SELL'].includes(side) || !['MARKET','LIMIT'].includes(type) ||
        !['GTC','IOC','FOK'].includes(timeInForce)) return error('Use a listed ticker, BUY/SELL, LIMIT/MARKET and GTC/IOC/FOK.');
    if (!(typeof quantity === 'number' && quantity > 0 && quantity < 1000000 && Number(quantity.toFixed(6)) === quantity))
      return error('Use a positive numeric quantity with at most six decimal places.');
    if (market ? price != null : !(typeof price === 'number' && price >= .01 && price <= 1000 && Number(price.toFixed(2)) === price))
      return error('Use a limit from $0.01 to $1,000, or omit price for MARKET.');
    const asset = balances().find(a => a.asset === (buy ? 'USD' : ticker));
    if (round(quantity * (buy ? market ? 1000 : price : 1)) > asset.available)
      return error('Insufficient available balance.',409);
    const fillPrice = priceFor(side);
    const crosses = market || (buy ? price >= fillPrice : price <= fillPrice);
    const reject = timeInForce === 'FOK' && (!crosses || quantity > 5);
    const filled = crosses && !reject ? Math.min(5,quantity) : 0;
    const remaining = round(quantity - filled);
    const status = reject ? 'REJECTED' : !remaining ? 'FILLED' : market || timeInForce === 'IOC' ?
      'CANCELED' : filled ? 'PARTIALLY_FILLED' : 'NEW';
    const order = {id:'ord-' + (orders.length + 1),ticker,side,type,timeInForce,quantity,price,
      status,filledQuantity:filled,remainingQuantity:remaining};
    orders.unshift(order);
    if (key) keys.set(key,{order,body});
    if (filled) {
      cash = round(cash + (buy ? -1 : 1) * fillPrice * filled);
      if (buy) p.avgCost = (p.avgCost * p.quantity + filled * fillPrice) / (p.quantity + filled);
      else p.realizedPnl = round(p.realizedPnl + filled * (fillPrice - p.avgCost));
      p.quantity = round(p.quantity + (buy ? filled : -filled));
      if (!p.quantity) p.avgCost = 0;
      p.lastPrice = fillPrice;
      trades.unshift({orderId:order.id,tradeId:'fill-' + (trades.length + 1),ticker,side,quantity:filled,
        price:fillPrice,executedAt:new Date().toISOString()});
    }
    return reply(order,202);
  }

  function send(url,options) {
    const path = url.pathname;
    if (path === '/actuator/health') return reply({status:'UP',mode:'browser sandbox'});
    if (path.startsWith('/api/auth/') || path === '/api/users/register') return error('No credentials needed. This is a sandbox.',403);
    if (options.headers.get('authorization') !== 'Bearer sandbox') return error('Use GET or curl with Bearer $TOKEN.',401);
    const [, ,resource,id,action,symbol] = path.split('/');
    const order = orders.find(o => o.id === id);
    if (options.method === 'POST') {
      if (path === '/api/orders') return place(options.body,options.headers.get('Idempotency-Key'));
      if (order && path === '/api/orders/' + id + '/cancel') {
        if (!['NEW','PARTIALLY_FILLED'].includes(order.status)) return error('Order is already closed.',409);
        order.status = 'CANCELED';
        return reply(order,202);
      }
      return error('Unsupported sandbox route. Type routes.',404);
    }
    if (path === '/api/orders/instruments') return reply(symbols);
    if (path === '/api/orders/balances') return reply(balances());
    if (path === '/api/orders') return reply(orders.slice(0,100));
    if (order && path === '/api/orders/' + id) return reply(order);
    if (resource === 'quotes' && symbols.includes(id)) return reply(quotes);
    if (path === '/api/transactions/demo') return reply({content:trades});
    if (resource === 'portfolio' && id === 'demo') {
      const holdings = positions.map(p => ({...p,avgCost:round(p.avgCost),marketValue:round(p.quantity*p.lastPrice),
        unrealizedPnl:round(p.quantity*(p.lastPrice-p.avgCost))}));
      if (action === 'positions') {
        if (!symbol) return reply(holdings);
        const position = holdings.find(p => p.ticker === symbol);
        if (position) return reply(position);
      }
      if (action === 'summary') {
        const total = key => round(holdings.reduce((sum,p) => sum+p[key],0));
        return reply({marketValue:total('marketValue'),realizedPnl:total('realizedPnl'),unrealizedPnl:total('unrealizedPnl')});
      }
    }
    return error('Not available in this sandbox. Type routes for supported requests.',404);
  }
  return {session,send};
}
