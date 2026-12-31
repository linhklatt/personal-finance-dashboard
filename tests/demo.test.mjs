import test from "node:test";
import assert from "node:assert/strict";
import {months,categories,transactions,summary,forMonth,trendThrough,filterTransactions,budgetStatus} from "../demo/data.mjs";

test("the fixture contains unique IDs, valid dates and integer cents",()=>{
  assert.equal(new Set(transactions.map(r=>r.id)).size,transactions.length);
  for(const r of transactions){assert.ok(Number.isSafeInteger(r.cents));assert.equal(new Date(r.date+"T12:00:00Z").toISOString().slice(0,10),r.date);}
});
test("monthly income, spending, net and category totals reconcile",()=>{
  for(const m of months){const rows=forMonth(m),s=summary(rows);assert.equal(s.income,rows.filter(r=>r.cents<0).reduce((a,r)=>a-r.cents,0));assert.equal(s.spending,Object.values(s.totals).reduce((a,b)=>a+b,0));assert.equal(s.net,s.income-s.spending);assert.equal(s.savingsRate,Math.round(s.net*100/s.income));}
});
test("empty periods have no fabricated savings rate",()=>{
  assert.deepEqual(summary([]),{income:0,spending:0,net:0,savingsRate:null,totals:{}});
});
test("month selection excludes out-of-period transactions",()=>{
  const june=forMonth("2026-06");assert.ok(june.length>0);assert.ok(june.every(r=>r.date.startsWith("2026-06-")));assert.equal(forMonth("2024-02").length,0);
});
test("trend only includes selected and earlier periods",()=>{
  assert.deepEqual(trendThrough("2026-03").map(r=>r.month),months.slice(0,3));
});
test("text, category and income/expense filters combine",()=>{
  const june=forMonth("2026-06"),r=filterTransactions(june,{query:" OAK ",category:"Food & drink",type:"Expenses"});assert.equal(r.length,3);assert.ok(r.every(x=>x.category==="Food & drink"&&x.cents>0));assert.deepEqual(filterTransactions(june,{query:"unmatched"}),[]);assert.ok(filterTransactions(june,{type:"Income"}).every(x=>x.cents<0));
});
test("filtered rows are descending by date without mutating input",()=>{
  const rows=forMonth("2026-06"),copy=rows.slice();const r=filterTransactions(rows);assert.deepEqual(rows,copy);assert.ok(r.every((v,i)=>!i||r[i-1].date>=v.date));
});
test("budgets correctly detect remaining and overspent amounts",()=>{
  assert.deepEqual(budgetStatus(9000,10000),{percent:90,remaining:1000,over:false});assert.deepEqual(budgetStatus(12000,10000),{percent:120,remaining:-2000,over:true});assert.throws(()=>budgetStatus(100,0),RangeError);
  assert.ok(categories.every(c=>Number.isSafeInteger(c.budget)&&c.budget>0));
});
