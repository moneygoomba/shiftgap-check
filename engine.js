"use strict";

// Integers are civil minutes, not Unix timestamps. The Date API is used
// only to validate and format calendar days; time zones are never inferred.
const DAY=1440;
const splitLines=text=>String(text).split(/\r?\n/).map((s,i)=>[s.trim(),i+1])
 .filter(([s])=>s && !s.startsWith("#"));
const fields=s=>s.replace(/\s*–\s*/gu," ").split(/[\s,;]+/);
function day(value){
 if(!/^20\d\d-\d\d-\d\d$/.test(value))throw Error("Use a date like 2026-01-30.");
 const date=new Date(value+"T00:00:00Z");
 if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==value)throw Error("That calendar date is not valid.");
 return date.valueOf()/86400000;
}
function date(n){return new Date(n*86400000).toISOString().slice(0,10);}
function time(value){
 if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value))throw Error("Use 24-hour times like 07:30 or 22:00.");
 const [h,m]=value.split(":").map(Number);return 60*h+m;
}
function duration(value) {
 if(/^\d{1,2}:[0-5]\d$/.test(value)){
   const [h,m]=value.split(":").map(Number);if(h*60+m<=DAY)return h*60+m;
 } else if(/^\d{1,2}(?:\.\d{1,4})?$/.test(value)&&Number(value)<=24){
   return Math.round(Number(value)*60);
 }
 throw Error("Recorded hours must be H:MM or decimal hours, from 0 to 24 per date.");
}
function context(label,number,fn){
 try {return fn();}catch(e){throw Error(label+" line "+number+": "+e.message);}
}
function readShifts(text){
 const result=splitLines(text).map(([line,num])=>context("Shift",num,()=>{
  const args=fields(line);
  if(args.length!==3&&args.length!==5)throw Error("Enter date, start, end, and optionally break start and break end.");
  const [d,s,e,bs,be]=args, base=day(d)*DAY, start=time(s), end=time(e);
  if(end===start)throw Error("Same start and end is ambiguous. Split full-day shifts into separate entries.");
  const finish=end+(end<start?DAY:0);
  let segments=[[base+start,base+finish]], breakMinutes=0;
  if(bs!==undefined){
   let a=time(bs), b=time(be);
   if(a<start)a+=DAY;
   if(b<=a)b+=DAY;
   if(a<start||b>finish||b<=a)throw Error("Break must start and end within the shift.");
   breakMinutes=b-a;
   segments=[[base+start,base+a],[base+b,base+finish]].filter(([l,r])=>r>l);
   if(!segments.length)throw Error("Break covers the entire shift.");
  }
  return {date:d,start:base+start,end:base+finish,segments,breakMinutes,num};
 }));
 result.sort((a,b)=>a.start-b.start||a.end-b.end);
 for(let i=1;i<result.length;i++){
   if(result[i].start<result[i-1].end)throw Error("Shift lines "+result[i-1].num+" and "+result[i].num+" overlap. Fix the overlap before comparing.");
 }
 return result;
}

function readPaid(text){
 const map=new Map();
 for(const [line,num] of splitLines(text))context("Recorded hours",num,()=>{
   const args=fields(line);
   if(args.length!==2)throw Error("Enter a date and one total for that date.");
   day(args[0]);
   if(map.has(args[0]))throw Error("Date is listed twice. Combine its recorded hours first.");
   map.set(args[0],duration(args[1]));
 });
 return map;
}

function workedMinutes(shifts,mode){
 if(!["split","start"].includes(mode))throw Error("Choose a valid overnight rule.");
 const map=new Map();
 const add=(d,len)=>map.set(d,(map.get(d)||0)+len);
 for(const s of shifts){
   for(const [start,end] of s.segments){
     if(mode==="start"){add(s.date,end-start);continue;}
     for(let a=start;a<end;){
       const dd=Math.floor(a/DAY),boundary=Math.min(end,(dd+1)*DAY);
       add(date(dd),boundary-a);a=boundary;
     }
   }
 }return map;
}

function reconcile(shifts,paid,mode){
 const w=workedMinutes(shifts,mode);
 const days=[...new Set([...w.keys(),...paid.keys()])].sort();
 const sum=m=>[...m.values()].reduce((a,b)=>a+b,0);
 const rows=days.map(date=>{
   const worked=w.has(date)?w.get(date):null;
   const recorded=paid.has(date)?paid.get(date):null;
   const diff=worked!==null&&recorded!==null?worked-recorded:null;
   const status=(worked===null?"missing_work":recorded===null?"missing_record":diff===0?"match":"review");
   return {date,worked,recorded,diff,status};
 });
 return {rows,worked:sum(w),recorded:sum(paid),
         compared:rows.filter(r=>r.diff!==null).length,
         flagged:rows.filter(r=>r.status!=="match").length,
         matchedDifference:rows.reduce((a,r)=>a+(r.diff??0),0),
         overnight:shifts.filter(s=>date(Math.floor(s.start/DAY))!==date(Math.floor((s.end-1)/DAY))).length};
}
if(typeof module!=="undefined")module.exports={readShifts,readPaid,reconcile,workedMinutes};
