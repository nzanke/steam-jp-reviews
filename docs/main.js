(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cache={},N=100;
const IMG='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/';
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),f=n=>n.toLocaleString('ja-JP'),p2=n=>String(n).padStart(2,'0');
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt()-96));
let idx,TN={},S={tab:'release',y:'',m:'',t:[]},sort=['n',1],shown=N,open='',cur=[],token=0;
const get=u=>cache[u]||=fetch(`data/${u}.json?t=${encodeURIComponent(idx.updated)}`).then(r=>r.ok?r.json():{});
// 表示の状態はURLに残す：#release/2026-11/19,492
function read(){const h=location.hash.slice(1).split('/'),[y,m]=(h[1]||'').split('-');
  S={tab:h[0]==='written'?'written':'release',y:idx.years.includes(y)?y:idx.years.at(-1),m:/^(0[1-9]|1[0-2])$/.test(m||'')?m:'',t:(h[2]||'').split(',').filter(t=>TN[t])}}
function go(o){const n={...S,...o};location.hash=`${n.tab}/${n.y}${n.m?'-'+n.m:''}${n.t.length?'/'+n.t.join(','):''}`}
const lastM=y=>y===idx.updated.slice(0,4)?+idx.updated.slice(5,7):12;
function step(d){let y=S.y,i=idx.years.indexOf(y);
  if(!S.m)return idx.years[i+d]&&{y:idx.years[i+d]};
  let m=+S.m+d;if(m<1){y=idx.years[i-1];m=12}else if(m>lastM(y)){y=idx.years[i+1];m=1}
  return y&&{y,m:p2(m)}}
const val={n:x=>x.r,t:x=>x.g[0],d:x=>x.g[1],c:x=>x.c,p:x=>x.p/x.c,a:x=>x.a||0};
async function draw(){
  const me=++token,[D,T]=await Promise.all([get(S.y),get('t-'+S.y)]);if(me!==token)return;
  const key=S.y+(S.m?'-'+S.m:''),rel=S.tab==='release',name=S.y+'年'+(S.m?+S.m+'月':'');
  if(!rel&&sort[0]==='a')sort=['n',1];
  $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===S.tab));
  $('#pert').textContent=name;$('#tagt').textContent=S.t.length?`タグ${S.t.length}個`:'なし';
  $('#prev').disabled=!step(-1);$('#next').disabled=!step(1);
  let L=(rel?D.release.filter(x=>D.games[x[0]][1].startsWith(key)):D.written[key]||[]).map(([id,c,p,a])=>({id,c,p,a,g:D.games[id],t:T[id]||[]}));
  if(S.t.length)L=L.filter(x=>S.t.every(t=>x.t.includes(+t)));
  cur=L;L.forEach((x,i)=>x.r=i&&x.c===L[i-1].c?L[i-1].r:i+1);
  const q=norm($('#q').value.trim());if(q)L=L.filter(x=>norm(x.g[0]).includes(q));
  const v=val[sort[0]],co=new Intl.Collator('ja');
  L=[...L].sort((a,b)=>(sort[0]==='t'?co.compare(v(a),v(b)):v(a)<v(b)?-1:v(a)>v(b)?1:0)*sort[1]||a.r-b.r);
  $$('thead button').forEach(b=>{const on=b.dataset.k===sort[0];b.classList.toggle('on',on&&sort[0]!=='n');b.classList.toggle('up',sort[1]>0);
    if(b.parentNode.children.length<2)b.parentNode.ariaSort=on?sort[1]>0?'ascending':'descending':null});
  $('#lead').textContent=(rel?`${name}に発売されたゲームの、日本語レビューの累計`:`${name}に書かれた日本語レビューの件数`)+`（${f(L.length)}本）`;
  $('#sel').hidden=!S.t.length;$('#sel').innerHTML=S.t.map(t=>`<button class="chip on" data-t="${t}" aria-label="${esc(TN[t])}を外す">${esc(TN[t])}　×</button>`).join('')+'<button class="chip clr" data-t="">すべて外す</button>';
  $('th.a').hidden=!rel;
  const wait=!rel&&!q&&S.y>='2010'&&!(D.written[S.y]||[]).length;
  $('#list').innerHTML=L.slice(0,shown).map(x=>`<tr><td class="n">${x.r}</td><td class="t"><a class="g" href="https://store.steampowered.com/app/${x.id}/" target="_blank" rel="noopener">${x.g[3]?`<img loading="lazy" alt="" src="${IMG+x.g[3]}">`:'<i></i>'}<span><b>${esc(x.g[0])}</b><small>${x.g[1].replace(/-0?/g,'/')}${x.g[2]?' <span>早期アクセス中</span>':''}</small></span></a></td><td class="c">${f(x.c)}</td><td class="p">${Math.round(x.p/x.c*100)}%</td>${rel?`<td class="a">${f(x.a)}</td>`:''}</tr>`).join('')||`<tr><td class="empty" colspan="5">${wait?'この年は集計中です':'該当するゲームはありません'}</td></tr>`;
  $('#more').hidden=L.length<=shown;
  if(open)panel(true)}
