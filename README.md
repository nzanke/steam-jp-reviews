# Steam日本語レビュー数ランキング

Steamのゲームを日本語レビューの件数順に、発売時期別・書かれた時期別で並べるサイト。

- `scripts/collect.py` 件数を集める（`data/games.json`）
- `scripts/build.py` サイト用のデータを作る（`docs/data/`）
- `.github/workflows/daily.yml` 毎日 3:23 ごろに更新
