# 将棋日和

[Web版で対局する](https://m0a2t0u7.github.io/nihon-shogi/) ・ [Android 安定版](https://github.com/m0a2t0u7/nihon-shogi/releases/latest)

同じ端末でのふたり対局と、20級から七段まで27段階の内蔵AIに対応します。級・段はゲーム内の目安です。

## 使い方

- **本陣**から対局を始めます。「おまかせ」でも相手の級・段を選べます。盤上の駒や持ち駒を選び、行き先を押してください。
- **棋譜**で対局を探し、終局後のグラフから気になる手へ戻れます。個別の対局はJSON、平手の本譜はKIFでも保存できます。
- **稽古**には1手300問、3手103問、5手67問があります。「苦手に保存」は自分で解除するまで残ります。「自動復習」は正解すると外れます。攻方の持ち駒が残る問題には「駒余り」と表示します。
- **棋士帳**から戦績、演出図鑑、アイコン、対局室、音、文字、データの設定を開けます。

## データを移す

「棋士帳」→「設定」→「バックアップ・復元」でファイルを保存します。移行先でファイルを選び、表示された内容を確認して復元してください。手動で保存した苦手問題は両方の端末の分をまとめます。ほかの対象項目はファイルの内容に置き換わるため、移行先でも先に保存しておくと安心です。

端末内の保存には localStorage と IndexedDB を使います。Web版とAndroid版のデータは別で、自動同期はありません。Android版は盤面、AI、教材、音、画像を同梱します。Web版はページや素材の取得に通信を使います。

## 開発と確認

旧名称は「日本将棋」です。元の ChatGPT Sites 版から移行したWebアプリを引き継いでいます。保存キーとAndroidのパッケージ名は互換性のため維持しています。

ブラウザで試すには、リポジトリのルートで次のコマンドを実行して [ローカル版](http://localhost:8000/) を開きます。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Node.js 22以降でルールや保存処理を検査できます。画面テストには Python Playwright と Chromium を使います。

```sh
for testfile in tests/*.cjs; do node "$testfile" || exit 1; done
python3 tests/awards.py
python3 tests/bookmarks.py
```

- `app.js` と `home.js` が対局進行と各画面、`plus.js` が稽古・復習・追加設定を担当します。
- `engine.js` が合法手と探索、`session.js` と `backup.js` が棋譜の保存と復元を担当します。
- [v2.21.7 の検証結果](VERIFICATION-2.21.7.md) ・ [Android版の更新手順](ANDROID-UPDATE.md) ・ [同梱のApache License 2.0](assets/AndroidX-LICENSE.txt)
