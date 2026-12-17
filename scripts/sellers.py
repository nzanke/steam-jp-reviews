"""Steamの日本の週間売上順位（火曜始まり・100位まで）を data/sellers.json に集める。持っていない週だけ取る。"""
import json, os, subprocess, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
F = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'sellers.json')
D = json.load(open(F)) if os.path.exists(F) else {'items': {}, 'weeks': {}}
FIRST = date(2004, 1, 6); today = datetime.now(timezone.utc).date()
want = []; w = FIRST
while w + timedelta(7) <= today:
    if w.isoformat() not in D['weeks']: want.append(w.isoformat())
    w += timedelta(7)
def get(day):
    q = {"country_code": "JP", "context": {"language": "japanese", "country_code": "JP"}, "page_start": 0, "page_count": 100, "data_request": {"include_release": True},
         "start_date": int(datetime.fromisoformat(day + 'T00:00:00+00:00').timestamp())}
    for k in range(4):
        try:
            r = json.loads(subprocess.run(['curl', '-s', '-m', '60', '--compressed', 'https://api.steampowered.com/IStoreTopSellersService/GetWeeklyTopSellers/v1?input_json=' + urllib.parse.quote(json.dumps(q))], capture_output=True, text=True).stdout)['response']
            got = datetime.fromtimestamp(r['start_date'], timezone.utc).date().isoformat() if 'start_date' in r else day
            return day, r.get('ranks', []) if got == day else None   # まだ出ていない週は、前の週が返るので捨てる
        except Exception: time.sleep(4 * (k + 1))
    return day, None
ng = []
with ThreadPoolExecutor(3) as ex:
    for day, r in ex.map(get, want):
        if r is None: ng.append(day); continue
        D['weeks'][day] = [[x['appid'], x.get('last_week_rank', 0), x.get('consecutive_weeks', 1)] for x in r]
        for x in r:
            i = x.get('item') or {}; e = i.get('release', {}); old = D['items'].get(str(x['appid']), ['', 0, 0, 0])
            D['items'][str(x['appid'])] = [i.get('name', '').strip() or old[0], e.get('original_steam_release_date') or e.get('steam_release_date', 0), int(bool(e.get('is_early_access'))), i.get('type', 0)]
with open(F, 'w') as f:
    L = lambda d: ',\n'.join(json.dumps(k) + ':' + json.dumps(d[k], ensure_ascii=False, separators=(',', ':')) for k in sorted(d))
    f.write('{"items":{\n' + L(D['items']) + '},\n"weeks":{\n' + L(D['weeks']) + '}}\n')
print('売上順位', len(want), '週を取得 失敗', ng, '合計', len(D['weeks']), '週', len(D['items']), '本')
