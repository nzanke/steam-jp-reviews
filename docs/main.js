(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cache={},N=100;
const IMG='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/';
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),f=n=>n.toLocaleString('ja-JP'),p2=n=>String(n).padStart(2,'0');
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s:・!?\-–—―~〜～'’"“”®™©.,、。]/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt()-96));
const KIND={4:'DLC',6:'ソフト',11:'サウンドトラック'},TABS=['release','written','sales','search'];
let idx,TN={},W=[],S={tab:'release',y:'',m:'',w:'',t:[]},sort=['n',1],shown=N,open='',cur=[],token=0;
const get=u=>cache[u]||=fetch(`data/${u}.json?t=${encodeURIComponent(idx.updated)}`).then(r=>r.ok?r.json():{});
// 表示の状態はURLに残す：#release/2026-11/19,492　#sales/2026-12-08　#search/all
function read(){const h=location.hash.slice(1).split('/'),[y,m]=(h[1]||'').split('-'),tab=TABS.includes(h[0])?h[0]:'release';
  if(tab!==S.tab&&!('n'===sort[0]))sort=['n',1];
  S={...S,tab,t:(h[2]||'').split(',').filter(t=>TN[t])};
  if(tab==='sales')S.w=h[1]==='all'||W.includes(h[1])?h[1]:W.at(-1);
  else if(tab!=='search'||!S.y){S.y=y==='all'||idx.years.includes(y)?y:idx.years.at(-1);S.m=/^(0[1-9]|1[0-2])$/.test(m||'')?m:''}}
function go(o){const n={...S,...o};location.hash=`${n.tab}/${n.tab==='sales'?n.w||W.at(-1):n.tab==='search'?'all':n.y+(n.m?'-'+n.m:'')}${n.t.length?'/'+n.t.join(','):''}`}
const wk=w=>{const a=new Date(w+'T00:00Z'),b=new Date(+a+6*864e5),s=x=>x.getUTCMonth()+1+'/'+x.getUTCDate();return s(a)+'〜'+s(b)},w0=w=>+w.slice(5,7)+'/'+ +w.slice(8)+'〜';
const lastM=y=>y===idx.updated.slice(0,4)?+idx.updated.slice(5,7):12;
function step(d){if((S.tab==='sales'?S.w:S.y)==='all')return;
  if(S.tab==='sales'){const w=W[W.indexOf(S.w)+d];return w&&{w}}
  let y=S.y,i=idx.years.indexOf(y);
  if(!S.m)return idx.years[i+d]&&{y:idx.years[i+d]};
  let m=+S.m+d;if(m<1){y=idx.years[i-1];m=12}else if(m>lastM(y)){y=idx.years[i+1];m=1}
  return y&&{y,m:p2(m)}}
