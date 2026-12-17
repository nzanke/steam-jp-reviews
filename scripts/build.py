"""data/games.json から、年ごとの docs/data/<年>.json を作る。画像の場所は data/images.json に溜めて使い回す。"""
import json, os, re, subprocess, time, urllib.parse
from datetime import datetime, timedelta, timezone
JST = timezone(timedelta(hours=9)); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a); G = json.load(open(P('data', 'games.json')))
IMG = json.load(open(P('data', 'images.json'))) if os.path.exists(P('data', 'images.json')) else {}
MIN_REL, MIN_WR = 10, 5
d = lambda t: datetime.fromtimestamp(t, JST).strftime('%Y-%m-%d')
years = sorted({y for g in G.values() for y, v in g.get('y', {}).items() if v[0]} | {d(g['s'])[:4] for g in G.values() if g.get('s') and g.get('c', [0])[0] >= MIN_REL}); now = datetime.now(JST); out = {}
for Y in years:
    rel = [[int(k), g['c'][0], g['c'][1], g['t'], d(g['s'])] for k, g in G.items() if g.get('c', [0])[0] >= MIN_REL and g.get('s') and d(g['s'])[:4] == Y]
    rel.sort(key=lambda x: -x[1])
    wr = {Y: [[int(k), *g['y'][Y]] for k, g in G.items() if g.get('y', {}).get(Y, [0])[0] >= MIN_WR]}
    for m in range(1, 13):
        key = f'{Y}-{m:02d}'; v = [[int(k), *g['m'][key]] for k, g in G.items() if g.get('m', {}).get(key, [0])[0] >= MIN_WR]
        if v: wr[key] = v
    wr = {k: sorted(v, key=lambda x: -x[1]) for k, v in wr.items()}
    out[Y] = (rel, wr)
SL = json.load(open(P('data', 'sellers.json')))
used = set(SL['items']) | {k for k, g in G.items() if g.get('c', [0])[0] >= MIN_REL} | {str(x[0]) for rel, wr in out.values() for v in [rel, *wr.values()] for x in v}
new = [k for k in used if k not in IMG]
for i in range(0, len(new), 100):
    q = {"ids": [{"appid": int(a)} for a in new[i:i + 100]], "context": {"language": "japanese", "country_code": "JP"}, "data_request": {"include_assets": True}}
    for _ in range(3):
        try:
            r = json.loads(subprocess.run(['curl', '-s', '-m', '60', 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + urllib.parse.quote(json.dumps(q))], capture_output=True, text=True).stdout)['response']['store_items']; break
        except Exception: r = []; time.sleep(5)
    for x in r:
        s = x.get('assets', {}); f = s.get('small_capsule')
        # 成人向け（性的な内容のみ）の作品は画像を出さない
        IMG[str(x.get('appid') or x['id'])] = s['asset_url_format'].replace('${FILENAME}', f).split('?')[0].replace('steam/apps/', '', 1) if f and not {3, 4} & set(x.get('content_descriptorids', [])) else ''
json.dump(IMG, open(P('data', 'images.json'), 'w'), separators=(',', ':'), sort_keys=True, indent=0)
# タグ：初めて載るゲームと、日替わりで全体の30分の1を取り直す
TAG = json.load(open(P('data', 'tags.json'))) if os.path.exists(P('data', 'tags.json')) else {}
def api(name, q):
    for _ in range(3):
        try: return json.loads(subprocess.run(['curl', '-s', '-m', '60', f'https://api.steampowered.com/{name}?' + q], capture_output=True, text=True).stdout)['response']
        except Exception: time.sleep(5)
    return {}
