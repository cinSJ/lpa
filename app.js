const $=id=>document.getElementById(id);let draws=[],kind="last2",barChart,digitChart,last2Chart;const pad=(v,n)=>String(v??"").padStart(n,"0");const dateText=s=>s?new Date(s+"T00:00:00").toLocaleDateString("th-TH",{day:"numeric",month:"short",year:"numeric"}):"—";function valid(d){return d&&/^\d{4}-\d{2}-\d{2}$/.test(d.date)&&/^\d{6}$/.test(d.first)&&/^\d{2}$/.test(d.last2)&&Array.isArray(d.front3)&&(d.front3.length===0||d.front3.length===2)&&d.front3.every(x=>/^\d{3}$/.test(x))&&Array.isArray(d.back3)&&(d.back3.length===2||d.back3.length===4)&&d.back3.every(x=>/^\d{3}$/.test(x))}
function freq(a){const m={};a.forEach(x=>m[x]=(m[x]||0)+1);return Object.entries(m).map(([number,count])=>({number,count})).sort((a,b)=>b.count-a.count||a.number.localeCompare(b.number))}function selected(){let a=[...draws].sort((x,y)=>x.date.localeCompare(y.date)),p=$("period").value;return p==="all"?a:a.slice(-Number(p))}function rank(a){let width=kind==="last2"?2:kind==="first"?6:3,all=[],recent=[];a.forEach((d,i)=>{let v=kind==="last2"?[d.last2]:kind==="first"?[d.first]:d[kind];all.push(...v);if(i>=a.length-30)recent.push(...v)});let A={},R={};all.forEach(v=>A[pad(v,width)]=(A[pad(v,width)]||0)+1);recent.forEach(v=>R[pad(v,width)]=(R[pad(v,width)]||0)+1);let w=Number($("weight").value);return Object.entries(A).map(([number,count])=>({number,count,rate:count/Math.max(1,all.length),score:(1-.18*w)*count/Math.max(1,all.length)+.18*w*(R[number]||0)/Math.max(1,recent.length)})).sort((x,y)=>y.score-x.score||y.count-x.count).slice(0,20)}function renderHotCold(a){
  const counts=Array(100).fill(0),lastSeen=Array(100).fill(-1);
  a.forEach((d,i)=>{const n=Number(d.last2);counts[n]++;lastSeen[n]=i;});
  const top=counts.map((count,n)=>({n:pad(n,2),count})).sort((x,y)=>y.count-x.count||x.n.localeCompare(y.n)).slice(0,10);
  if(last2Chart)last2Chart.destroy();
  last2Chart=new Chart($("last2Chart"),{type:"bar",data:{labels:top.map(x=>x.n),datasets:[{data:top.map(x=>x.count),backgroundColor:"#7dd9c4",borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#aabbd0"},grid:{display:false}},y:{beginAtZero:true,ticks:{color:"#aabbd0",precision:0},grid:{color:"#293b52"}}}}});
  const gaps=counts.map((count,n)=>({number:pad(n,2),gap:lastSeen[n]<0?a.length:a.length-1-lastSeen[n],last:lastSeen[n]>=0?a[lastSeen[n]].date:"ไม่พบในช่วงนี้"})).sort((x,y)=>y.gap-x.gap||x.number.localeCompare(y.number)).slice(0,10);
  $("gapRows").innerHTML=gaps.map(x=>'<tr><td>'+x.number+'</td><td>'+x.gap+' งวด</td><td>'+x.last+'</td></tr>').join("");
}
function forecastLast2(a){
  const counts=Array(100).fill(0),recent=Array(100).fill(0),last=Array(100).fill(-1);
  a.forEach((d,i)=>{const n=Number(d.last2);counts[n]++;last[n]=i;if(i>=a.length-30)recent[n]++;});
  const w=Number($("weight").value),recentWeight=.18*w,total=Math.max(1,a.length),recentTotal=Math.max(1,Math.min(30,a.length));
  const ranked=counts.map((count,n)=>({number:pad(n,2),count,recent:recent[n],gap:last[n]<0?a.length:a.length-1-last[n],score:(1-recentWeight)*count/total+recentWeight*recent[n]/recentTotal,last:last[n]<0?"ไม่พบในช่วงนี้":dateText(a[last[n]].date)}))
    .sort((x,y)=>y.score-x.score||y.count-x.count||x.number.localeCompare(y.number)).slice(0,10);
  $("forecastRows").innerHTML=ranked.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+x.number+'</b></td><td>'+x.count+'</td><td>'+x.recent+'</td><td>'+(x.score*100).toFixed(3)+'</td><td>'+x.gap+' งวด ('+x.last+')</td></tr>').join("");
  $("forecastNote").textContent="ฐานคำนวณ "+a.length+" งวด · น้ำหนักข้อมูลล่าสุด "+(recentWeight*100).toFixed(0)+"% · เรียงครบทุกหมายเลข 00–99";
}
function renderFirstPrizeStats(a){
  const configs=[
    {id:"firstLast2Rows",extract:d=>d.first.slice(-2)},
    {id:"firstLast3Rows",extract:d=>d.first.slice(-3)},
    {id:"firstFront2Rows",extract:d=>d.first.slice(0,2)},
    {id:"firstFront3Rows",extract:d=>d.first.slice(0,3)}
  ];
  const w=Number($("weight").value),rw=.18*w;
  configs.forEach(cfg=>{
    const all={},recent={};
    a.forEach((d,i)=>{const n=cfg.extract(d);all[n]=(all[n]||0)+1;if(i>=a.length-30)recent[n]=(recent[n]||0)+1;});
    const ranked=Object.keys(all).map(number=>({number,count:all[number],recent:recent[number]||0,score:(1-rw)*all[number]/Math.max(1,a.length)+rw*(recent[number]||0)/Math.max(1,Math.min(30,a.length))}))
      .sort((x,y)=>y.score-x.score||y.count-x.count||x.number.localeCompare(y.number)).slice(0,10);
    $(cfg.id).innerHTML=ranked.length?ranked.map((x,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+x.number+'</b></td><td>'+x.count+'</td><td>'+x.recent+'</td><td>'+(x.score*100).toFixed(3)+'</td></tr>').join(""):'<tr><td colspan="5">ไม่มีข้อมูล</td></tr>';
  });
}
function runBacktest(a){
  let tests=0,hits=0;
  for(let i=30;i<a.length;i++){
    const train=a.slice(0,i),base=Array(100).fill(0),recent=Array(100).fill(0);
    train.forEach(d=>base[Number(d.last2)]++);
    train.slice(-30).forEach(d=>recent[Number(d.last2)]++);
    const total=train.length,rw=.18;
    const top=base.map((count,n)=>({n:pad(n,2),score:(1-rw)*count/total+rw*recent[n]/Math.min(30,total)})).sort((x,y)=>y.score-x.score||y.n.localeCompare(x.n)).slice(0,10).map(x=>x.n);
    if(top.includes(a[i].last2))hits++;
    tests++;
  }
  $("btTests").textContent=tests.toLocaleString("th-TH");
  $("btHits").textContent=tests?hits.toLocaleString("th-TH"):"—";
  $("btRate").textContent=tests?(hits/tests*100).toFixed(1)+"%":"—";
  $("btNote").textContent=tests?"Walk-forward test: แต่ละงวดใช้เฉพาะข้อมูลก่อนหน้านั้น ผลย้อนหลังไม่รับประกันผลอนาคต":"ต้องมีข้อมูลอย่างน้อย 31 งวดเพื่อเริ่มทดสอบ";
}
function render(){
  const a=selected(),latest=a.at(-1);
  const eligible2=a.filter(d=>d.last2), eligible3=a.filter(d=>d.front3.length||d.back3.length);
  const f2=freq(eligible2.map(d=>d.last2))[0];
  const f3=freq(a.flatMap(d=>d.front3))[0];
  $("latestDate").textContent=latest?dateText(latest.date):"—";
  $("totalDraws").textContent=draws.length+" งวดในฐานข้อมูล";
  $("mDraws").textContent=a.length;
  $("m2").textContent=f2?.number||"—";
  $("m2n").textContent=f2?f2.count+" ครั้ง จาก "+eligible2.length+" งวด":"ไม่มีข้อมูล";
  $("m3").textContent=f3?.number||"—";
  $("m3n").textContent=f3?f3.count+" ครั้ง จากเลขหน้า 3 ตัว":"ยังไม่มีข้อมูลเลขหน้า 3 ตัวในชุดนี้";
  $("m1").textContent=latest?.first||"—";
  $("rankTitle").textContent=({last2:"เลขท้าย 2 ตัว",front3:"เลขหน้า 3 ตัว",back3:"เลขท้าย 3 ตัว",first:"รางวัลที่ 1 · 6 หลัก"})[kind];
  let rows=rank(a);
  $("rows").innerHTML=rows.length?rows.map((r,i)=>'<tr><td>'+(i+1)+'</td><td>'+r.number+'</td><td>'+r.count+'</td><td>'+(r.rate*100).toFixed(2)+'%</td><td>'+(r.score*100).toFixed(3)+'</td></tr>').join(""):'<tr><td colspan="5">ไม่มีข้อมูลสำหรับหมวดรางวัลนี้ในช่วงที่เลือก</td></tr>';
  if(barChart)barChart.destroy();
  barChart=new Chart($("chart"),{type:"bar",data:{labels:rows.slice(0,10).map(x=>x.number),datasets:[{data:rows.slice(0,10).map(x=>x.count),backgroundColor:"#7dd9c4",borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:"#aabbd0"},grid:{display:false}},y:{beginAtZero:true,ticks:{color:"#aabbd0",precision:0},grid:{color:"#293b52"}}}}});
  let counts=Array.from({length:6},()=>Array(10).fill(0));
  a.forEach(d=>String(d.first).split("").forEach((n,i)=>counts[i][+n]++));
  if(digitChart)digitChart.destroy();
  digitChart=new Chart($("digits"),{type:"bar",data:{labels:["แสน","หมื่น","พัน","ร้อย","สิบ","หน่วย"],datasets:Array.from({length:10},(_,n)=>({label:String(n),data:counts.map(c=>c[n]),backgroundColor:"hsl("+(155+n*18)+" 48% "+(65-n)+"%)"}))},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:"#aabbd0",boxWidth:10}}},scales:{x:{stacked:true,ticks:{color:"#aabbd0"}},y:{stacked:true,ticks:{color:"#aabbd0",precision:0}}}}});
  $("updated").textContent=window.meta?.updatedAt?new Date(window.meta.updatedAt).toLocaleString("th-TH"):"ยังไม่ระบุ";
  $("health").textContent=draws.length+" งวด · ตรวจรูปแบบเบื้องต้นผ่าน";
  const sourceStatus=document.querySelector(".source div:nth-child(3) small");
  if(sourceStatus)sourceStatus.textContent=(window.meta?.skippedIncompleteRecords||0)+" งวดไม่มีข้อมูลครบทุกหมวด ถูกข้ามโดยไม่ประมาณค่า";
  renderHotCold(a);
  forecastLast2(a);
  renderFirstPrizeStats(a);
  runBacktest(a);
}
async function load(){try{let r=await fetch("data/draws.json?v="+Date.now());if(!r.ok)throw Error("HTTP "+r.status);let j=await r.json();window.meta=j.meta||{};draws=(j.draws||[]).filter(valid);$("status").textContent="ข้อมูลพร้อมใช้งาน";render()}catch(e){$("status").textContent="โหลด JSON ไม่สำเร็จ";console.error(e)}}document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tabs button").forEach(x=>x.classList.remove("active"));b.classList.add("active");kind=b.dataset.kind;render()});$("period").onchange=render;$("weight").onchange=render;$("reload").onclick=load;load();