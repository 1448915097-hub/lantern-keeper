# WORKFLOW：《守燈人》開發流程

依 AGENTS.md 第 7 章的 STEP 00–13 執行。每一階段的輸入、輸出與完成條件如下。

## 1. 專案目標

以規格驅動開發完成一款可在桌面瀏覽器遊玩的 2D 塔防 Demo（MVP），並部署到 GitHub Pages 繳交。

## 2. 階段總表

| STEP | 階段 | 輸入 | 工具 / Skills | 輸出 | 完成條件 | 狀態 |
|---|---|---|---|---|---|---|
| 00 | 遊戲類型確認 | 開發者選擇 | 訪談 | 塔防；AGENTS.md §12.8 | 開發者確認類型 | ✔ |
| 01 | Skills 與環境 | game-skills.txt | Node.js、npm | SKILLS_REGISTRY.md、PROGRESS.json | 能力與限制已記錄 | ✔（Skills 以替代方案完成） |
| 02 | AI 開發規範 | 教師固定技術 | — | AGENTS.md §12.9 | 規範已寫入 | ✔ |
| 03 | 工作流程 | AGENTS.md | — | 本文件 | 依賴明確 | ✔ |
| 04 | 遊戲企劃 GDD | 類型、主題、參考遊戲 | 訪談＋提示詞 | GDD.md、docs/GAME_PROPOSAL.md | GDD 確認 | ✔ |
| 05 | 核心玩法原型 | GDD | Phaser、Vite | src/、可玩原型 | 核心循環可玩 | ✔ |
| 06 | 美術規範 | GDD | — | ART_BIBLE.md | 風格確認 | ✔ |
| 07 | 概念藝術 | ART_BIBLE | tools/pixel-art | CONCEPT_PROMPT.md、references/*.png | 視覺方向確認 | ✔ |
| 08 | 圖片生成設定 | 概念圖 | — | IMAGE_GENERATION.md、config/image-generation.json | 清單完整 | ✔ |
| 09 | 特效設定 | GDD、ART_BIBLE | Phaser Tween / 粒子 | VFX_DESIGN.md、config/vfx-generation.json | 特效已規劃 | ✔ |
| 10 | 素材生成 | 上述規格 | `npm run art` | art/raw/、public/assets/、config/asset-manifest.json | 缺檔 0 | ✔ |
| 11 | 數值平衡 | GDD、原型 | src/debug/bot.js | GAME_BALANCE.md、config/game-balance.json | 程式讀取設定、實測 | ✔ |
| 12 | 整合 | 全部 | — | 完整 Demo | 可從頭玩到結算 | ✔ |
| 13 | 測試與交付 | Demo | 內建瀏覽器 | PLAYTEST.md、README.md、GitHub Pages | 實測記錄 | ✔（開發者真人遊玩回饋待補） |

## 3. 核心玩法可測試完成條件（STEP 05）

| # | 條件 | 驗證方式 |
|---|---|---|
| 1 | 敵人沿路徑從巷口走到廟口 | 目視＋`pointAt()` 距離計算 |
| 2 | 點塔卡片後可在空地建造，路徑 / 裝飾 / 廟不可建造 | 實際點擊 |
| 3 | 塔自動鎖定射程內敵人並造成傷害 | 目視＋擊倒數 |
| 4 | 對空規則：鞭炮攤、銅鑼台打不到夜蛾 | `hitsAir` 判定 |
| 5 | 擊倒得錢、漏怪扣長明燈 | HUD 數值 |
| 6 | 10 波全部清除 → 勝利；長明燈歸 0 → 失敗 | 自動測試兩種結局 |
| 7 | 結算後可再玩一次 / 回標題，狀態完全重置 | 實際點擊 |

## 4. 程式結構

```
src/
  main.js              Phaser 設定、場景註冊
  data/config.js       讀取 config/*.json，路徑與座標工具
  objects/Enemy.js     敵人（移動、狀態、受傷、Boss 召喚 / 暴怒）
  objects/Tower.js     防禦塔（鎖定、攻擊、升級）
  systems/audio.js     Web Audio 合成音效與配樂
  systems/storage.js   最佳紀錄（localStorage，失敗不影響遊戲）
  ui/ui.js             按鈕、文字、浮字
  scenes/              Boot（依 manifest 載入）/ Menu / Game / Result
  debug/bot.js         自動平衡測試（?bot 才載入）
tools/pixel-art/       程序化像素素材工具
config/                平衡、關卡、素材清單、生成清單
```

## 5. 時間不足時的縮減方案

依序刪減：音樂 → Boss 暴怒階段 → 第 4 種塔 → 技能 → 難度選擇；P0（建塔、敵人、波次、勝敗、重開）永遠保留。本次無需縮減。
