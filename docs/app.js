const $=s=>document.querySelector(s),V=document.currentScript.src.split('?')[1]||'',cache={},N=100;
const IMG='https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/';
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';'),f=n=>n.toLocaleString('ja-JP');
let idx,S={tab:'release',y:'',m:''},shown=N;
const load=y=>cache[y]||=fetch(`data/${y}.json?t=${encodeURIComponent(idx.updated)}`).then(r=>r.json());
function read(){const h=location.hash.slice(1).split('/');S.tab=h[0]==='written'?'written':'release';
  const [y,m]=(h[1]||'').split('-');S.y=idx.years.includes(y)?y:idx.years.at(-1);S.m=/^(0[1-9]|1[0-2])$/.test(m||'')?m:''}
function go(o){Object.assign(S,o);location.hash=`${S.tab}/${S.y}${S.m?'-'+S.m:''}`}
// 選べる月：今年は今月まで
const lastM=y=>y===idx.updated.slice(0,4)?+idx.updated.slice(5,7):12;
function step(d){let y=S.y,i=idx.years.indexOf(y);
  if(!S.m){const t=idx.years[i+d];return t&&{y:t}}
  let m=+S.m+d;if(m<1){y=idx.years[i-1];m=12}else if(m>lastM(y)){y=idx.years[i+1];m=1}
  return y&&{y,m:String(m).padStart(2,'0')}}
async function draw(){
  const key=S.y+(S.m?'-'+S.m:''),D=await load(S.y);
  if(key!==S.y+(S.m?'-'+S.m:''))return;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===S.tab));
  $('#year').value=S.y;
  $('#month').innerHTML='<option value="">年間</option>'+Array.from({length:lastM(S.y)},(_,i)=>`<option value="${String(i+1).padStart(2,'0')}">${i+1}月</option>`).join('');
  $('#month').value=S.m;$('#prev').disabled=!step(-1);$('#next').disabled=!step(1);
  const rel=S.tab==='release';
  let L=rel?D.release.filter(x=>D.games[x[0]][1].startsWith(key)):D.written[key]||[];
  let last=0;L=L.map((x,i)=>{if(!i||x[1]<L[i-1][1])last=i+1;return[last,...x]});
  const name=S.y+'年'+(S.m?+S.m+'月':''),q=$('#q').value.trim().toLowerCase();
  $('#lead').textContent=rel?`${name}に発売されたゲームの、日本語レビューの累計`:`${name}に書かれた日本語レビューの件数`;
  if(q)L=L.filter(x=>D.games[x[1]][0].toLowerCase().includes(q));
  $('table').classList.toggle('w',!rel);document.querySelector('th.a').hidden=!rel;
  $('#list').innerHTML=L.slice(0,shown).map(([r,id,c,p,t])=>{const g=D.games[id];
    return `<tr><td class="n">${r}</td><td class="t"><a class="g" href="https://store.steampowered.com/app/${id}/" target="_blank" rel="noopener">${g[3]?`<img loading="lazy" alt="" src="${IMG+g[3]}">`:'<i></i>'}<span><b>${esc(g[0])}</b><small>${g[1].replace(/-0?/g,'/')}${g[2]?' <span>早期アクセス中</span>':''}</small></span></a></td><td class="c">${f(c)}</td><td class="p">${Math.round(p/c*100)}%</td>${rel?`<td class="a">${f(t)}</td>`:''}</tr>`}).join('')||`<tr><td class="empty" colspan="5">${!rel&&!q&&S.y>='2010'&&!(D.written[S.y]||[]).length?'この年は集計中です':'該当するゲームはありません'}</td></tr>`;
  $('#more').hidden=L.length<=shown}
(async()=>{idx=await(await fetch('data/index.json?'+Date.now())).json();$('#upd').textContent=idx.updated;
  $('#year').innerHTML=[...idx.years].reverse().map(y=>`<option value="${y}">${y}年</option>`).join('');
  const re=()=>{shown=N;draw()};
  document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go({tab:b.dataset.tab}));
  $('#year').onchange=e=>go({y:e.target.value,m:S.m&&+S.m>lastM(e.target.value)?'':S.m});$('#month').onchange=e=>go({m:e.target.value});
  $('#prev').onclick=()=>go(step(-1));$('#next').onclick=()=>go(step(1));$('#q').oninput=re;$('#more').onclick=()=>{shown+=N;draw()};
  onhashchange=()=>{read();re()};read();draw()})();
