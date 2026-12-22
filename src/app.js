import mermaid from 'mermaid';

const $=id=>document.getElementById(id);
const example=`erDiagram
    COMPANY ||--o{ WAREHOUSE : owns
    WAREHOUSE ||--o{ STOCK : stores
    PRODUCT ||--o{ STOCK : tracks
    COMPANY {
        uuid id PK
        string name
    }
    WAREHOUSE {
        uuid id PK
        uuid company_id FK
        string name
    }
    PRODUCT {
        uuid id PK
        string sku UK
        string name
    }
    STOCK {
        uuid id PK
        uuid warehouse_id FK
        uuid product_id FK
        int on_hand
        int reserved
    }`;
let theme=localStorage.getItem('erd-studio-theme')==='light'?'light':'dark';
let currentSource='',title='Mermaid diagram',svg=null,initial=null,view=null,renderCount=0,rendering=false,tables=[],relations=[],selected=null,dragged=false,pointers=new Map(),gesture=null;
const editor=$('code'),canvas=$('canvas'),diagram=$('diagram');
let targetView=null, frame=0, lastPointer=null, selectionPoint=null, previousCanvasSize=null;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Static ghost cells, adapted from the reference video-editing Background component.
const ghost=$('ghost-grid');for(let y=0;y<16;y++)for(let x=0;x<24;x++){const h=Math.sin((y+1)*12.9898+(x+1)*78.233)*43758.5453;if(h-Math.floor(h)<.2){const cell=document.createElement('i');cell.style.left=(x*88+20)+'px';cell.style.top=(y*88+20)+'px';ghost.append(cell)}}
function titleFor(s){const m=s.match(/^\s*title:\s*(.+)$/m);if(m)return m[1].trim().replace(/^['"]|['"]$/g,'');if(/^\s*erDiagram\b/m.test(s))return 'Entity relationship diagram';return 'Mermaid diagram'}

function updateTheme(){document.documentElement.dataset.theme=theme;$('theme').textContent=theme==='dark'?'Light theme':'Dark theme';localStorage.setItem('erd-studio-theme',theme)}
updateTheme();
function clean(s){return s.trim().replace(/^\s*```(?:mermaid)?\s*\n/i,'').replace(/\n\s*```\s*$/,'').trim()}
function setCode(s,name){editor.value=s;title=name||titleFor(clean(s));updateLines();render()}
function updateLines(){$('line-count').textContent=editor.value.split('\n').length+' lines'}
editor.addEventListener('input',updateLines);
function config(){const dark=theme==='dark';return {startOnLoad:false,securityLevel:'strict',maxTextSize:500000,maxEdges:3000,theme:'base',fontFamily:'Arial, system-ui, sans-serif',themeVariables:{darkMode:dark,background:dark?'#101218':'#f0f3f8',primaryColor:dark?'#232a35':'#ffffff',primaryTextColor:dark?'#f0f4ff':'#182132',primaryBorderColor:dark?'#90a3c5':'#526581',secondaryColor:dark?'#2c3544':'#e5ecf9',tertiaryColor:dark?'#1a202a':'#f6f8fc',lineColor:dark?'#99a9c4':'#5e708c',textColor:dark?'#eef2fa':'#182132',edgeLabelBackground:dark?'#161b23':'#f0f3f8',fontSize:'14px',attributeBackgroundColorOdd:dark?'#252b36':'#fff',attributeBackgroundColorEven:dark?'#1e242e':'#edf1f8'},er:{useMaxWidth:false,diagramPadding:28,layoutDirection:'TB',entityPadding:12,fontSize:13,stroke:dark?'#96abc8':'#536781',fill:dark?'#232a35':'#fff'}}}
function status(msg){$('selected').textContent=msg}
function readSource(s){const names=[],edges=[];let inBlock=false;for(let line of s.split('\n')){line=line.trim();if(!line||line.startsWith('%%'))continue;if(inBlock){if(line==='}')inBlock=false;continue}let m=line.match(/^\s*(?:"([^"]+)"|([\w-]+))(?:\s*\[[^\]]+\])?\s*\{/);if(m){names.push(m[1]??m[2]);inBlock=true;continue}m=line.match(/^(?:"([^"]+)"|([\w-]+))\s+(\S*(?:--|\.\.)\S*)\s+(?:"([^"]+)"|([\w-]+))\s*:/);if(m){let a=m[1]??m[2],b=m[4]??m[5];edges.push([a,b]);if(!names.includes(a))names.push(a);if(!names.includes(b))names.push(b)}}return {names:[...new Set(names)],edges}}
function nodeTitle(n){const t=n.querySelector('.label.name, .nodeLabel, .entityLabel, .entity-name');return t?.textContent?.trim()||n.querySelector('text')?.textContent?.trim()||''}
function discoverNodes(){return [...svg.querySelectorAll('g.nodes > g.node, g.entity, g.node')].filter((n,i,a)=>!a.some(m=>m!==n&&m.contains(n)))}
function mapNodes(){const parsed=readSource(currentSource);relations=parsed.edges;const nodes=discoverNodes();tables=nodes.map(n=>{let label=nodeTitle(n);let raw=n.id||'';let name=parsed.names.find(x=>label===x)||parsed.names.find(x=>raw===x||raw.replace(/^entity-/,'').replace(/-[0-9]+$/,'')===x)||parsed.names.find(x=>label.startsWith(x+' '))||label||raw.replace(/^entity-/,'').replace(/-[0-9]+$/,'');return {name,n}}).filter(x=>x.name);for(const t of tables){t.n.classList.add('erd-node');t.n.addEventListener('click',e=>{e.stopPropagation();if(!dragged)selectTable(t,false)})}const list=$('table-list');list.replaceChildren();for(const name of [...new Set(tables.map(t=>t.name))].sort((a,b)=>a.localeCompare(b))){const opt=document.createElement('option');opt.value=name;list.append(opt)}$('stats').textContent=parsed.names.length?parsed.names.length+' tables · '+relations.length+' relationships':tables.length+' elements';}
function size(){const r=canvas.getBoundingClientRect();return {w:Math.max(r.width,1),h:Math.max(r.height,1),x:r.left,y:r.top}}
function fitBounds(){const {w,h}=size(),scale=Math.max(initial[2]/w,initial[3]/h)*1.035;const vw=w*scale,vh=h*scale;return [initial[0]+(initial[2]-vw)/2,initial[1]+(initial[3]-vh)/2,vw,vh]}
function draw(v){view=v;svg.setAttribute('viewBox',v.join(' '));$('zoom-value').textContent=Math.round(fitBounds()[2]/v[2]*100)+'%'}
function cancelAnimation(){if(frame)cancelAnimationFrame(frame);frame=0;targetView=view?.slice()||null}
function setView(v,smooth=false){if(!svg)return;targetView=v.slice();if(!smooth||reduceMotion||!view){cancelAnimation();targetView=v.slice();draw(v.slice());return}if(frame)return;let prev=performance.now();function step(now){if(!svg||!targetView){frame=0;return}const dt=Math.min(50,Math.max(1,now-prev));prev=now;const a=1-Math.exp(-dt/40);const next=view.map((n,i)=>n+(targetView[i]-n)*a);const done=next.every((n,i)=>Math.abs(n-targetView[i])<Math.max(.00001,targetView[2]*.00004));draw(done?targetView.slice():next);frame=done?0:requestAnimationFrame(step)}frame=requestAnimationFrame(step)}
function clearSelect(){selected=null;selectionPoint=null;diagram.querySelectorAll('.selected-node,.related-edge,.dimmed').forEach(e=>e.classList.remove('selected-node','related-edge','dimmed'));status('')}
function fit(){if(svg&&initial){clearSelect();setView(fitBounds(),true)}}
function point(x,y,v=view){const r=size();return {x:v[0]+(x-r.x)/r.w*v[2],y:v[1]+(y-r.y)/r.h*v[3]}}
function zoom(f,x,y){if(!svg||!initial)return;const v=targetView||view, r=size(), base=fitBounds()[2];const w=Math.max(base/500,Math.min(base*8,v[2]*f)),h=w*r.h/r.w;let p;if(selectionPoint){p=selectionPoint;setView([p.x-w/2,p.y-h/2,w,h],true)}else{const px=Math.max(0,Math.min(1,(x-r.x)/r.w)),py=Math.max(0,Math.min(1,(y-r.y)/r.h));p={x:v[0]+px*v[2],y:v[1]+py*v[3]};setView([p.x-px*w,p.y-py*h,w,h],true)}}
function centerZoom(f){const r=size();const p=lastPointer||{x:r.x+r.w/2,y:r.y+r.h/2};zoom(f,p.x,p.y)}
function pan(dx,dy,smooth=true){if(!svg)return;const r=size(),v=smooth?(targetView||view):view;setView([v[0]+dx*v[2]/r.w,v[1]+dy*v[3]/r.h,v[2],v[3]],smooth)}
new ResizeObserver(()=>{if(!svg||!view)return;const r=size();if(previousCanvasSize&&Math.abs(r.w-previousCanvasSize.w)<1&&Math.abs(r.h-previousCanvasSize.h)<1)return;const old=previousCanvasSize||r;previousCanvasSize=r;const v=view.slice(),scale=v[2]/old.w;const w=r.w*scale,h=r.h*scale;setView([v[0]+(v[2]-w)/2,v[1]+(v[3]-h)/2,w,h]);}).observe(canvas);
function selectTable(t,jump){clearSelect();selected=t.name;const related=new Set([t.name]);for(let [a,b] of relations){if(a===t.name)related.add(b);if(b===t.name)related.add(a)}for(let item of tables){item.n.classList.toggle('dimmed',!related.has(item.name));if(item===t)item.n.classList.add('selected-node')}const edges=[...svg.querySelectorAll('g.edgePath, g.edge, path.relationshipLine, path.flowchart-link')];for(let e of edges){let id=(e.id+' '+(e.getAttribute('data-id')||'')+' '+(e.getAttribute('class')||''));if(id.includes(t.n.id))e.classList.add('related-edge');else e.classList.add('dimmed')}status(t.name+' · '+(related.size-1)+' connected tables');let r=t.n.getBoundingClientRect(),p=point(r.x,r.y),q=point(r.right,r.bottom);selectionPoint={x:(p.x+q.x)/2,y:(p.y+q.y)/2};if(jump){const c=size(),w=Math.max(Math.abs(q.x-p.x)*1.65,Math.abs(q.y-p.y)*1.65*c.w/c.h),h=w*c.h/c.w;setView([selectionPoint.x-w/2,selectionPoint.y-h/2,w,h],true)}}
async function render({keepView=false}={}){if(rendering)return;const s=clean(editor.value);if(!s){$('error').hidden=false;$('error').textContent='Paste Mermaid code before rendering.';return}rendering=true;$('render').disabled=true;$('render').textContent='Rendering…';$('error').hidden=true;const last=view&&initial?{x:(view[0]-initial[0])/initial[2],y:(view[1]-initial[1])/initial[3],w:view[2]/initial[2],h:view[3]/initial[3]}:null;const oldSelected=selected;
try{mermaid.initialize(config());await mermaid.parse(s);const out=await mermaid.render('erd-render-'+(++renderCount),s);const doc=new DOMParser().parseFromString(out.svg,'image/svg+xml');const node=doc.documentElement;if(node.nodeName!=='svg')throw Error('Renderer did not return SVG.');const vb=node.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);if(!vb||vb.length!==4||vb.some(n=>!Number.isFinite(n))||vb[2]<=0||vb[3]<=0)throw Error('Invalid diagram size.');diagram.replaceChildren(document.importNode(node,true));svg=diagram.querySelector('svg');svg.removeAttribute('style');svg.setAttribute('preserveAspectRatio','xMidYMid meet');svg.setAttribute('width','100%');svg.setAttribute('height','100%');cancelAnimation();currentSource=s;initial=vb;previousCanvasSize=size();view=fitBounds();targetView=view.slice();draw(view);$('empty').hidden=true;$('diagram-title').textContent=title;mapNodes();clearSelect();if(keepView&&last){setView([initial[0]+last.x*initial[2],initial[1]+last.y*initial[3],last.w*initial[2],last.h*initial[3]]);if(oldSelected){let t=tables.find(t=>t.name===oldSelected);if(t)selectTable(t,false)}}else {clearSelect();setView(fitBounds())}
}catch(e){$('error').hidden=false;$('error').textContent=e?.message||String(e);$('empty').hidden=!!svg;if(!svg)$('empty').innerHTML='<strong>Unable to render diagram</strong><span>Check the Mermaid code and try again.</span>';status('Diagram not updated.');$('workspace').classList.remove('hide-editor')}
finally{rendering=false;$('render').disabled=false;$('render').textContent='Render diagram'}}
$('render').onclick=()=>{title=titleFor(clean(editor.value));render()};
$('theme').onclick=()=>{theme=theme==='dark'?'light':'dark';updateTheme();if(currentSource){const unsaved=editor.value;editor.value=currentSource;render({keepView:true}).finally(()=>{editor.value=unsaved;updateLines()})}};
$('toggle-editor').onclick=()=>$('workspace').classList.toggle('hide-editor');$('close-editor').onclick=()=>$('workspace').classList.add('hide-editor');
$('zoom-in').onclick=()=>centerZoom(.72);$('zoom-out').onclick=()=>centerZoom(1.39);$('fit').onclick=fit;
async function toggleFullscreen(){const active=document.body.classList.contains('focus-mode');if(active){document.body.classList.remove('focus-mode');if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});return}document.body.classList.add('focus-mode');try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen()}catch{/* CSS focus mode works even in embedded browsers */}}
$('fullscreen').onclick=toggleFullscreen;
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('focus-mode')});
function findTable(){const q=$('search').value.trim().toLowerCase();if(!q){clearSelect();return}const t=tables.find(t=>t.name.toLowerCase()===q)||tables.find(t=>t.name.toLowerCase().includes(q));if(t){selectTable(t,true);$('search').value=t.name}else status('No matching table: '+q)}
$('find').onclick=findTable;$('search').addEventListener('keydown',e=>{if(e.key==='Enter')findTable();if(e.key==='Escape')clearSelect()});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(editor.value);$('copy').textContent='Copied';setTimeout(()=>$('copy').textContent='Copy',1300)}catch{editor.select()}};
$('export').onclick=()=>{if(!svg)return;const clone=svg.cloneNode(true);clone.setAttribute('viewBox',initial.join(' '));clone.setAttribute('width',initial[2]);clone.setAttribute('height',initial[3]);clone.querySelectorAll('.dimmed,.selected-node,.related-edge').forEach(e=>e.classList.remove('dimmed','selected-node','related-edge'));const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));const a=document.createElement('a');a.href=url;a.download='erd-diagram.svg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('import').onclick=()=>$('file').click();$('file').onchange=async()=>{const f=$('file').files[0];if(f)setCode(await f.text(),f.name.replace(/\.[^.]+$/,''));$('file').value=''};
$('example').onclick=()=>setCode(example,'Example ERD');
canvas.addEventListener('wheel',e=>{if(e.target.closest('.controls'))return;e.preventDefault();lastPointer={x:e.clientX,y:e.clientY};const mult=e.deltaMode===1?16:e.deltaMode===2?size().h:1;const dy=e.deltaY*mult,dx=e.deltaX*mult;if(e.ctrlKey||e.metaKey){const speed=e.shiftKey?.0052:.0018;zoom(Math.exp(Math.max(-1.6,Math.min(1.6,dy*speed))),e.clientX,e.clientY)}else if(e.shiftKey&&!dx)pan(dy,0);else pan(dx,dy)},{passive:false});
canvas.addEventListener('pointermove',e=>{lastPointer={x:e.clientX,y:e.clientY}});canvas.addEventListener('pointerleave',()=>{lastPointer=null});canvas.addEventListener('click',e=>{if(!dragged&&!e.target.closest('.controls,.erd-node'))clearSelect()});
function metrics(){let p=[...pointers.values()];if(p.length===1)return{x:p[0].x,y:p[0].y,d:0};if(p.length>1)return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};return null}
canvas.addEventListener('pointerdown',e=>{if(!svg||e.target.closest('button,.controls'))return;if(e.pointerType==='mouse'&&e.button!==0)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){dragged=false;cancelAnimation()}gesture=metrics();canvas.classList.add('drag')});
window.addEventListener('pointermove',e=>{if(!svg||!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const now=metrics();if(gesture&&now){if(Math.abs(now.x-gesture.x)+Math.abs(now.y-gesture.y)>2||now.d>0)dragged=true;pan(gesture.x-now.x,gesture.y-now.y,false);if(now.d&&gesture.d)zoom(gesture.d/now.d,now.x,now.y)}gesture=now});
function up(e){pointers.delete(e.pointerId);gesture=metrics();if(!pointers.size)canvas.classList.remove('drag')}window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);canvas.addEventListener('dblclick',e=>{if(!e.target.closest('button'))zoom(.7,e.clientX,e.clientY)});
document.addEventListener('keydown',e=>{const editing=e.target.closest?.('input,textarea,[contenteditable]');if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='f'){e.preventDefault();toggleFullscreen();return}if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('render').click();return}if(e.key==='Escape'){if(document.body.classList.contains('focus-mode'))toggleFullscreen();else clearSelect();return}if(editing)return;if(['+','=','-','_'].includes(e.key)){e.preventDefault();centerZoom(e.key==='+'||e.key==='='?.78:1.28)}if(e.key==='0'){e.preventDefault();fit()}},{capture:true});
setCode(example,'Example diagram');
