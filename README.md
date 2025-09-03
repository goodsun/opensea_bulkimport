# OpenSea Bulk Listing Tool

OpenSeaでNFTを大量にリスティング（出品）するためのNode.jsスクリプトです。

## 機能

- 10,000個のNFTを自動でリスティング
- バッチ処理でAPI制限に対応
- エラーハンドリングと再試行機能
- 進捗状況のリアルタイム表示
- 失敗したトークンIDの記録

## 必要な環境

- Node.js v16以上
- npm または yarn
- Ethereumウォレット（秘密鍵）
- RPC エンドポイント（Infura、Alchemyなど）

## インストール

```bash
# リポジトリをクローン
git clone <your-repo-url>
cd listing

# 依存関係をインストール
npm install
```

## 設定

1. `.env.example`を`.env`にコピー:
```bash
cp .env.example .env
```

2. `.env`ファイルを編集して必要な情報を設定:
```env
# 必須：ウォレットの秘密鍵
PRIVATE_KEY=your_private_key_here

# 必須：NFTコントラクトアドレス
CONTRACT_ADDRESS=your_nft_contract_address_here

# 必須：RPCエンドポイントURL
RPC_URL=https://mainnet.infura.io/v3/your_infura_key_here

# オプション：OpenSea APIキー（持っている場合）
OPENSEA_API_KEY=your_opensea_api_key_here

# オプション：価格（WETH単位、デフォルト: 0.001）
PRICE_WETH=0.001
```

## 使用方法

```bash
node bulk_listing.js
```

## 設定項目

- `BATCH_SIZE`: 一度に処理するNFTの数（デフォルト: 10）
- `PRICE_WETH`: リスティング価格（WETH単位）
- トークンID範囲: 0-9999（コード内で変更可能）
- 有効期限: 30日（コード内で変更可能）

## エラーハンドリング

- 失敗したトークンIDは`retry_tokens.json`に保存されます
- このファイルを使って再試行処理を実装できます

## 注意事項

- **秘密鍵は絶対に共有しないでください**
- `.env`ファイルはGitにコミットされません（.gitignoreで除外）
- OpenSeaのAPI制限（1秒あたり4リクエスト）に注意
- 大量のトランザクションにはガス代がかかります

## API制限について

OpenSeaは以下のAPI制限があります：
- 1秒あたり4リクエストまで
- スクリプトは自動的に3秒の遅延を入れて制限を回避します

## トラブルシューティング

### よくあるエラー

1. **「PRIVATE_KEY環境変数が設定されていません」**
   - `.env`ファイルが正しく設定されているか確認
   - 環境変数が正しく読み込まれているか確認

2. **「Insufficient funds」エラー**
   - ウォレットに十分なETHがあるか確認
   - ガス代を考慮した残高が必要

3. **API制限エラー**
   - `BATCH_SIZE`を小さくする
   - 遅延時間を増やす

## ライセンス

ISC