# 《星之棋 Star Chess》核心引擎架構與模組拆解指南

本文件標註 `src/js/01-game.js`（共 26,022 行，包覆於單一 `"use strict"` IIFE 中）的各大子系統精確行號區間，供後續漸進式拆分為 ES Modules（棋盤規則、AI 搜尋、音訊、UI 渲染與存檔同步）時對照與回歸驗證使用。

## 1. 變更前後必跑回歸驗證

任何對 `src/js/01-game.js`、單檔打包成品（`index.html`、`starchess-v6.23.0-standalone.html`）或 `android/firestore.rules` 的修改，提交前請執行：

```bash
node scripts/verify-starchess.mjs
```

此腳本會自動檢查：
- `vm.Script` 嚴格語法編譯是否零錯誤
- 26 款棋類 ID 在引擎與 `android/firestore.rules` 安全白名單是否完全一致
- `en`、`zh-Hant`、`zh-Hans`、`ja` 四語系字典區塊是否完整
- 樣式表與雙單檔成品是否齊備、Firestore 是否維持全域 `default-deny`

## 2. `src/js/01-game.js` 子系統行號地圖

| 行號區間 | 子系統模組 | 建議拆分目標檔名 | 內容說明 |
| --- | --- | --- | --- |
| `L1–L1745` | 四語系本地化字典 | `src/js/i18n.js` | `en`（L5）、`zh-Hant`（L433）、`zh-Hans`（L861）、`ja`（L1288）完整 UI、段位（Moon/Earth/Sun 九階）與棋類文案 |
| `L1746–L13770` | 第一批 18 款棋類規則與 AI | `src/js/engines/classic18.js` | 井字棋（`ttt`）、四連棋（`c4`）、五子棋（`gomoku`）、六子棋（`c6`）、英美跳棋（`checkers`）、圍棋（`go`）、鬥獸棋（`jungle`）、西洋棋（`chess`）、黑白棋（`reversi`）、象棋（`xiangqi`）、百格國際跳棋（`draughts`）、六角棋（`hex`）、五子夾棋（`pente`）、九子直棋（`morris`）、播種棋（`mancala`）、點格棋（`dots`）、同化棋（`ataxx`）、突破棋（`breakthrough`）之合法步生成、勝負判定與 Minimax/啟發式估值 |
| `L13771–L13905` | 第一批棋類註冊表 | `src/js/registry.js` | 18 款經典棋類的棋盤尺寸、圖示與引擎掛載表 |
| `L13906–L19435` | 第二批進階棋類與擴充引擎 | `src/js/engines/advanced8.js` | 立體四連棋（`qubic`）、終極井字棋（`uttt`）、台灣暗棋（`banqi`）、日本將棋（`shogi`）、側線棋（`loa`）、Yavalath（`yavalath`）、亞馬遜棋（`amazons`）與星梯蛇棋（`snakes`）規則、AI 與註冊（L19380–L19430） |
| `L19436–L25010` | 介面渲染、音訊合成與跨端存檔 | `src/js/ui/`、`src/js/storage.js` | 星海主題切換、Web Audio 程序化音效、雙 AI 觀戰步速控制、悔棋／走步紀錄、localStorage 與 Android WebView 雲端存檔橋接 |
| `L25011–L26022` | 棋藝百科典藏與啟動入口 | `src/js/codex.js`、`src/js/boot.js` | 26 款棋類的歷史起源（`origin`）、博弈樹數學複雜度（`math`）、棋諺（`proverb`）與星海世界觀傳說（`lore`），以及 DOM 掛載啟動流程 |

## 3. 漸進式模組化建議步驟

1. **先抽離純資料層（零行為風險）**：將 `L5–L1745` 四語字典與 `L25012–L25050` 棋藝百科抽為獨立純資料模組。
2. **統一棋類引擎介面契約**：每款棋類統一輸出 `{ initState, getLegalMoves, applyMove, checkWinner, evaluate, pickAIMove }` 純函式介面，即可逐款搬移並以 Node.js 直接對局測試。
3. **建置打包腳本**：以輕量打包腳本（如 esbuild / Vite singlefile）將 `src/` 重新內聯產出根目錄 `index.html`、`starchess-v6.23.0-standalone.html` 與 `android/app/src/main/assets/starchess.html`，確保網頁與 Android 離線回退包完全同步。
