import {createSandbox} from './sandbox.js';
import {request} from './request.js';

export const {send,session} = createSandbox();
const buy = 'POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"BUY","quantity":1,"type":"LIMIT","price":101,"timeInForce":"GTC"}';
export const examples = [
  'GET /api/quotes/AAPL',buy,'expect 202','GET /api/orders/$ORDER_ID','GET /api/transactions/$USER_ID',
  'GET /api/portfolio/$USER_ID/positions/AAPL','GET /api/orders/balances',
  buy.replace('"price":101','"price":90'),'POST /api/orders/$ORDER_ID/cancel'
];
export const help = `demo                 Open a guided trade
routes / examples    Pick an endpoint or editable command
GET /path            Read the simulated API
POST /path {json}    Place or cancel an order
curl -i /path        Explicit auth: -H "Authorization: Bearer $TOKEN"
expect CODE          Check the last status
whoami               Show your temporary demo ID
history / clear      Show history or clear output
Tab / Up / Down      Complete or recall commands
Shift+Enter          Insert a new line

$USER_ID is demo. $ORDER_ID is your most recent accepted order.
Each symbol has five shares per request at a $99 bid and $101 ask.
Use LIMIT or MARKET with GTC, IOC or FOK. Reload to reset.
Simulated in this tab only. No real credentials, funds or server calls.`;

const steps = [
  ['Read the market','The bid is what buyers will pay. The ask is what sellers want. AAPL has five simulated shares available at $101.',examples[0]],
  ['Buy one share','A limit of $101 meets the ask. The order is accepted (202). Check the order itself to learn whether it filled.',buy],
  ['Check the fill','The matching price was $101. One share filled and there is no quantity left open. $ORDER_ID points to the last accepted order.',examples[3]],
  ['Follow the money','You started with $10,000 and ten AAPL shares. Buying one share moved $101 out of cash and raised your holding to eleven.',examples[6]],
  ['Try it yourself','This walkthrough used a separate sandbox. The next button puts the same request in your terminal. Edit the price or press Enter to run it.',buy]
];
const dialog = document.getElementById('tour');
const el = id => document.getElementById(id);
const movie = el('movie');
const video = el('walkthrough');
const chapters = el('chapters');
chapters.onchange = () => {
  video.currentTime = Number(chapters.value);
  movie.scrollTop = 0;
  video.play().catch(() => { el('directMovie').hidden = false; });
};
video.ontimeupdate = () => {
  if (document.activeElement === chapters) return;
  chapters.selectedIndex = Array.from(chapters.options).findLastIndex(o=>Number(o.value)<=video.currentTime);
};
export function playVideo() {
  movie.showModal();
  chapters.selectedIndex = 0;
  movie.scrollTop = 0;
  video.currentTime = 0;
  video.play().catch(() => {
    if (movie.open) el('directMovie').hidden = false;
  });
}
el('closeMovie').onclick = () => movie.close();
movie.addEventListener('close', () => {
  video.pause();
  movie.querySelector('details').open = false;
});
video.addEventListener('error', () => { el('directMovie').hidden = false; });
let index = 0, results = [];
function render() {
  const [title,description,command] = steps[index];
  el('progress').textContent = 'TRADE WALKTHROUGH  /  0' + (index+1) + ' OF 05';
  el('stepTitle').textContent = title;
  el('explanation').textContent = description;
  el('command').textContent = '$ ' + command;
  el('result').textContent = results[index] || '';
  el('result').hidden = !results[index];
  el('result').scrollTop = 0;
  el('back').disabled = index === 0;
  el('next').textContent = ['Place order','Inspect fill','Check balances','Continue','Try in terminal'][index];
  dialog.scrollTop = 0;
}
export async function showDemo(suggest) {
  const tour = createSandbox();
  results = [];
  for (const [,,command] of steps.slice(0,-1)) {
    const {url,options} = request(command,location.origin,tour.session);
    const response = tour.send(url,options);
    let data = await response.json();
    if (response.status === 202) {
      tour.session.orderId = data.id;
      data = {id:data.id,ticker:data.ticker,side:data.side,quantity:data.quantity,price:data.price};
    } else if (url.pathname.endsWith('/balances')) data = data.slice(0,2);
    results.push(response.status + ' ' + response.statusText + '\n' + JSON.stringify(data,null,2));
  }
  index = 0;
  render();
  dialog.showModal();
  el('next').focus({preventScroll:true});
  el('close').onclick = () => dialog.close();
  el('back').onclick = () => { index--; render(); };
  el('next').onclick = () => {
    if (index < steps.length-1) { index++; render(); }
    else { dialog.close(); suggest(buy); }
  };
}
