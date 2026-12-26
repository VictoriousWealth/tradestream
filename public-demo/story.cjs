const fs = require('node:fs');
const order = (side,quantity,price,timeInForce) => JSON.stringify({
  userId:'$USER_ID',ticker:'AAPL',side,quantity,type:price?'LIMIT':'MARKET',price,timeInForce
});
const post = (...args) => 'POST /api/orders '+order(...args);
const balances = 'GET /api/orders/balances';
const portfolio = 'GET /api/portfolio/$USER_ID/';
const check = 'GET /api/orders/$ORDER_ID';
const retry = 'curl -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: apple" '+
  "--json '"+order('BUY',1,90,'GTC')+"' /api/orders";
const shots = [];
let chapter;
function show(id,text,options={}) {
  const {say=text,pause=.42,...action} = options;
  shots.push({id,chapter,purpose:text,visual:action.command || action.control || 'Sandbox',
    ...action,lines:[[id,text,pause,say]]});
}
function run(id,command,text,result,match,options={}) {
  const {resultSay,top, ...settings} = options;
  show(id,text,{command,pause:.32,...settings});
  show(id+'Result',result,{match,top,say:resultSay});
}

chapter = 'Meet the terminal';
show('start','What happens if we buy one Apple share, then sell it straight back?');
show('sandbox','This is TradeStream. Everything here is simulated in this tab.',
  {say:'This is Trade Stream. Everything here is simulated in this tab.'});
show('expand','Use the corner arrows to give the terminal more room.',{control:'expand'});
run('health','curl -i $BASE/actuator/health','Run the health check with dash i to see the headers.',
  'The status is up. We can start.','"UP"');
run('help','help','Type H E, then press Tab to complete help.',
  'Here are the shortcuts. Enter sends one command at a time.','Shift+Enter',{tab:'he'});
run('identity','whoami','Who am I? This command shows the current account.',
  'Our ID is demo. No password needed.','demo');
run('routes','routes','Routes groups the available requests by service.',
  'Click the instruments line to put it in the prompt.','orders-service',{top:true});
run('symbols','GET /api/orders/instruments','Check the path before pressing Enter.',
  'Six symbols. The first one is Apple.','"AAPL"',{pick:true});
run('funds',balances,'Before we trade, how much can we spend?',
  'We have $10,000 in cash and ten Apple shares.','10000',{top:true,
    resultSay:'We have ten thousand dollars in cash, and ten Apple shares.'});

chapter = 'Buy a share';
run('quotes','GET /api/quotes/AAPL','Get a quote for Apple. The last part is the ticker.',
  'Buyers bid $99. Sellers ask $101. Five shares on each side.','"price": 101',
  {resultSay:'Buyers bid ninety nine dollars. Sellers ask a hundred and one. Five shares on each side.'});
run('examples','examples','Instead of typing out an order, open examples.',
  'Pick the first POST. It fills in the details without sending them.','POST /api/orders',{top:true});
run('buy',post('BUY',1,101,'GTC'),'Buy one Apple share with a limit of $101. Press Enter.',
  '202 means accepted. Did the order actually fill?','202 Accepted',{pick:true,
    say:'Buy one Apple share with a limit of a hundred and one dollars. Press Enter.',
    resultSay:'Two oh two means accepted. Did the order actually fill?'});
run('test','expect 202','First, test the response code with expect 202.',
  'Pass. That checks acceptance, not execution.','PASS',{say:'First, test the response code with expect two oh two.'});
run('fill',check,'Use the order ID variable to look up the last accepted order.',
  'There it is. Filled, with one bought and zero left.','"status": "FILLED"');
run('holding',portfolio+'positions/AAPL','Use your user ID and the ticker to check just this position.',
  'Eleven shares now. The average cost includes the ten we started with.','"quantity": 11');

chapter = 'Sell and reconcile';
run('sell',post('SELL',1,undefined,'IOC'),'Sell one at market. Leave out the price. Use immediate or cancel.',
  'One sold. To see what we got for it, check the transactions.','"filledQuantity": 1');
run('ledger','GET /api/transactions/$USER_ID','Transactions show trades that actually happened.',
  'Newest first. We sold at $99 after buying at $101.','"price": 99',
  {top:true,resultSay:'Newest first. We sold at ninety nine dollars, after buying at a hundred and one.'});
run('cash',balances,'So did we break even? Check the cash again.',
  'Ten shares as before, but cash is down two dollars.','9998',{top:true});
run('positions',portfolio+'positions','Drop the ticker from the path to see all six positions.',
  'Apple is marked at the last trade. The other stocks are unchanged.','"lastPrice": 99',{top:true});