new = [k for k in used if k not in TAG or int(k) // 10 % 30 == now.toordinal() % 30]
for i in range(0, len(new), 100):
    q = {"ids": [{"appid": int(a)} for a in new[i:i + 100]], "context": {"language": "japanese", "country_code": "JP"}, "data_request": {"include_tag_count": 20}}
    for x in api('IStoreBrowseService/GetItems/v1', 'input_json=' + urllib.parse.quote(json.dumps(q))).get('store_items', []):
        if x.get('tagids') or str(x['id']) not in TAG: TAG[str(x['id'])] = x.get('tagids', [])
with open(P('data', 'tags.json'), 'w') as f: f.write('{\n' + ',\n'.join(f'"{k}":{json.dumps(TAG[k], separators=(",", ":"))}' for k in sorted(TAG, key=int)) + '\n}\n')
names = {t['tagid']: t['name'] for t in api('IStoreService/GetTagList/v1/', 'language=japanese').get('tags', [])}
if names: json.dump({k: names[k] for k in sorted({t for v in TAG.values() for t in v}) if k in names}, open(P('docs', 'data', 'tags.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
os.makedirs(P('docs', 'data'), exist_ok=True)
for Y, (rel, wr) in out.items():
    ids = {str(x[0]) for v in [rel, *wr.values()] for x in v}
    games = {k: [G[k]['n'], d(G[k].get('s') or G[k]['r']), G[k]['e'], IMG.get(k, '')] for k in sorted(ids, key=int)}
    json.dump({'games': games, 'release': [x[:4] for x in rel], 'written': wr}, open(P('docs', 'data', Y + '.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump({k: TAG.get(k, []) for k in games}, open(P('docs', 'data', f't-{Y}.json'), 'w'), separators=(',', ':'))
    print(Y, '発売', len(rel), '書かれた月', {k: len(v) for k, v in wr.items()})
# タイトル検索用：全期間の累計
al = sorted((k for k, g in G.items() if g.get('c', [0])[0] >= MIN_REL), key=lambda k: -G[k]['c'][0])
json.dump([[int(k), *G[k]['c'], G[k]['t'], G[k]['n'], d(G[k].get('s') or G[k]['r']), G[k]['e'], IMG.get(k, '')] for k in al], open(P('docs', 'data', 'all.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({k: TAG.get(k, []) for k in al}, open(P('docs', 'data', 't-all.json'), 'w'), separators=(',', ':'))
# 日本の週間売上順位：年ごと
wk = sorted(w for w, v in SL['weeks'].items() if v)
for Y in sorted({w[:4] for w in wk}):
    W = {w: SL['weeks'][w] for w in wk if w[:4] == Y}; ids = sorted({x[0] for v in W.values() for x in v}); gm = {}
    for a in ids:
        k = str(a); n, r, e, t = SL['items'][k]; g = G.get(k, {}); r = g.get('s') or r
        gm[k] = [n or '（ストアに情報がない作品）', d(r) if r else '', e, IMG.get(k, ''), t]
    json.dump({'games': gm, 'weeks': W, 'tags': {str(a): TAG.get(str(a), []) for a in ids}}, open(P('docs', 'data', f's-{Y}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
# 全ての期間：100位以内に入った週数と最高順位
tot = {}
for w in wk:
    for i, x in enumerate(SL['weeks'][w], 1): v = tot.setdefault(x[0], [0, 999]); v[0] += 1; v[1] = min(v[1], i)
ls = []
for a, (n, b) in sorted(tot.items(), key=lambda x: (-x[1][0], x[1][1])):
    k = str(a); nm, r, e, t = SL['items'][k]; r = G.get(k, {}).get('s') or r; ls.append([a, n, b, nm or '（ストアに情報がない作品）', d(r) if r else '', e, IMG.get(k, ''), t])
json.dump(ls, open(P('docs', 'data', 's-all.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({str(a): TAG.get(str(a), []) for a in tot}, open(P('docs', 'data', 't-sall.json'), 'w'), separators=(',', ':'))
json.dump(wk, open(P('docs', 'data', 's-weeks.json'), 'w'), separators=(',', ':'))
json.dump({'years': years, 'updated': now.strftime('%Y-%m-%d %H:%M')}, open(P('docs', 'data', 'index.json'), 'w'))
h = open(P('docs', 'index.html')).read(); open(P('docs', 'index.html'), 'w').write(re.sub(r'\?v=\d*', '?v=' + now.strftime('%Y%m%d%H%M'), h))
