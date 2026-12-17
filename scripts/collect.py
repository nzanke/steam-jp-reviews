"""Steamの日本語レビュー件数を集める。
  python3 scripts/collect.py            毎日の更新（総レビュー数が変わったゲームだけ数え直す）
  python3 scripts/collect.py --year 2025  その年の月別件数だけをさかのぼって埋める（一覧と累計は取り直さない）
  --limit N で試し、--minutes N で時間切れ前に保存して終わる（続きは次回）
件数の数え方はストアの「日本語のレビュー」と同じ（有料は購入者のみ、無料は全レビュー）。"""
import argparse, json, os, subprocess, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
JST = timezone(timedelta(hours=9)); ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES = os.path.join(ROOT, 'data', 'games.json'); os.makedirs(os.path.dirname(GAMES), exist_ok=True)
MIN_TOTAL = 100   # 総レビューがこの件数以上のゲームを対象にする
MIN_FIRST = 10    # 日本語がこの件数以上なら、遊べるようになった時期を調べる
MIN_YEAR = 20     # その年の日本語がこの件数以上なら、月別に数える
ap = argparse.ArgumentParser()
ap.add_argument('--year', type=int); ap.add_argument('--limit', type=int, default=0); ap.add_argument('--minutes', type=float, default=300)
A = ap.parse_args(); T0 = time.time(); now = datetime.now(JST)
late = lambda: time.time() - T0 > A.minutes * 60

def get(url):
    for k in range(5):
        try:
            return json.loads(subprocess.run(['curl', '-s', '-m', '60', '--compressed', url], capture_output=True, text=True).stdout)
        except Exception: time.sleep(4 * (k + 1))
def api(name, q): return 'https://api.steampowered.com/' + name + '/v1?input_json=' + urllib.parse.quote(json.dumps(q))
def ts(y, m): y, m = (y + 1, 1) if m == 13 else (y, m); return int(datetime(y, m, 1, tzinfo=JST).timestamp())
def count(a, free, frm=None, to=None):
    u = f'https://store.steampowered.com/ajaxappreviews/{a}?language=japanese&num_per_page=0' + ('&purchase_type=all' if free else '')
    if frm: u += f'&start_date={frm}&end_date={to - 1}&date_range_type=include'
    for k in range(4):
        s = (get(u) or {}).get('query_summary') or {}
        if 'total_reviews' in s: return [s['total_reviews'], s['total_positive']]
        time.sleep(3 * (k + 1))
def start(a):
    r = ((get(f'https://store.steampowered.com/appreviewhistogram/{a}?l=japanese') or {}).get('results') or {}); return r.get('start_date') or 0

def sweep():
    def page(p):
        d = get(api('IStoreQueryService/Query', {"query": {"start": p, "count": 1000, "sort": 1, "filters": {"released_only": True, "type_filters": {"include_games": True}}},
            "context": {"language": "japanese", "country_code": "JP"}, "data_request": {"include_reviews": True, "include_release": True}})) or {}
        r = d.get('response') or {}; return r.get('metadata', {}).get('total_matching_records', 0), r.get('store_items', [])
    n, it = page(0); out = {x['appid']: x for x in it}
    with ThreadPoolExecutor(3) as ex:
        for _, it in ex.map(page, range(990, n, 990)): out.update({x['appid']: x for x in it})
    print('一覧', len(out), '/', n, flush=True)
    if len(out) < n * .97: raise SystemExit('一覧が欠けているので中止')
    return out

# g: n名前 t総数 f無料 r発売日 e早期アクセス中 c日本語[件,好評] s遊べるようになった日 y{年:[件,好評]} m{年月:[件,好評]}
G = json.load(open(GAMES)) if os.path.exists(GAMES) else {}
def save():
    with open(GAMES + '.tmp', 'w') as f:
        f.write('{\n' + ',\n'.join(json.dumps(k) + ':' + json.dumps(G[k], ensure_ascii=False, separators=(',', ':')) for k in sorted(G, key=int)) + '\n}\n')
    os.replace(GAMES + '.tmp', GAMES)
