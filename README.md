# Online Whiteboard

リアルタイムで共同編集できるオンラインホワイトボードアプリです。

## 機能

- リアルタイム描画共有（Socket.io）
- ペン・消しゴムツール
- 色とサイズの変更
- Undo機能
- キャンバスクリア
- PNG画像としてダウンロード
- ルーム機能（複数の人が同じルームに参加して共同編集）

## プロジェクト構成

```
white/
├── server/     # Node.js + Socket.io サーバー（Heroku用）
└── client/     # React + Vite クライアント（Vercel用）
```

## ローカル開発

### サーバー起動

```bash
cd server
npm install
npm run dev
```

サーバーは http://localhost:3001 で起動します。

### クライアント起動

```bash
cd client
npm install
npm run dev
```

クライアントは http://localhost:5173 で起動します。

## デプロイ

### サーバー（Heroku）

1. Heroku CLIをインストール
2. serverディレクトリで以下を実行:

```bash
cd server
heroku create your-whiteboard-server
git init
git add .
git commit -m "Initial commit"
git push heroku main
```

3. 環境変数を設定:
```bash
heroku config:set CLIENT_URL=https://your-client.vercel.app
```

### クライアント（Vercel）

1. [Vercel](https://vercel.com)にログイン
2. GitHubリポジトリをインポート、またはVercel CLIを使用
3. Root Directoryを `client` に設定
4. 環境変数を設定:
   - `VITE_SERVER_URL`: HerokuサーバーのURL（例: `https://your-whiteboard-server.herokuapp.com`）

#### Vercel CLIでのデプロイ

```bash
cd client
npm i -g vercel
vercel
```

## 使い方

1. ブラウザでクライアントURLを開く
2. Room IDを入力して「Join Room」をクリック
3. 同じRoom IDを入力した人と共同編集ができます
4. ペンの色やサイズを変更して描画
5. 必要に応じて画像をダウンロード

## 技術スタック

- **サーバー**: Node.js, Express, Socket.io
- **クライアント**: React, Vite, Socket.io-client
- **インフラ**: Heroku（サーバー）, Vercel（クライアント）
