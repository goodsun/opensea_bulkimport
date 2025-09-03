const { OpenSeaSDK, Chain } = require('opensea-js');
const { ethers } = require('ethers');
require('dotenv').config();

// 設定
const BATCH_SIZE = 10; // 一度に処理する数（API制限を考慮）
const PRICE_WETH = process.env.PRICE_WETH || '0.001'; // 価格（WETH）
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS; // NFTコントラクトアドレス
const PRIVATE_KEY = process.env.PRIVATE_KEY; // 秘密鍵
const RPC_URL = process.env.RPC_URL; // RPCエンドポイント
const OPENSEA_API_KEY = process.env.OPENSEA_API_KEY; // OpenSea API Key（オプション）

// 遅延関数（API制限対策）
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function createBulkListings() {
  try {
    // 環境変数の検証
    if (!CONTRACT_ADDRESS) {
      throw new Error('CONTRACT_ADDRESS環境変数が設定されていません');
    }
    if (!PRIVATE_KEY) {
      throw new Error('PRIVATE_KEY環境変数が設定されていません');
    }
    if (!RPC_URL) {
      throw new Error('RPC_URL環境変数が設定されていません');
    }

    console.log('🔐 環境変数の検証完了');
    
    // プロバイダーとウォレット設定
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    // OpenSea SDK初期化
    const opensea = new OpenSeaSDK(wallet, {
      chain: Chain.Mainnet,
      apiKey: OPENSEA_API_KEY // オプション
    });

    console.log('🚀 大量リスティング開始...');
    console.log(`ウォレットアドレス: ${wallet.address}`);

    // 10000個のトークンID配列を生成（0-9999）
    const tokenIds = Array.from({length: 10000}, (_, i) => i.toString());
    
    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    // バッチ処理
    for (let i = 0; i < tokenIds.length; i += BATCH_SIZE) {
      const batch = tokenIds.slice(i, i + BATCH_SIZE);
      console.log(`\n📦 バッチ ${Math.floor(i/BATCH_SIZE) + 1}/${Math.ceil(tokenIds.length/BATCH_SIZE)} 処理中...`);
      
      // バッチ内の各トークンを並行処理
      const batchPromises = batch.map(async (tokenId) => {
        try {
          const listing = await opensea.createListing({
            asset: {
              tokenAddress: CONTRACT_ADDRESS,
              tokenId: tokenId,
            },
            startAmount: {
              amount: ethers.parseUnits(PRICE_WETH, 18).toString(),
              currency: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', // WETH contract
            },
            endAmount: {
              amount: ethers.parseUnits(PRICE_WETH, 18).toString(),
              currency: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
            },
            expirationTime: Math.floor(Date.now() / 1000) + 86400 * 30, // 30日後
            englishAuction: false, // 固定価格
          });
          
          console.log(`✅ Token ID ${tokenId}: リスティング成功`);
          return { tokenId, success: true, data: listing };
        } catch (error) {
          console.log(`❌ Token ID ${tokenId}: ${error.message}`);
          return { tokenId, success: false, error: error.message };
        }
      });

      // バッチ結果を処理
      const batchResults = await Promise.allSettled(batchPromises);
      
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          if (result.value.success) {
            successCount++;
          } else {
            errorCount++;
            errors.push({
              tokenId: batch[index],
              error: result.value.error
            });
          }
        } else {
          errorCount++;
          errors.push({
            tokenId: batch[index],
            error: result.reason
          });
        }
      });

      // API制限対策の遅延（OpenSeaは1秒あたり4リクエスト制限）
      await delay(3000); // 3秒待機
    }

    // 結果サマリー
    console.log('\n📊 リスティング完了サマリー:');
    console.log(`✅ 成功: ${successCount}件`);
    console.log(`❌ 失敗: ${errorCount}件`);
    console.log(`📈 成功率: ${((successCount / tokenIds.length) * 100).toFixed(2)}%`);

    // エラーの詳細出力（最初の10件まで）
    if (errors.length > 0) {
      console.log('\n❌ エラー詳細 (最初の10件):');
      errors.slice(0, 10).forEach((error, i) => {
        console.log(`${i + 1}. Token ID ${error.tokenId}: ${error.error}`);
      });
    }

    // 再試行が必要なトークンIDをファイル出力
    if (errors.length > 0) {
      const fs = require('fs');
      const retryTokens = errors.map(e => e.tokenId);
      fs.writeFileSync('retry_tokens.json', JSON.stringify(retryTokens, null, 2));
      console.log('\n💾 失敗したトークンIDを retry_tokens.json に保存しました');
    }

  } catch (error) {
    console.error('❌ スクリプト実行エラー:', error);
  }
}

// スクリプト実行
if (require.main === module) {
  createBulkListings();
}

module.exports = { createBulkListings };
