import {months,categories,monthLabel,money,summary,forMonth,trendThrough,filterTransactions,budgetStatus} from "./data.mjs";
const el=id=>document.getElementById(id);
const select=el("month");
const limits=Object.fromEntries(categories.map(c=>[c.name,c.budget]));
let selected=months.at(-1);
select.replaceChildren(...months.slice().reverse().map(m=>new Option(monthLabel(m),m)));
select.value=selected;
el("category").append(...[...categories.map(c=>c.name),"Income"].map(c=>new Option(c,c)));
const shortMoney=cents=>money(cents).replace(/\.00$/,"");
const colors=Object.fromEntries(categories.map(c=>[c.name,c.color]));
function metric(label,value,note,hero=false) {
  return `<article class="metric ${hero?"hero":""}"><div class="metric-label">${label}</div><strong class="metric-value">${value}</strong><div class="metric-note">${note}</div></article>`;
}
function compare(value,prev,label,goodWhenLower=false) {
  if(!prev)return "No previous month available";
  const delta=Math.round((value-prev)*100/Math.abs(prev));
  const good=goodWhenLower?delta<=0:delta>=0;
  return `<span class="${good?"positive":"negative"}">${delta>=0?"+":""}${delta}%</span> vs ${label}`;
}
function renderMetrics(s) {
  const previous=months[months.indexOf(selected)-1];
  const prior=previous?summary(forMonth(previous)):null;
  const label=previous?monthLabel(previous,"short"):"prior month";
  el("metrics").innerHTML=[
    metric("Net cash flow",money(s.net),"Income minus expenses",true),
    metric("Total income",money(s.income),compare(s.income,prior?.income,label)),
    metric("Total spending",money(s.spending),compare(s.spending,prior?.spending,label,true)),
    metric("Savings rate",s.savingsRate===null?"—":s.savingsRate+"%","Net cash flow / income"),
  ].join("");
}
function renderChart(){
  const data=trendThrough(selected);
  const W=510,H=235, left=49, right=13, top=14, bottom=31;
  const graphH=H-top-bottom, graphW=W-left-right;
  const ceiling=Math.max(100000,Math.ceil(Math.max(...data.map(d=>Math.max(d.spending,d.income)))/200000)*200000);
  const y=val=>top+graphH-(val/ceiling)*graphH;
  const gap=graphW/data.length;
  const bw=Math.min(21, gap*.27);
  const tick=Array.from({length:5},(_,i)=>ceiling*i/4);
  const grid=tick.map(v=>`<line x1="${left}" y1="${y(v)}" x2="${W-right}" y2="${y(v)}" stroke="#e4ebe3"/><text x="${left-9}" y="${y(v)+4}" text-anchor="end" fill="#6b7e72" font-size="11">${v===0?"$0":"$"+(v/100000).toFixed(1).replace(/\.0$/,"")+"k"}</text>`).join("");
  const bars=data.map((d,i)=>{
    const x=left+gap*(i+.5);
    const iy=y(d.income),sy=y(d.spending);
    return `<g><title>${monthLabel(d.month)}: income ${money(d.income)}, spending ${money(d.spending)}</title><rect x="${x-bw-3}" y="${iy}" width="${bw}" height="${top+graphH-iy}" rx="4" fill="#18786a"/><rect x="${x+3}" y="${sy}" width="${bw}" height="${top+graphH-sy}" rx="4" fill="#bfd895"/><text x="${x}" y="${H-9}" text-anchor="middle" font-size="12" font-weight="${d.month===selected?700:400}" fill="#567265">${monthLabel(d.month,"short")}</text></g>`;
  }).join("");
  el("chart").innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly income and spending; accessible values are available below"><title>Cash flow through ${monthLabel(selected)}</title>${grid}${bars}</svg>`;
  el("chart-data").innerHTML=`<table><thead><tr><th>Month</th><th>Income</th><th>Spending</th></tr></thead><tbody>${data.map(d=>`<tr><td>${monthLabel(d.month)}</td><td>${money(d.income)}</td><td>${money(d.spending)}</td></tr>`).join("")}</tbody></table>`;
}
function renderCategories(s){
  const ordered=categories.slice().sort((a,b)=>(s.totals[b.name]||0)-(s.totals[a.name]||0));let offset=0;
  const stops=ordered.map(c=>{const start=offset;offset+=s.spending?(s.totals[c.name]||0)*100/s.spending:0;return `${c.color} ${start}% ${offset}%`});
  const gradient=s.spending?`conic-gradient(${stops.join(",")})`:"#e3e8e1";
  el("category-chart").innerHTML=`<div class="category-hero"><div class="donut" aria-hidden="true" style="background:${gradient}"></div><div class="category-total"><span>Monthly spending</span><strong>${money(s.spending)}</strong><span>${ordered.filter(c=>s.totals[c.name]>0).length} active categories</span></div></div><ul class="category-list">${ordered.map(c=>`<li class="category-row"><i aria-hidden="true" style="background:${c.color}"></i><span>${c.name}</span><strong>${money(s.totals[c.name]||0)}</strong></li>`).join("")}</ul>`;
}
function renderBudgets(s){
  el("budget-list").innerHTML=categories.map((c,i)=>{
    const total=s.totals[c.name]||0, limit=limits[c.name], b=budgetStatus(total,limit);
    return `<article class="budget-card"><div class="budget-head"><span>${c.name}</span><span class="${b.over?"negative":""}">${b.percent}% used</span></div><div class="budget-amount">${shortMoney(total)} <span>/ ${shortMoney(limit)}</span></div><div class="progress" role="progressbar" aria-label="${c.name} budget used" aria-valuenow="${Math.min(b.percent,100)}" aria-valuemin="0" aria-valuemax="100" aria-valuetext="${b.percent}% used"><div class="${b.over?"over":""}" style="width:${Math.min(b.percent,100)}%"></div></div><div class="budget-bottom"><small>${money(Math.abs(b.remaining))} ${b.over?"over":"left"}</small><label class="budget-edit">$<input aria-label="${c.name} budget in dollars" type="number" min="1" max="100000" step="0.01" data-index="${i}" value="${limit/100}"></label></div></article>`;
  }).join("");
}
function renderTransactions(){
  const rows=filterTransactions(forMonth(selected),{query:el("search").value,category:el("category").value,type:el("type").value});
  el("transaction-count").textContent=`${rows.length} sample transaction${rows.length===1?"":"s"} · ${monthLabel(selected)}`;
  el("table").innerHTML=rows.length?rows.map(r=>`<tr><td class="merchant">${r.name}</td><td>${Number(r.date.slice(-2))} ${monthLabel(selected,"short")}</td><td><span class="tag"><span aria-hidden="true" style="color:${colors[r.category]||"#18786a"}">●</span>${r.category}</span></td><td class="amount ${r.cents<0?"positive":""}"><strong>${r.cents>0?"−":"+"}${money(Math.abs(r.cents))}</strong></td></tr>`).join(""):`<tr><td class="empty" colspan="4">No matching sample transactions. Try another filter.</td></tr>`;
}
function render() {
  const s=summary(forMonth(selected));
  renderMetrics(s);renderChart();renderCategories(s);renderBudgets(s);renderTransactions();
}
select.addEventListener("change",()=>{selected=select.value;render();});
for(const id of ["search","category","type"])el(id).addEventListener(id==="search"?"input":"change",renderTransactions);
el("clear-filters").addEventListener("click",()=>{el("search").value="";el("category").value="All";el("type").value="All";renderTransactions();el("search").focus();});
el("budget-list").addEventListener("change",e=>{
  const input=e.target;if(!(input instanceof HTMLInputElement)||!input.matches("[data-index]"))return;
  const c=categories[Number(input.dataset.index)];
  if(!c||!input.checkValidity()||!Number.isFinite(input.valueAsNumber)||input.valueAsNumber<1){if(c)input.value=limits[c.name]/100;el("budget-note").textContent="Enter a budget between $1 and $100,000.";return;}
  limits[c.name]=Math.round(input.valueAsNumber*100);
  renderBudgets(summary(forMonth(selected)));
  const replacement=el("budget-list").querySelector(`[data-index="${input.dataset.index}"]`);
  replacement?.focus();
  el("budget-note").textContent=`${c.name} limit updated to ${money(limits[c.name])}. Limits are local to this browser session.`;
});
el("reset-budgets").addEventListener("click",()=>{for(const c of categories)limits[c.name]=c.budget;renderBudgets(summary(forMonth(selected)));el("budget-note").textContent="All limits reset to the fictional defaults.";});
document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("current",b===a));}));
render();
