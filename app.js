const $ = s => document.querySelector(s);
const defaults = {color:'#171717',size:24,stroke:2,nonScaling:false,style:'outline',shape:'rounded'};
let settings = {...defaults}, selected = 'search', filter = 'all', icons = [], page = 1, licenseText = '';
const pageSize = 80;
const escapeHtml = text => text.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function assetFor(icon,shape=settings.shape,style=settings.style){
 if(!icon)return '';
 return shape==='sharp'?(style==='filled'?icon.sharpFilledSvg:icon.sharpSvg):(style==='filled'?icon.filledSvg:icon.svg);
}
function ensureSelection(){
 if(!assetFor(icons.find(i=>i.name===selected)))selected=icons.find(i=>assetFor(i))?.name;
}
function svgFor(name, overrides={}, forExport=false) {
 const s={...settings,...overrides}, icon=icons.find(i=>i.name===name); if(!icon)return '';
 const source=assetFor(icon,s.shape,s.style);
 if(!source)return '';
 const doc=new DOMParser().parseFromString(source, 'image/svg+xml'); const svg=doc.documentElement;
 svg.setAttribute('width',s.size);svg.setAttribute('height',s.size);
 for(const p of [svg,...svg.querySelectorAll('[stroke]')])if(p.hasAttribute('stroke')&&p.getAttribute('stroke')!=='none'){p.setAttribute('stroke',s.color);p.setAttribute('stroke-width',s.stroke);}
 svg.querySelectorAll('path,line,rect,circle,ellipse,polyline,polygon').forEach(p=>{if(s.nonScaling)p.setAttribute('vector-effect','non-scaling-stroke');else p.removeAttribute('vector-effect');});
 [svg,...svg.querySelectorAll('[fill]')].forEach(p=>{if(p.hasAttribute('fill')&&p.getAttribute('fill')!=='none')p.setAttribute('fill',s.color);});
 if(forExport&&icon.source==='lucide')svg.insertBefore(doc.createComment('\n'+licenseText+'\n'),svg.firstChild);
 return new XMLSerializer().serializeToString(svg);
}
function renderGrid(){
 const query=$('#search').value.toLowerCase().trim().split(/[\s,]+/).filter(Boolean);
 const found=icons.filter(i=>assetFor(i)&&(filter==='all'||i.category===filter)&&query.every(q=>[i.name,...i.tags].join(' ').includes(q)));
 if(query.length){
 const phrase=query.join('-');
 const rank=icon=>icon.name===phrase?0:icon.name.startsWith(phrase)?1:icon.name.includes(phrase)?2:3;
 found.sort((a,b)=>rank(a)-rank(b));
 }
 const pages=Math.max(1,Math.ceil(found.length/pageSize));page=Math.max(1,Math.min(page,pages));
 const start=(page-1)*pageSize, visible=found.slice(start,start+pageSize);
 $('#result-count').textContent=found.length+' icon'+(found.length===1?'':'s');$('#empty').hidden=found.length>0;
 $('#pagination').hidden=found.length<=pageSize;$('#page-label').textContent=`${start+1}–${Math.min(start+pageSize,found.length)} of ${found.length}`;$('#previous-page').disabled=page===1;$('#next-page').disabled=page===pages;
 $('#grid').innerHTML=visible.map(i=>`<button class="icon-card ${selected===i.name?'selected':''}" data-icon="${i.name}" data-status="approved" aria-label="Customize ${i.name}" aria-pressed="${selected===i.name}"><span class="icon-slot">${svgFor(i.name)}</span><span>${i.name}</span></button>`).join('');
}
function renderDetail(){
 const icon=icons.find(i=>i.name===selected);if(!icon)return;
 $('#preview').innerHTML=svgFor(selected);$('#icon-name').textContent=selected;
 $('#tags').innerHTML=icon.tags.map(t=>`<button data-tag="${escapeHtml(t)}" title="Search ${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('');
}
function render(){renderGrid();renderDetail();}
function syncControls(){
 $('#color').value=settings.color;$('#color-text').value=settings.color;
 for(const field of ['size','stroke']){$('#'+field).value=settings[field];$('#'+field+'-value').value=settings[field];}
 $('#non-scaling').checked=settings.nonScaling;
 $('#icon-shape').value=settings.shape;
 document.querySelectorAll('[data-style]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.style===settings.style)));
 for(const id of ['stroke','stroke-value','non-scaling'])$('#'+id).disabled=settings.style==='filled';
}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').classList.remove('visible'),2400);}
$('#search').addEventListener('input',()=>{page=1;renderGrid();});
$('#grid').addEventListener('click',e=>{const b=e.target.closest('[data-icon]');if(!b)return;selected=b.dataset.icon;render();if(mobile.matches){panel.append(inspector);panel.showModal();}});
$('#tags').addEventListener('click',e=>{if(!e.target.dataset.tag)return;$('#search').value=e.target.dataset.tag;setFilter('all');});
const mobile=matchMedia('(max-width:760px)'), panel=$('#mobile-panel'), inspector=$('aside');
$('#close-panel').onclick=()=>panel.close();
panel.onclose=()=>{panel.after(inspector);document.querySelector('.icon-card.selected')?.focus({preventScroll:true});};
mobile.onchange=()=>{if(!mobile.matches&&panel.open)panel.close();};
function setFilter(value){filter=value;page=1;$('#category').value=value;renderGrid();}
$('#category').onchange=e=>setFilter(e.target.value);
$('#previous-page').onclick=()=>{page--;renderGrid();$('#library').scrollIntoView({behavior:'smooth'});};
$('#next-page').onclick=()=>{page++;renderGrid();$('#library').scrollIntoView({behavior:'smooth'});};
function setColor(c){if(!/^#[\da-f]{6}$/i.test(c))return false;settings.color=c;syncControls();render();return true;}
$('#color').oninput=e=>setColor(e.target.value);
$('#color-text').addEventListener('input',e=>{if(/^#[\da-f]{6}$/i.test(e.target.value))setColor(e.target.value);});
$('#color-text').addEventListener('change',e=>{if(!setColor(e.target.value)){syncControls();toast('Enter a six-digit hex color.');}});
document.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>setColor(b.dataset.color));
for(const field of ['size','stroke'])for(const suffix of ['','-value'])$('#'+field+suffix).addEventListener('input',e=>{if(e.target.value==='')return;const n=Number(e.target.value);if(!Number.isFinite(n))return;settings[field]=field==='size'?Math.round(Math.max(16,Math.min(64,n))):Math.round(Math.max(.5,Math.min(3,n))*4)/4;syncControls();render();});
document.querySelectorAll('[data-style]').forEach(button=>button.onclick=()=>{
 settings.style=button.dataset.style;page=1;
 ensureSelection();
 syncControls();render();
});
$('#icon-shape').onchange=e=>{settings.shape=e.target.value;page=1;ensureSelection();syncControls();render();};
$('#non-scaling').onchange=e=>{settings.nonScaling=e.target.checked;render();};
$('#reset').onclick=()=>{settings={...defaults};syncControls();render();toast('Customizer reset');};
$('#clear-search').onclick=()=>{$('#search').value='';setFilter('all');$('#search').focus();};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(svgFor(selected,{},true));toast('SVG copied to clipboard');}catch{toast('Clipboard unavailable. Use Download SVG.');}};
$('#download').onclick=()=>{const url=URL.createObjectURL(new Blob([svgFor(selected,{},true)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download=`pixel-${selected}${settings.shape==='sharp'?'-sharp':''}${settings.style==='filled'?'-filled':''}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('SVG downloaded');};
document.addEventListener('keydown',e=>{if((e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'))&&!panel.open&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();$('#search').focus();}if(e.key==='Escape'&&document.activeElement===$('#search')){$('#search').value='';renderGrid();$('#search').blur();}});
async function init(){
 try{
 const licenseResponse=await fetch('licenses/lucide.txt');if(!licenseResponse.ok)throw Error('Icon license unavailable');licenseText=(await licenseResponse.text()).replace(/^---\s*$/gm,'').trim();
 const response=await fetch('icons.json',{cache:'no-store'});if(!response.ok)throw Error('Icon library unavailable');icons=await response.json();
 if(!icons.length)throw Error('No approved icons available');
 if(!icons.some(i=>i.name===selected))selected=icons[0].name;
 for(const category of [...new Set(icons.map(i=>i.category))]){const option=document.createElement('option');option.value=category;option.textContent=category;$('#category').appendChild(option);}
 $('.nav-count').textContent=icons.length;$('#library-count').textContent=icons.length.toLocaleString('en-US')+' approved icons';
 $('#search-icon').innerHTML=svgFor('search',{size:20,color:'#777777',stroke:1.75});
 document.querySelectorAll('[data-art]').forEach(el=>el.innerHTML=svgFor(el.dataset.art,{size:44,stroke:1.4,style:'outline'}));
 syncControls();setFilter('all');renderDetail();
 }catch(error){$('#result-count').textContent='Unable to load icons';$('#grid').innerHTML='<p>Please refresh to load the icon library.</p>';console.error(error);}
}
init();
