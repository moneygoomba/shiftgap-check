"use strict";
const test=require("node:test"), a=require("node:assert/strict");
const {readShifts,readPaid,reconcile}=require("./engine.js");
const sample="2026-01-31 22:00 06:00 01:00 01:30";
test("overnight break follows shift across month boundary",()=>{
 const r=reconcile(readShifts(sample),readPaid("2026-01-31 2:00\n2026-02-01 5.25"),"split");
 a.deepEqual(r.rows.map(r=>[r.date,r.worked,r.recorded,r.diff]),[
   ["2026-01-31",120,120,0],["2026-02-01",330,315,15]]);
 a.equal(r.worked,450); a.equal(r.overnight,1);
});
test("whole shift on start date preserves minutes",()=>{
 const r=reconcile(readShifts(sample),readPaid("2026-01-31 7:30"),"start");
 a.equal(r.rows[0].worked,450);a.equal(r.rows[0].status,"match");
});
test("break that straddles midnight is subtracted exactly",()=>{
 const shifts=readShifts("2026-03-02 23:00 02:00 23:45 00:15");
 const r=reconcile(shifts,new Map(),"split");
 a.deepEqual(r.rows.map(r=>r.worked),[45,105]);
});
test("overnight overlap cannot silently double count",()=>{
 a.throws(()=>readShifts("2026-02-01 22:00 07:00\n2026-02-02 06:30 08:00"),/overlap/);
});
test("invalid calendar days, 24-hour times, and out of shift breaks",()=>{
 for(const s of ["2026-02-29 08:00 17:00","2026-02-28 24:00 18:00","2026-02-28 08:00 17:00 23:00 23:10","2026-02-28 08:00 08:00"]){
   a.throws(()=>readShifts(s),/Shift line 1/);
 }
 a.equal(readShifts("2028-02-29 06:00 08:00").length,1);
});
test("missing dates are not treated as zero; explicit zero is",()=>{
 const r=reconcile(readShifts("2026-02-02 10:00 12:00\n2026-02-03 10:00 12:00"),readPaid("2026-02-02 0\n2026-02-04 2:00"),"split");
 a.deepEqual(r.rows.map(x=>x.status),["review","missing_record","missing_work"]);
 a.deepEqual(r.rows.map(x=>x.diff),[120,null,null]);
 a.equal(r.matchedDifference,120);
});
test("numeric decimal hours rounded to nearest minute, duplicates blocked",()=>{
 a.equal(readPaid("2026-02-02 7.33").get("2026-02-02"),440);
 a.throws(()=>readPaid("2026-02-02 7:00\n2026-02-02 7.33"),/twice/);
 a.throws(()=>readPaid("2026-02-02 00:60"),/hours/);
});
