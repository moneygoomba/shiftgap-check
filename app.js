"use strict";
const $=id=>document.getElementById(id);
const statuses={match:"Match",review:"Check difference",missing_work:"No shift logged",missing_record:"No record entered"};
let last=null;
function format(minutes){
 if(minutes===null)return "—";
 const n=Math.abs(minutes);
 return (minutes<0?"−":"")+Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
}
function add(parent,tag,text,cls){
 const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;parent.append(e);return e;
}
function info(result){
 const p=$("metrics");p.replaceChildren();
 for(const [value,label] of [[format(result.worked),"Worked on all entered dates"],
     [format(result.recorded),"Recorded on all entered dates"],
     [result.flagged.toString(),"Dates to review"]]){
   const card=add(p,"div","","metric");add(card,"b",value);add(card,"small",label);
 }
 const r=$("rows");r.replaceChildren();
 for(const item of result.rows){
   const tr=add(r,"tr","",item.status);
   for(const s of [item.date,format(item.worked),format(item.recorded),
      item.diff>0?"+"+format(item.diff):format(item.diff),statuses[item.status]])add(tr,"td",s);
 }
 const d=result.matchedDifference;
 $("summary").textContent="Dates listed on both sides: "+result.compared+
   ". Worked minus recorded on those dates: "+(result.compared?((d>0?"+":"")+format(d)):"not comparable")+
   ". Overnight shifts: "+result.overnight+".";
 $("results").hidden=false;
}
function compute(focus){
 $("error").hidden=true;
 try{
   const shifts=readShifts($("shifts").value),paid=readPaid($("paid").value);
   if(!shifts.length||!paid.size)throw Error("Enter at least one shift and one recorded date, or try the sample.");
   last=reconcile(shifts,paid,$("mode").value);info(last);
   if(focus)$("title").focus();
 }catch(e){
   last=null;$("results").hidden=true;
   $("error").textContent=e.message;$("error").hidden=false;
 }
}
$("form").addEventListener("submit",e=>{e.preventDefault();compute(true);});
for(const id of ["shifts","paid"])
  $(id).addEventListener("input",()=>{last=null;$("results").hidden=true;$("error").hidden=true;});
$("mode").addEventListener("change",()=>{if(last)compute(false);});
$("example").addEventListener("click",()=>{
 $("mode").value="split";
 $("shifts").value="2026-01-31 22:00 06:00 01:00 01:30\n2026-02-02 09:00 17:00 12:00 12:15 15:00 15:15";
 $("paid").value="2026-01-31 2:00\n2026-02-01 5:15\n2026-02-03 4:00";
 compute(true);
});
$("clear").addEventListener("click",()=>{$("form").reset();last=null;$("results").hidden=true;$("error").hidden=true;$("shifts").focus();});
$("download").addEventListener("click",()=>{
 if(!last)return;
 const heading="date,worked_minutes,recorded_minutes,worked_minus_recorded_minutes,status,overnight_rule";
 const body=last.rows.map(x=>[x.date,x.worked??"",x.recorded??"",x.diff??"",x.status,$("mode").value].join(","));
 const url=URL.createObjectURL(new Blob([[heading,...body].join("\n")+"\n"],{type:"text/csv;charset=utf-8"}));
 const a=document.createElement("a");a.href=url;a.download="shiftgap-comparison.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
