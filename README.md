# ケツ上げトラック製造機

猫のおしりをトントン叩いてケツを上げていくと、最後にブラジルのケツ上げトラック（Caminhão Arqueado）に変形する、3Dの連打ゲームです。

**遊ぶ:** https://syunsuke100.github.io/ketsuage-truck/

日本語とポルトガル語（ブラジル）に対応しています。画面右上のボタンで切り替えられ、端末の言語がポルトガル語なら最初からポルトガル語で表示されます。ポルトガル語で開くリンクは https://syunsuke100.github.io/ketsuage-truck/?lang=pt です。

> **Em português:** dê tapinhas no bumbum do gato até ele virar um caminhão arqueado. Jogue em https://syunsuke100.github.io/ketsuage-truck/?lang=pt

## 遊び方

- 猫のおしり（左側）を叩くと、ケツが上がっていきます
- 手を止めると、だんだん下がります
- 頭を叩くと怒ります。1秒に12回以上叩くと蹴られます
- ドラッグで回転、2本指でズーム。「視点リセット」で元の角度に戻ります
- 上がりきると変形して、タイムと称号が出ます

## しくみ

- 3D描画は [three.js](https://threejs.org/) r160（`vendor/three/` に同梱）
- 猫の毛は、薄い層を重ねて描く「シェル法」で表現しています
- 猫・部屋・トラック・国道はすべてコードで作っています（画像やモデルのファイルは使っていません）
- 効果音は Web Audio API でその場で合成しています
- 文言は `i18n.js` にまとめています（日本語 / ポルトガル語）

## プライバシーとセキュリティ

- 入力したデータをどこにも送信しません。保存するのは、このブラウザの localStorage に入れる自己ベストのタイムだけです
- 外部から読み込むのは Google Fonts のフォントだけです。スクリプトはすべてこのリポジトリ内のファイルです
- `index.html` の Content-Security-Policy で、読み込めるスクリプトをこのサイト自身のファイルに限定しています

## 手元で動かす

ES モジュールを使うので、ファイルを直接開くのではなく、ローカルサーバー経由で開いてください。

```sh
python3 -m http.server 8000
# → http://localhost:8000/ を開く
```

## ライセンス

`vendor/three/` 以下の three.js は MIT ライセンスです（`vendor/three/LICENSE`）。
