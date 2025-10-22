#!/usr/bin/env node

// お抹茶言語 CLI
import OchaInterpreter from './ocha-interpreter';
import * as fs from 'fs';
import * as path from 'path';

// コマンドライン引数を取得
const args = process.argv.slice(2);

if (args.length === 0) {
  console.log('使い方: npm run ocha <ファイル名.ocha>');
  console.log('例: npm run ocha fizzbuzz.ocha');
  process.exit(1);
}

const filename = args[0];

// ファイルの存在確認
if (!fs.existsSync(filename)) {
  console.error(`エラー: ファイル '${filename}' が見つかりません`);
  process.exit(1);
}

// .ocha拡張子のチェック
if (!filename.endsWith('.ocha')) {
  console.error('エラー: お抹茶言語のファイルは .ocha 拡張子である必要があります');
  process.exit(1);
}

try {
  // ファイルを読み込み
  const code = fs.readFileSync(filename, 'utf-8');

  // インタプリタを実行
  const interpreter = new OchaInterpreter();
  console.log(`=== ${path.basename(filename)} を実行中 ===\n`);
  interpreter.run(code);
  console.log('\n=== 実行完了 ===');
} catch (error) {
  if (error instanceof Error) {
    console.error('実行時エラー:', error.message);
  } else {
    console.error('不明なエラーが発生しました');
  }
  process.exit(1);
}