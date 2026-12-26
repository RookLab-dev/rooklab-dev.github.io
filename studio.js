const el=id=>document.getElementById(id), all=q=>document.querySelectorAll(q)
function cleanup(){
 let lines=el('original').value.split(/\r?\n/)
 if(el('trim').checked)lines=lines.map(x=>x.trim().replace(/[ \t]+/g,' '))
 if(el('empty').checked)lines=lines.filter(x=>x.trim())
 el('clean').value=(el('dup').checked?[...new Set(lines)]:lines).join('\n')
 el('note').textContent=''
}
function compare(){let out=el('result'),lines=[],fmt=JSON.stringify;
function walk(a,b,p){if(a===b)return;if(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)){
for(let k of new Set([...Object.keys(a),...Object.keys(b)])){let path=p+'/'+k.replaceAll('~','~0').replaceAll('/','~1');if(!Object.hasOwn(a,k))lines.push('+ '+path+' '+fmt(b[k]));else if(!Object.hasOwn(b,k))lines.push('− '+path+' '+fmt(a[k]));else walk(a[k],b[k],path)}
}else lines.push((p||'(root)')+'  '+fmt(a)+' → '+fmt(b))}
let vals=[];for(let id of ['before','after']){let v=el(id).value;if(v.length>150000){out.textContent='Use at most 150,000 characters per input.';return}try{vals.push(JSON.parse(v))}catch{out.textContent='Invalid JSON in '+id+'. Check quotes, brackets and commas.';return}}
try{walk(...vals,'');out.textContent=lines.join('\n')||'No differences.'}catch{out.textContent='Input is too deeply nested.'}}
el('text').oninput=cleanup
el('copy').onclick=async()=>{
 if(!el('clean').value){el('note').textContent='Add text first.';return}
 try{await navigator.clipboard.writeText(el('clean').value);el('note').textContent='Copied'}
 catch{el('clean').select();el('note').textContent='Selection ready. Use Copy.'}
}
el('go').onclick=compare
el('clear').onclick=()=>{el('before').value=el('after').value=el('result').textContent='';el('before').focus()}
for(let k of ['before','after'])el(k).oninput=()=>el('result').textContent='Press Compare to refresh.'
for(let b of all('.card'))b.onclick=()=>{
 let id=b.dataset.tool
 el(id).showModal()
 if(id==='time')plan()
 if(id==='diff'&&el('before').value)compare()
 if(id==='text')cleanup()
}
for(let b of all('.close'))b.onclick=()=>b.closest('dialog').close()
for(let b of all('[data-type]'))b.onclick=()=>{
 for(let other of all('[data-type]'))other.setAttribute('aria-pressed',String(b===other))
 for(let card of all('.card'))card.hidden=b.dataset.type!=='all'&&card.dataset.for!==b.dataset.type
}
const menu=document.querySelector('.menu')
menu.onclick=()=>menu.setAttribute('aria-expanded',String(el('links').classList.toggle('open')))
el('links').onclick=()=>{el('links').classList.remove('open');menu.setAttribute('aria-expanded','false')}