const val={s:x=>x.c/x.a,l:x=>x.c||999,n:x=>x.r,t:x=>x.g[0],d:x=>x.g[1],c:x=>x.c,p:x=>x.p/x.c,a:x=>x.a||0};
async function draw(){
  const me=++token,sales=S.tab==='sales',all=S.tab==='search',tot=all||(sales?S.w:S.y)==='all',rel=!sales&&(S.tab==='release'||tot);let L,wait=false,name;
  if(sales&&tot){const[D,T]=await Promise.all([get('s-all'),S.t.length||open==='tag'?get('t-sall'):{}]);if(me!==token)return;name='全ての期間';
    L=D.map(([id,c,p,...g])=>({id,c,p,g,t:T[id]||[]}))}
  else if(sales){const D=await get('s-'+S.w.slice(0,4));if(me!==token)return;name=`${S.w.slice(0,4)}年 ${wk(S.w)}`;
    L=D.weeks[S.w].map(([id,last,cw],i)=>({id,c:last,p:cw,r:i+1,g:D.games[id],t:D.tags[id]||[]}))}
  else if(tot){const[D,T]=await Promise.all([get('all'),S.t.length||open==='tag'?get('t-all'):{}]);if(me!==token)return;name='全ての期間';
    L=D.map(([id,c,p,a,...g])=>({id,c,p,a,g,t:T[id]||[]}))}
  else{const[D,T]=await Promise.all([get(S.y),get('t-'+S.y)]);if(me!==token)return;
    const key=S.y+(S.m?'-'+S.m:'');name=S.y+'年'+(S.m?+S.m+'月':'');
    L=(rel?D.release.filter(x=>D.games[x[0]][1].startsWith(key)):D.written[key]||[]).map(([id,c,p,a])=>({id,c,p,a,g:D.games[id],t:T[id]||[]}));
    wait=!rel&&S.y>='2010'&&!(D.written[S.y]||[]).length}
  $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===S.tab));
  ['#prev','#perb','#next'].forEach(b=>$(b).hidden=all);$('#q').hidden=!all;$('.ctl').classList.toggle('all',all);
  $('#pert').textContent=tot?'全ての期間':sales?S.w.slice(0,4)+'年'+w0(S.w):name;$('#tagt').textContent=S.t.length?`タグ${S.t.length}個`:'なし';
  if(!all){$('#prev').disabled=!step(-1);$('#next').disabled=!step(1)}
  if(S.t.length)L=L.filter(x=>S.t.every(t=>x.t.includes(+t)));
  cur=L;if(!sales||tot)L.forEach((x,i)=>x.r=i&&x.c===L[i-1].c?L[i-1].r:i+1);
  const q=all?norm($('#q').value.trim()):'';if(q)L=L.filter(x=>norm(x.g[0]).includes(q));
  const C=$('th.c button');C.dataset.k=sales&&!tot?'l':'c';C.innerHTML=sales?tot?'ランク<br>イン':'前の週':'日本語<br>レビュー';$('th.p button').textContent=sales?tot?'最高位':'連続':'好評率';
  $('[data-k=s]').hidden=!rel;
  if(sales&&sort[0]===(tot?'l':'c'))sort=['n',1];
  const v=sales&&sort[0]==='p'?x=>x.p:val[sort[0]],co=new Intl.Collator('ja');
  L=[...L].sort((a,b)=>(sort[0]==='t'?co.compare(v(a),v(b)):v(a)<v(b)?-1:v(a)>v(b)?1:0)*sort[1]||a.r-b.r);
  $$('thead button').forEach(b=>{const on=b.dataset.k===sort[0];b.classList.toggle('on',on&&sort[0]!=='n');b.classList.toggle('up',sort[1]>0);
    if(b.parentNode.querySelectorAll('button:not([hidden])').length<2)b.parentNode.ariaSort=on?sort[1]>0?'ascending':'descending':null});
  $('#lead').textContent=(sales?tot?'日本の週間売上順位で、100位以内に入った週の数':`${name}の、日本の週間売上順位`:tot?`全期間の日本語レビューの累計`:rel?`${name}に発売されたゲームの、日本語レビューの累計`:`${name}に書かれた日本語レビューの件数`)+`（${f(L.length)}本）`;
  $('#sel').hidden=!S.t.length;$('#sel').innerHTML=S.t.map(t=>`<button class="chip on" data-t="${t}" aria-label="${esc(TN[t])}を外す">${esc(TN[t])}　×</button>`).join('')+'<button class="chip clr" data-t="">すべて外す</button>';
  $('th.a').hidden=!rel;
  const pc=v=>v<.005?'1%未満':Math.round(v*100)+'%';
  $('#list').innerHTML=L.slice(0,shown).map(x=>`<tr><td class="n">${x.r}</td><td class="t"><a class="g" href="https://store.steampowered.com/app/${x.id}/" target="_blank" rel="noopener">${x.g[3]?`<img loading="lazy" alt="" src="${IMG+x.g[3]}">`:'<i></i>'}<span><b>${esc(x.g[0])}</b><small>${x.g[1].replace(/-0?/g,'/')}${x.g[2]?' <span>早期アクセス中</span>':''}${sales&&KIND[x.g[4]]?` <span>${KIND[x.g[4]]}</span>`:''}</small></span></a></td><td class="c">${sales?tot?f(x.c)+'週':x.c?x.c+'位':'－':f(x.c)}${rel?`<small>${pc(x.c/x.a)}</small>`:''}</td><td class="p">${sales?x.p+(tot?'位':'週'):Math.round(x.p/x.c*100)+'%'}</td>${rel?`<td class="a">${f(x.a)}</td>`:''}</tr>`).join('')||`<tr><td class="empty" colspan="5">${wait?'この年は集計中です':'該当するゲームはありません'}</td></tr>`;
  $('#more').hidden=L.length<=shown;
  if(open)panel(true)}
