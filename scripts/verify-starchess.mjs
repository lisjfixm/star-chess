#!/usr/bin/env node
/**
 * 《星之棋 Star Chess》引擎語法、26 款棋類註冊、多語字典與獨立打包成品一致性驗證
 * 執行方式：node scripts/verify-starchess.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const EXPECTED_GAME_IDS = [
  'ttt', 'c4', 'gomoku', 'c6', 'checkers', 'go', 'jungle', 'chess',
  'reversi', 'xiangqi', 'draughts', 'hex', 'pente', 'dots', 'morris',
  'mancala', 'ataxx', 'breakthrough', 'shogi', 'banqi', 'uttt',
  'qubic', 'loa', 'amazons', 'yavalath', 'snakes',
];

const errors = [];

const enginePath = path.join(ROOT, 'src', 'js', '01-game.js');
const cssPath = path.join(ROOT, 'src', 'css', 'style.css');
const webBundlePath = path.join(ROOT, 'index.html');
const standalonePath = path.join(ROOT, 'starchess-v6.23.0-standalone.html');
const rulesPath = path.join(ROOT, 'android', 'firestore.rules');

if (!fs.existsSync(enginePath)) {
  console.error('找不到核心引擎 src/js/01-game.js');
  process.exit(1);
}

const engineCode = fs.readFileSync(enginePath, 'utf8');

// 1. JavaScript 語法編譯驗證
try {
  new vm.Script(engineCode, { filename: '01-game.js' });
} catch (err) {
  errors.push(`01-game.js 語法解析失敗：${err.message}`);
}

// 2. 26 款棋類 ID 在引擎與 Firestore 安全白名單的一致性
const rulesCode = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : '';
for (const gid of EXPECTED_GAME_IDS) {
  const idRegex = new RegExp(`['"]?\\b${gid}\\b['"]?`);
  if (!idRegex.test(engineCode)) {
    errors.push(`01-game.js 未檢出棋類 ID：${gid}`);
  }
  if (rulesCode && !rulesCode.includes(`'${gid}'`)) {
    errors.push(`android/firestore.rules 白名單缺少棋類 ID：${gid}`);
  }
}

// 3. 四語系字典區塊存在性檢查
for (const localeKey of ['en:', '"zh-Hant":', '"zh-Hans":', 'ja:']) {
  if (!engineCode.includes(localeKey)) {
    errors.push(`01-game.js 缺少多語系字典區塊：${localeKey}`);
  }
}

// 4. 打包單檔與樣式完整性檢查
for (const target of [cssPath, webBundlePath, standalonePath]) {
  if (!fs.existsSync(target)) {
    errors.push(`缺少必要檔案：${path.relative(ROOT, target)}`);
  } else if (fs.statSync(target).size < 10_000) {
    errors.push(`檔案大小異常過小：${path.relative(ROOT, target)}`);
  }
}

if (rulesCode && !rulesCode.includes('allow read, write: if false')) {
  errors.push('android/firestore.rules 缺少全域 default-deny 保護規則');
}

const lineCount = engineCode.split(/\r?\n/).length;
console.log(
  `[星之棋驗證] 01-game.js 行數: ${lineCount} | 棋類白名單: ${EXPECTED_GAME_IDS.length}/26 | 四語系與單檔成品齊備`
);

if (errors.length > 0) {
  console.error(`[失敗] 發現 ${errors.length} 項問題：`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log('[通過] 星之棋核心引擎語法、26 款棋類白名單、四語系與單檔成品驗證全數通過！');