def run(name, fn, keys):
    t = time.time(); ng = i = 0
    with ThreadPoolExecutor(4) as ex:
        for p in range(0, len(keys), 400):
            if late(): print(name, '時間切れ。続きは次回', i, '/', len(keys)); break
            for ok in ex.map(fn, keys[p:p + 400]): i += 1; ng += not ok
            if p % 4000 == 0: save(); print(name, i, '/', len(keys), round(time.time() - t), '秒 失敗', ng, flush=True)
            if ng > 100 and ng > i * .2: save(); raise SystemExit(name + ' 失敗が多いので中止')
    save(); print(name, '終了', i, '/', len(keys), round(time.time() - t), '秒 失敗', ng, flush=True)

changed = []
if not A.year:
    dirty = []
    for a, x in sweep().items():
        t = x.get('reviews', {}).get('summary_filtered', {}).get('review_count', 0); k = str(a)
        if t < MIN_TOTAL and k not in G: continue
        g = G.setdefault(k, {}); r = x.get('release', {}); old = g.get('t')
        g.update(n=x.get('name', '').strip(), f=int(bool(x.get('is_free'))), r=r.get('original_steam_release_date') or r.get('steam_release_date', 0), e=int(bool(r.get('is_early_access'))))
        if old != t or 'c' not in g: dirty.append((k, t))
    if A.limit: dirty = dirty[::max(1, len(dirty) // A.limit)][:A.limit]
    def cum(kt):
        k, t = kt; g = G[k]; c = count(k, g['f'])
        if not c: return False
        if c != g.get('c') or 't' not in g: changed.append(k)
        g['c'] = c; g['t'] = t; return True
    run('累計', cum, dirty)
    def first(k):
        g = G[k]; s = start(k)
        if not s: return False
        g['s'] = s if s < g['r'] - 45 * 86400 else g['r']; return True   # 発売日より45日以上前から感想がある＝早期アクセスなどで先に遊べた
    run('時期', first, [k for k in G if 's' not in G[k] and G[k].get('c', [0])[0] >= MIN_FIRST])

def months(k, Y):
    g = G[k]; y = g.setdefault('y', {}); m = g.setdefault('m', {}); past = Y < now.year
    if g.get('s', 0) >= ts(Y, 13): y[str(Y)] = [0, 0]; return True
    # ほかの年で累計を使い切っていれば、その年は0件
    if past and str(Y) not in y and all(str(v) in y for v in range(Y + 1, now.year + 1)) and g['c'][0] <= sum(v[0] for v in y.values()): y[str(Y)] = [0, 0]; return True
    c = count(k, g['f'], ts(Y, 1), ts(Y, 13))
    if not c: return False
    if c[0] >= (MIN_YEAR if Y >= 2019 else 8):
        last = 12 if past else now.month
        for i in range(1, last + 1):
            key = f'{Y}-{i:02d}'
            if key in m and i < last - (now.day <= 3): continue   # 終わった月は数え直さない（月初の3日間だけ前月も）
            if ts(Y, i + 1) <= g.get('s', 0) - 40 * 86400: m[key] = [0, 0]; continue
            v = count(k, g['f'], ts(Y, i), ts(Y, i + 1))
            if v is None: return False
            m[key] = v
    y[str(Y)] = c; return True
cs = set(changed)
# 年始の3日間は、前の年の年間と12月も数え直す
for Y in [A.year] if A.year else [now.year] + ([now.year - 1] if now.month == 1 and now.day <= 3 else []):
    need = [k for k in G if G[k].get('c', [0])[0] >= MIN_FIRST and (str(Y) not in G[k].get('y', {}) or k in cs)]
    if A.year and A.limit: need = need[::max(1, len(need) // A.limit)][:A.limit]
    run(f'{Y}年の月別', lambda k: months(k, Y), need)