// 期間と絞り込みは、同じ1つのパネルを切り替えて使う
function chips(){const q=norm($('#tq').value.trim()),n={};cur.forEach(x=>x.t.forEach(t=>n[t]=(n[t]||0)+1));
  const all=Object.keys(n).filter(t=>TN[t]&&!S.t.includes(t)&&(!q||norm(TN[t]).includes(q))).sort((a,b)=>n[b]-n[a]),show=q?all:all.slice(0,40);
  $('#tl').innerHTML=S.t.map(t=>`<button class="chip on" data-t="${t}">${esc(TN[t])}</button>`).join('')+show.map(t=>`<button class="chip" data-t="${t}">${esc(TN[t])}<small>${f(n[t])}</small></button>`).join('')||'該当するタグはありません'}
function panel(keep){
  const P=$('#panel'),top=P.scrollTop;P.hidden=!open;
  $('#perb').ariaExpanded=open==='per';$('#tagb').ariaExpanded=open==='tag';
  if(open==='per'&&S.tab==='sales'){const Y=S.w==='all'?'':S.w.slice(0,4),ys=[...new Set(W.map(w=>w.slice(0,4)))].reverse();
    P.innerHTML=`<div class="grid m"><button class="all${Y?'':' on'}" data-all="">全ての期間</button></div>`+(Y?`<h3>${Y}年の週（火曜始まり）</h3><div class="grid w">${W.filter(w=>w.startsWith(Y)).reverse().map(w=>`<button data-w="${w}"${w===S.w?' class="on"':''}>${w0(w)}</button>`).join('')}</div>`:'')+`<h3>年</h3><div class="grid">${ys.map(y=>`<button data-sy="${y}"${y===Y?' class="on"':''}>${y}</button>`).join('')}</div>`}
  else if(open==='per'){const l=lastM(S.y);
    const al=S.y==='all';P.innerHTML=`<div class="grid m"><button class="all${al?' on':''}" data-all="">全ての期間</button></div>`+(al?'':`<h3>${S.y}年の月</h3><div class="grid m"><button class="all${S.m?'':' on'}" data-m="">年間</button>${Array.from({length:12},(_,i)=>`<button data-m="${p2(i+1)}"${i>=l?' disabled':''}${S.m===p2(i+1)?' class="on"':''}>${i+1}月</button>`).join('')}</div>`)+`<h3>年</h3><div class="grid">${[...idx.years].reverse().map(y=>`<button data-y="${y}"${y===S.y?' class="on"':''}>${y}</button>`).join('')}</div>`}
  if(open==='tag'){if(!keep||!$('#tq')){P.innerHTML='<input id="tq" type="search" placeholder="タグを探す（例：ローグライク）" aria-label="タグを探す"><div class="chips" id="tl"></div>';$('#tq').oninput=chips}chips()}
  if(keep)P.scrollTop=top}
const toggle=k=>{open=open===k?'':k;panel();if(open==='tag')draw()};
const tog=t=>go({t:t?S.t.includes(t)?S.t.filter(x=>x!==t):[...S.t,t]:[]});
(async()=>{idx=await(await fetch('data/index.json?'+Date.now())).json();[TN,W]=await Promise.all([get('tags'),get('s-weeks')]);$('#upd').textContent=idx.updated;
  const re=()=>{shown=N;draw()};
  $$('nav button').forEach(b=>b.onclick=()=>{open='';panel();go({tab:b.dataset.tab})});
  $('#prev').onclick=()=>go(step(-1));$('#next').onclick=()=>go(step(1));
  $('#perb').onclick=()=>toggle('per');$('#tagb').onclick=()=>toggle('tag');
  $('#panel').onclick=e=>{const d=e.target.closest('button')?.dataset;if(!d)return;
    if('all'in d){open='';panel();go(S.tab==='sales'?{w:'all'}:{y:'all',m:''})}else if('w'in d){open='';panel();go({w:d.w})}else if('sy'in d)go({w:W.findLast(w=>w.startsWith(d.sy))});else if('m'in d){open='';panel();go({m:d.m})}else if('y'in d)go({y:d.y,m:S.m&&+S.m>lastM(d.y)?'':S.m});else tog(d.t)};
  $('#sel').onclick=e=>{const b=e.target.closest('button');b&&tog(b.dataset.t)};
  document.addEventListener('click',e=>{if(open&&e.target.isConnected&&!e.target.closest('#panel,.seg,#sel')){open='';panel()}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open){open='';panel()}});
  $$('thead button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;sort=sort[0]===k&&k!=='n'?[k,-sort[1]]:[k,'ntl'.includes(k)||k==='p'&&S.tab==='sales'&&S.w==='all'?1:-1];re()});
  $('#q').oninput=re;$('#more').onclick=()=>{shown+=N;draw()};
  onhashchange=()=>{read();re()};read();draw()})()
})();
