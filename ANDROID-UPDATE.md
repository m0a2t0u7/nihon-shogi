# 日本将棋 新版の更新
同じ applicationId jp.ken2799.nihonshogi.stable と同じ署名鍵を維持する。鍵・パスワードはリポジトリ外の非公開保管分を使い、公開しない。デバッグ署名で配布しない。

1. Web資産の更新と一緒に android/app/build.gradle の versionCode と versionName を上げる。main の Build APK が作る signing-input.zip は未署名ビルド。
2. 署名用の安全なローカル環境で中身を検査し、保管済みの NihonShogi-signing.p12 で apksigner sign する。apksigner verify --print-certs で公開処理の証明書指紋と一致することを確認する。
3. 初回ビルドとは別のコミットで、python3 sign-offline.py app-release-unsigned.apk signed.apk の出力 stable-signature.json を更新する。引数はAPKのみ。公開処理は署名済みファイルを復元し、ハッシュ、署名、IDを検査して apk-latest を更新する。新しいビルドを始める前に公開結果を確認する。
