#!/usr/bin/env ts-node

/**
 * お抹茶言語サンプルファイルの自動テスト
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// テスト結果の色付け
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m'
};

// 各サンプルファイルの期待される出力を定義
const expectedOutputs: { [key: string]: string[] } = {
  'hello.ocha': [
    'こんにちは、',
    '太郎',
    'さん！',
    '成人おめでとうございます！'
  ],
  'simple-math.ocha': [
    '5 + 3 = ',
    '8',
    '4 × 7 = ',
    '28',
    '|-10| = ',
    '10'
  ],
  'factorial.ocha': [
    '5の階乗は：',
    '120'
  ],
  'fibonacci.ocha': [
    'フィボナッチ数列：',
    '0',
    '1',
    '1',
    '2',
    '3',
    '5',
    '8',
    '13',
    '21',
    '34'
  ],
  'counter.ocha': [
    '1から10まで数えます：',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '偶数だけ：',
    '2',
    '4',
    '6',
    '8',
    '10'
  ],
  'prime.ocha': [
    '1から20までの素数：',
    '2',
    '3',
    '5',
    '7',
    '11',
    '13',
    '17',
    '19'
  ],
  'simple-functions.ocha': [
    '5の2倍は：',
    '10',
    '7の二乗は：',
    '49',
    '1+2+3は：',
    '6'
  ],
  'bubble-sort.ocha': [
    'ソート前：',
    '5',
    '2',
    '8',
    '1',
    '9',
    'ソート後：',
    '1',
    '2',
    '5',
    '8',
    '9'
  ]
};

// テスト実行関数
function runTest(filename: string): boolean {
  const filePath = path.join('samples', filename);

  console.log(`${colors.cyan}Testing: ${filename}${colors.reset}`);

  try {
    // サンプルファイルを実行
    const output = execSync(`npm run ocha ${filePath}`, {
      encoding: 'utf-8',
      stdio: 'pipe'
    });

    // 出力から実行結果部分を抽出
    const lines = output.split('\n');
    const startIndex = lines.findIndex(line => line.includes('=== ' + filename + ' を実行中 ==='));
    const endIndex = lines.findIndex(line => line.includes('=== 実行完了 ==='));

    if (startIndex === -1 || endIndex === -1) {
      console.log(`${colors.red}✗ Failed: Could not parse output${colors.reset}`);
      return false;
    }

    const actualOutput = lines
      .slice(startIndex + 2, endIndex) // ヘッダーの後から終了マーカーの前まで
      .filter(line => line.trim() !== '');

    const expected = expectedOutputs[filename];

    if (!expected) {
      console.log(`${colors.yellow}⚠ Warning: No expected output defined for ${filename}${colors.reset}`);
      console.log('Actual output:');
      actualOutput.forEach(line => console.log(`  ${line}`));
      return true; // 期待値が定義されていない場合は警告のみ
    }

    // 出力を比較
    let passed = true;
    if (actualOutput.length !== expected.length) {
      passed = false;
      console.log(`${colors.red}✗ Failed: Output length mismatch${colors.reset}`);
      console.log(`  Expected ${expected.length} lines, got ${actualOutput.length} lines`);
    } else {
      for (let i = 0; i < expected.length; i++) {
        if (actualOutput[i] !== expected[i]) {
          passed = false;
          console.log(`${colors.red}✗ Failed: Line ${i + 1} mismatch${colors.reset}`);
          console.log(`  Expected: "${expected[i]}"`);
          console.log(`  Actual:   "${actualOutput[i]}"`);
        }
      }
    }

    if (passed) {
      console.log(`${colors.green}✓ Passed${colors.reset}`);
      return true;
    } else {
      console.log(`${colors.red}✗ Failed${colors.reset}`);
      console.log('Full actual output:');
      actualOutput.forEach((line, i) => {
        console.log(`  ${i + 1}: ${line}`);
      });
      return false;
    }

  } catch (error) {
    console.log(`${colors.red}✗ Failed: Execution error${colors.reset}`);
    if (error instanceof Error) {
      console.log(`  ${error.message}`);
    }
    return false;
  }
}

// メイン処理
function main() {
  console.log(`${colors.cyan}==================================`);
  console.log('お抹茶言語サンプルファイルテスト');
  console.log(`==================================${colors.reset}\n`);

  // samplesディレクトリ内のすべての.ochaファイルを取得
  const samplesDir = 'samples';
  const ochaFiles = fs.readdirSync(samplesDir)
    .filter(file => file.endsWith('.ocha'))
    .sort();

  console.log(`Found ${ochaFiles.length} sample files\n`);

  let passedCount = 0;
  let failedCount = 0;
  const failedTests: string[] = [];

  // 各ファイルをテスト
  for (const file of ochaFiles) {
    const passed = runTest(file);
    if (passed) {
      passedCount++;
    } else {
      failedCount++;
      failedTests.push(file);
    }
    console.log(); // 各テスト間に空行
  }

  // 結果サマリー
  console.log(`${colors.cyan}==================================`);
  console.log('テスト結果サマリー');
  console.log(`==================================${colors.reset}\n`);

  console.log(`Total: ${ochaFiles.length} files`);
  console.log(`${colors.green}Passed: ${passedCount}${colors.reset}`);
  console.log(`${colors.red}Failed: ${failedCount}${colors.reset}`);

  if (failedTests.length > 0) {
    console.log(`\n${colors.red}Failed tests:${colors.reset}`);
    failedTests.forEach(test => console.log(`  - ${test}`));
    process.exit(1);
  } else {
    console.log(`\n${colors.green}All tests passed!${colors.reset}`);
    process.exit(0);
  }
}

// 実行
if (require.main === module) {
  main();
}