run('summary',portfolio+'summary','The portfolio summary adds up the holdings, not the cash.',
  'Realised is the loss on the sale. Unrealised is on shares we still own.','5990');

chapter = 'Orders that wait';
run('rest',post('BUY',1,90,'GTC'),'What if we only offer $90? Leave it good till cancelled.',
  'New means the order is open. Nobody sells at that price here.','"status": "NEW"',
  {say:'What if we only offer ninety dollars? Leave it good till cancelled.'});
run('hold',balances,'See how that affects our spending power.',
  'Ninety dollars are reserved, not spent.','"reserved": 90',{top:true});
run('cancel','POST /api/orders/$ORDER_ID/cancel','Cancel the open order using its ID.',
  'Cancelled. No shares changed hands.','"status": "CANCELED"');
run('release',balances,'Check that the hold is gone.',
  'All $9,998 are available again.','9998',{top:true,resultSay:'All nine thousand, nine hundred and ninety eight dollars are available again.'});

chapter = 'The five-share limit';
run('fok',post('BUY',6,101,'FOK'),'Try six shares. Fill or kill requires all six at once.',
  'Rejected. Only five are available per request.','"status": "REJECTED"');
run('ioc',post('BUY',6,101,'IOC'),'Change just the policy to immediate or cancel.',
  'Five filled. Cancelled refers to the one we could not buy.','"filledQuantity": 5');
run('partial',post('SELL',6,99,'GTC'),'Now offer six back at the bid, good till cancelled.',
  'Five sold. Partially filled means one is still for sale.','PARTIALLY_FILLED');
run('inventory',balances,'This time the hold is on shares, not dollars.',
  'Nine available and one reserved. Together that makes ten.','"reserved": 1',{top:true});
run('remainder','POST /api/orders/$ORDER_ID/cancel','Cancel just the outstanding share.',
  'The five completed sales stay on the order.','"filledQuantity": 5');
run('oversell',post('SELL',11,99,'GTC'),'Can we sell eleven when we only own ten?',
  'No. The balance check stops us before another order is created.','409 Conflict');

chapter = 'Test and retry';
run('unauth','curl /api/orders','Switch to curl, without an authorisation header.',
  'Unauthorised. Unlike the shortcuts, curl needs an explicit token.','401 Unauthorized');
run('auth','curl -i\n-H "Authorization: Bearer $TOKEN" $BASE/api/orders',
  'Use Shift and Enter for a new line. Add the demo token as shown.',
  'Our orders appear newest first, even the ones we cancelled.','"id": "ord-6"',{top:true,multiline:true});
run('key',retry,'Give this low bid a unique key so we can safely retry it.',
  'Order seven is open. Imagine we missed that response.','"id": "ord-7"');
run('again',retry,'Resend the identical request with the same key.',
  'Still order seven. The retry did not create another order.','"id": "ord-7"');
run('conflict',retry.replace('"price":90','"price":91'),'What if we change the price but reuse the key?',
  'Conflict. A different order needs a fresh key.','409 Conflict');
run('tidy','POST /api/orders/$ORDER_ID/cancel','Cancel order seven to release its hold.',
  'Cancelled. Let us check the cost of the entire session.','"status": "CANCELED"');
run('final',balances,'We bought and sold six shares in total, two dollars apart.',
  'That cost twelve dollars. Ten shares remain, with nothing reserved.','9988',{top:true});

chapter = 'Practise and reset';
run('history','history','History lists the commands you can recall.',
  'Requests with authorisation headers are left out.','history');
show('up','Press Up to recall a command, and Down to return to your draft.',{control:'arrows'});
show('escape','Escape or Control C discards an unfinished command.',{control:'escape'});
run('clear','clear','Clear the screen with clear, or use Control L.',
  'That only clears the display. The account is still here.',null);
run('guide','demo','For guided practice, type demo.',
  'This tour uses a separate account. Step through the trade.','Read the market');
show('walk','Go back to review a step, or continue to the last page.',{control:'walk'});
show('try','Try in terminal brings the order back for editing.',{control:'try'});
show('reset','Reload the page for a fresh account. Now try your own price.',{control:'reload',pause:1.2});

module.exports = {fps:25,voice:'bf_emma',speed:.97,shots};
if (require.main === module) {
  fs.mkdirSync('public-demo/takes/narrated',{recursive:true});
  fs.writeFileSync('public-demo/takes/narrated/story.json',JSON.stringify(module.exports,null,2));
}