// 期間と絞り込みは、同じ1つのパネルを切り替えて使う
function chips(){const q=norm($('#tq').value.trim()),n={};cur.forEach(x=>x.t.forEach(t=>n[t]=(n[t]||0)+1));
  const all=Object.keys(n).filter(t=>TN[t]&&!S.t.includes(t)&&(!q||norm(TN[t]).includes(q))).sort((a,b)=>n[b]-n[a]),show=q?all:all.slice(0,40);
  $('#tl').innerHTML=S.t.map(t=>`<button class="chip on" data-t="${t}">${esc(TN[t])}</button>`).join('')+show.map(t=>`<button class="chip" data-t="${t}">${esc(TN[t])}<small>${f(n[t])}</small></button>`).join('')||'該当するタグはありません'}
function panel(keep){
  const P=$('#panel'),top=P.scrollTop;P.hidden=!open;
  $('#perb').ariaExpanded=open==='per';$('#tagb').ariaExpanded=open==='tag';
  if(open==='per'){const l=lastM(S.y);
    P.innerHTML=`<h3>${S.y}年の月</h3><div class="grid m"><button class="all${S.m?'':' on'}" data-m="">年間</button>${Array.from({length:12},(_,i)=>`<button data-m="${p2(i+1)}"${i>=l?' disabled':''}${S.m===p2(i+1)?' class="on"':''}>${i+1}月</button>`).join('')}</div><h3>年</h3><div class="grid">${[...idx.years].reverse().map(y=>`<button data-y="${y}"${y===S.y?' class="on"':''}>${y}</button>`).join('')}</div>`}
  if(open==='tag'){if(!keep||!$('#tq')){P.innerHTML='<input id="tq" type="search" placeholder="タグを探す（例：ローグライク）" aria-label="タグを探す"><div class="chips" id="tl"></div>';$('#tq').oninput=chips}chips()}
  if(keep)P.scrollTop=top}
const toggle=k=>{open=open===k?'':k;panel()};
const tog=t=>go({t:t?S.t.includes(t)?S.t.filter(x=>x!==t):[...S.t,t]:[]});
(async()=>{idx=await(await fetch('data/index.json?'+Date.now())).json();TN=await get('tags');$('#upd').textContent=idx.updated;
  const re=()=>{shown=N;draw()};
  $$('nav button').forEach(b=>b.onclick=()=>go({tab:b.dataset.tab}));
  $('#prev').onclick=()=>go(step(-1));$('#next').onclick=()=>go(step(1));
  $('#perb').onclick=()=>toggle('per');$('#tagb').onclick=()=>toggle('tag');
  $('#panel').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;
    if('m'in d){open='';panel();go({m:d.m})}else if('y'in d)go({y:d.y,m:S.m&&+S.m>lastM(d.y)?'':S.m});else tog(d.t)};
  $('#sel').onclick=e=>{const b=e.target.closest('button');b&&tog(b.dataset.t)};
  document.addEventListener('click',e=>{if(open&&e.target.isConnected&&!e.target.closest('#panel,.seg,#sel')){open='';panel()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){open='';panel()}});
  $$('thead button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;sort=sort[0]===k&&k!=='n'?[k,-sort[1]]:[k,k==='n'||k==='t'?1:-1];re()});
  $('#q').oninput=re;$('#more').onclick=()=>{shown+=N;draw()};
  onhashchange=()=>{read();re()};read();draw()})()
})();
