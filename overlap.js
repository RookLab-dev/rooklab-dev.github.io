const tick=900000,dayMs=86400000
const pad=n=>String(n).padStart(2,'0'),hm=n=>pad(Math.floor(n/4))+':'+pad(n%4*15)
const zones=[...new Set(['UTC','Europe/London','America/New_York','Europe/Berlin','Asia/Tokyo','Asia/Singapore','Australia/Sydney',...(Intl.supportedValuesOf?.('timeZone')||[])])]
const ymd=t=>new Date(t).toISOString().slice(0,10)
function availability(team,start,days,length,weekdays,now){
 const count=days*96
 const rows=team.map(({zone,from,to})=>{
  const local=new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  return Array.from({length:count+length},(_,i)=>{
   const t=local.format(start+i*tick),time=Number(t.slice(-5,-3))*4+Number(t.slice(-2))/15
   return !(weekdays&&/Sat|Sun/.test(t))&&(from<to?time>=from&&time<to:time>=from||time<to)
  })
 })
 const slots=[]
 for(let i=0;i<count;i++){
  if(start+i*tick<now)continue
  let score=0,valid=true
  for(const row of rows){
   if(!row.slice(i,i+length).every(Boolean)){valid=false;break}
   let a=0,b=0
   while(a<12&&i>a&&row[i-a-1])a++
   while(b<12&&row[i+length+b])b++
   score+=Math.min(a,b)
  }
  if(valid)slots.push({i,score})
 }
 return {rows,slots}
}
function localTime(zone,t){return new Intl.DateTimeFormat('en-GB',{timeZone:zone,month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',timeZoneName:'short'}).format(t)}
function stamp(t){return new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'}
function calendar(start,end){return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RookLab//Team Overlap//EN','BEGIN:VEVENT','UID:'+start+'-'+end+'@rooklab.online','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(start),'DTEND:'+stamp(end),'SUMMARY:Team meeting','END:VEVENT','END:VCALENDAR',''].join('\r\n')}
let team,selected,results,origin,lengthSlots
function controls(){
 el('people').replaceChildren()
 team.forEach((person,i)=>{
  const row=document.createElement('div');row.className='who'
  for(const [key,title,options] of [['zone','Time zone '+(i+1),zones],['from','From',Array.from({length:96},(_,n)=>n)],['to','Until',Array.from({length:96},(_,n)=>n)]]){
   const l=document.createElement('label'),sel=document.createElement('select');l.textContent=title
   for(let v of options)sel.add(new Option(key==='zone'?v.replaceAll('_',' '):hm(v),String(v)))
   sel.value=person[key];sel.onchange=()=>{person[key]=key==='zone'?sel.value:Number(sel.value);plan()}
   l.append(sel);row.append(l)
  }
  const remove=document.createElement('button');remove.textContent='×';remove.setAttribute('aria-label','Remove time zone '+(i+1));remove.disabled=team.length<=2
  remove.onclick=()=>{team.splice(i,1);controls();plan()};row.append(remove);el('people').append(row)
 })
 el('add').disabled=team.length>=6
}
function plan(){
 el('feedback').textContent='';el('fallback').hidden=true;el('choices').replaceChildren();el('detail').hidden=true
 const msg=el('answer')
 if(!el('date').validity.valid){msg.textContent='Select a date between 2000 and 2099.';return}
 if(team.some(x=>x.from===x.to)){msg.textContent='Choose different start and end times for each working day.';return}
 origin=Date.parse(el('date').value+'T00:00Z');lengthSlots=Number(el('duration').value)
 results=availability(team,origin,Number(el('span').value),lengthSlots,el('weekdays').checked,Date.now())
 if(!results.slots.length){msg.textContent='No upcoming overlap. Try a shorter meeting, wider hours or a later date.';return}
 el('detail').hidden=false;el('starts').replaceChildren()
 const label=i=>ymd(origin+i*tick)+' · '+hm(i%96)
 for(const {i} of results.slots)el('starts').add(new Option(label(i),String(i)))
 const best=[...results.slots].sort((a,b)=>b.score-a.score||a.i-b.i)
 msg.textContent='Suggested starts in UTC · '+results.slots.length+' options fit everyone'
 const picks=[]
 for(const {i} of best){
  if(picks.some(k=>Math.abs(i-k)<Math.max(4,lengthSlots)))continue
  picks.push(i);const button=document.createElement('button');button.textContent=label(i);button.dataset.slot=i;button.onclick=()=>choose(i);el('choices').append(button)
  if(picks.length===3)break
 }
 choose(best[0].i)
}
function choose(i){
 el('starts').value=i;el('feedback').textContent='';el('fallback').hidden=true
 for(const b of all('[data-slot]'))b.setAttribute('aria-pressed',String(+b.dataset.slot===i))
 const start=origin+i*tick,end=start+lengthSlots*tick,base=Math.floor(i/96)*96
 const lines=team.map(x=>[x.zone.replaceAll('_',' '),localTime(x.zone,start)+' → '+localTime(x.zone,end)])
 selected={start,end,message:'Team meeting · '+lengthSlots*15+' minutes\n'+new Date(start).toISOString().slice(0,16).replace('T',' ')+' UTC\n'+lines.map(x=>x.join(' • ')).join('\n')}
 el('chart').innerHTML='<div class="axis">UTC · '+ymd(origin+base*tick)+' · Purple = work · Mint = meeting</div>'+lines.map(([zone,time],k)=>'<div class="zone">'+zone+'<span>'+time+'</span></div><div class="track">'+results.rows[k].slice(base,base+96).map((v,n)=>'<span class="'+(base+n>=i&&base+n<i+lengthSlots?'chosen':v?'on':'')+'"></span>').join('')+'</div>').join('')+'<div class="axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24 UTC</span></div>'
}
function defaults(){
 team=['Europe/London','America/New_York','Europe/Berlin'].map(zone=>({zone,from:36,to:68}))
 el('date').value=ymd(Date.now());el('duration').value='2';el('span').value='7';el('weekdays').checked=true;controls()
}
for(let n of [1,2,3,4,6,8])el('duration').add(new Option(n*15+' min',String(n)))
defaults()
for(let id of ['weekdays','date','span','duration'])el(id).onchange=plan
el('reset').onclick=()=>{defaults();plan()}
el('starts').onchange=e=>choose(+e.target.value)
el('add').onclick=()=>{team.push({zone:zones.find(z=>!team.some(x=>x.zone===z)),from:36,to:68});controls();plan()}
el('invite').onclick=async()=>{try{await navigator.clipboard.writeText(selected.message);el('feedback').textContent='Meeting times copied.'}catch{el('fallback').hidden=false;el('fallback').value=selected.message;el('fallback').select()}}
el('ics').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([calendar(selected.start,selected.end)],{type:'text/calendar'}));a.download='rooklab-meeting.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
