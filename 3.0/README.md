# Mood 3.0 | 今の気分投票アプリ

「今の気分」を投票し、リアルタイム（集計後リロード不要）で結果を表示するフルスタックアプリケーションです。

## 技術スタック
- **Frontend**: HTML5, CSS3 (Vanilla CSS), JavaScript (Vanilla JS)
- **Backend**: Node.js, Express
- **Database**: SQLite (via `better-sqlite3`)

## 特徴
- **Vibrant Design**: ダークモードを基調とした、ネオンカラーのモダンなUI。
- **Interactive**: 投票ボタンのホバー、クリック時のアニメーション、プログレスバーのスムーズな伸長。
- **Persistent**: 投票結果はサーバーサイドの SQLite データベースに保存されます。

## セットアップと実行方法

1. **依存関係のインストール**
   ```bash
   cd 3.0
   npm install
   ```

2. **サーバーの起動**
   ```bash
   node server.js
   ```

3. **ブラウザでアクセス**
   `http://localhost:3000` を開きます。

## API エンドポイント
- `GET /votes`: 現在の投票集計結果を取得します。
- `POST /vote`: 新しい投票を行います。ボディには `{ "mood": "sleepy" | "hungry" | "happy" | "punk" }` を含めます。
