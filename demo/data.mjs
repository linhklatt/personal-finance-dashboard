// Deterministic, entirely fictional data. Amounts use integer cents.
export const months = Object.freeze(["2026-01","2026-02","2026-03","2026-04","2026-05","2026-06"]);
export const categories = Object.freeze([
  { name: "Housing", color: "#18786a", budget: 175000 },
  { name: "Food & drink", color: "#6f87d8", budget: 65000 },
  { name: "Transportation", color: "#d8a24c", budget: 35000 },
  { name: "Shopping", color: "#ac81c6", budget: 40000 },
  { name: "Utilities", color: "#6bb8a8", budget: 25000 },
  { name: "Lifestyle", color: "#da887c", budget: 30000 },
]);
const expenses = [
  [2, "Maple Apartments", "Housing", 165000],
  [4, "Oak Street Market", "Food & drink", 12435],
  [5, "City Transit", "Transportation", 7600],
  [7, "Juniper Café", "Food & drink", 2820],
  [8, "North Power Co.", "Utilities", 11275],
  [10, "Cedar Outfitters", "Shopping", 9400],
  [12, "River Internet", "Utilities", 6900],
  [13, "Oak Street Market", "Food & drink", 15360],
  [15, "Studio Fitness", "Lifestyle", 6450],
  [17, "Bright Fuel", "Transportation", 5840],
  [19, "Juniper Café", "Food & drink", 4575],
  [21, "Paper & Pine", "Shopping", 5875],
  [22, "Lakeside Cinema", "Lifestyle", 3200],
  [24, "Oak Street Market", "Food & drink", 16895],
  [25, "Metro Parking", "Transportation", 3200],
  [27, "Fern & Table", "Food & drink", 8640],
  [28, "Cedar Outfitters", "Shopping", 13750],
  [29, "Cloudbox Media", "Lifestyle", 1599],
];
const variations = [1.05, .93, 1.19, .97, 1.12, 1];
export const transactions = Object.freeze(months.flatMap((month, i) => {
  const income = [[1,"Fictional payroll","Income",-280000],[15,"Fictional payroll","Income",-280000],[26,"Sample freelance","Income",-(18000 + i * 4000)]];
  return [...expenses.map(([day, name, category, cents]) => [Math.min(day, new Date(Date.UTC(Number(month.slice(0,4)), Number(month.slice(5)), 0)).getUTCDate()), name, category, category === "Housing" ? cents : Math.round(cents * variations[i])]), ...income]
    .map(([day, name, category, cents], index) => Object.freeze({ id: month+"-"+index, date: month+"-"+String(day).padStart(2,"0"), name, category, cents }));
}));
export function monthLabel(month, style = "long") {
  return new Intl.DateTimeFormat("en-US",{month:style,year:style==="long"?"numeric":undefined,timeZone:"UTC"}).format(new Date(month+"-01T12:00:00Z"));
}
export const money = cents => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(cents / 100);
export function summary(rows) {
  let income=0, spending=0; const totals={};
  for (const r of rows) {
    if(r.cents<0) income-=r.cents;
    if(r.cents>0){spending+=r.cents;totals[r.category]=(totals[r.category]||0)+r.cents;}
  }
  return {income,spending,net:income-spending,savingsRate:income?Math.round((income-spending)*100/income):null,totals};
}
export function forMonth(month, rows=transactions) {
  return rows.filter(r=>r.date.startsWith(month+"-"));
}
export function trendThrough(month, rows=transactions) {
  return months.filter(m=>m<=month).map(m=>({month:m,...summary(forMonth(m,rows))}));
}
export function filterTransactions(rows,{query="",category="All",type="All"}={}) {
  const q=query.trim().toLowerCase();
  return rows.filter(r=>(category==="All"||r.category===category)&&(type==="All"||(type==="Income"?r.cents<0:r.cents>0))&&(!q||[r.name,r.category,r.date].some(x=>x.toLowerCase().includes(q))))
    .slice().sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
export function budgetStatus(total, limit) {
  if(!Number.isSafeInteger(limit)||limit<=0) throw new RangeError("Budget must be positive cents.");
  return {percent:Math.round(total/limit*100),remaining:limit-total,over:total>limit};
}
