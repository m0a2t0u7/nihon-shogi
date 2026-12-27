# 将棋日和 Android版の更新

同じアプリとして更新できるよう、applicationId は `jp.ken2799.nihonshogi.stable`、保存用のオリジンは `https://appassets.androidplatform.net` を維持します。署名証明書の SHA-256 は `d2a05ed24a227fa3132b542c8c44c16f9d30aba97a975340f788a53beac8052b` です。

1. 最新の公開版を照合し、`android/app/build.gradle` の versionCode と versionName を上げます。`index.html` の表示バージョン、更新した静的ファイルと動的インポートのキャッシュ識別子も更新します。
2. main の Build APK で当該コミットのWeb資産を組み込みます。Actions の android-unsigned は署名前のビルドです。一般利用者向けのインストール用ファイルには使いません。
3. パッケージ、バージョン、同梱ファイル、ZIPの整列を確認します。署名鍵とパスワードはリポジトリ外に保管し、既存の鍵でオフライン署名します。鍵が見つからない場合は新しい鍵で代用しません。
4. `apksigner verify --verbose --print-certs` と `aapt dump badging` で署名証明書とパッケージ情報を照合します。署名済みAPKのハッシュを記録します。
5. 現行の配布手順は `android-release/` 内の差分と `.github/workflows/release-213.yml` を使います。署名済みAPKから、リポジトリのWeb資産で同じバイト列を再現できる区間を取り除いたものが signed-layout.bin です。parts.json は区間の位置・パス・圧縮レベルを保持します。差分とバージョン、ハッシュ、リリース内容を更新し、`python3 android-release/assemble.py` の出力が署名済みAPKと完全一致することを確認してから公開します。この復元処理に秘密鍵は不要です。
6. 配布先でもサイズとハッシュを確認します。更新テストでは端末内の棋譜・戦績・手動保存・設定を残したまま旧版の上からインストールします。証明書とバージョンの照合だけでは実機の更新結果を保証できません。

過去の stable-signature.json と publish-stable.yml は旧形式の配布用です。上記の手順とは独立しています。
