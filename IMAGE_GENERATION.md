# IMAGE GENERATION：素材生成規格

> 狀態：**已完成**。工作清單：`config/image-generation.json`；實際檔案：`config/asset-manifest.json`。

## 1. 生成方式

| 項目 | 說明 |
|---|---|
| 工具 | `tools/pixel-art/`（本專案自製的程序化像素繪圖工具，Node.js，無外部服務、無費用） |
| 為什麼不用 ImageGen | 開發環境（Claude Code）沒有可用的 ImageGen / agent-sprite-forge，見 SKILLS_REGISTRY.md |
| 指令 | `npm run art` |
| 流程 | `sprites.js` 依 ART_BIBLE 調色盤逐格繪製 → 自動加 1px 外框 → 存 1x 原始檔到 `art/raw/` → 組成橫向 spritesheet 並整數放大 ×2 → 存到 `public/assets/` → 寫入 `config/asset-manifest.json` 並檢查所有路徑存在 |
| 可重現 | 雜訊使用固定亂數種子，每次輸出完全相同 |

## 2. 素材清單（23 項）

| 分類 | 素材 | 原始 → 顯示 | 格數 | 用途 |
|---|---|---|---|---|
| tower | 燈籠哨、鞭炮攤、銅鑼台、天燈塔 | 24×28 → 48×56 | 3（= 等級） | 防禦塔 |
| enemy | 霧魅、狐火、夜蛾 | 16×16 → 32×32 | 2 | 一般敵人 |
| enemy | 石甲傀 | 20×20 → 40×40 | 2 | 護甲敵人 |
| boss | 霧魘大蛇 | 44×30 → 88×60 | 2 | 第 10 波 Boss |
| objective | 長明燈 | 20×30 → 40×60 | 2 | 防守目標 |
| projectile | 火星、鞭炮、天燈 | 8–10 px → ×2 | 1 | 塔的子彈 |
| vfx | 爆炸、火花、霧散、煙火 | 12–40 px → ×2 | 4–7 | 戰鬥特效 |
| ui | 古錢、長明燈、晨鐘、煙火、星星 | 12×12 → 24×24 | 1–2 | HUD 與結算 |
| background | 舊城夜市地圖 | 480×288 → 960×576 | 1 | 依 level.json 烘焙 |

## 3. 品質要求與檢查結果

| 檢查 | 結果 |
|---|---|
| 符合 ART_BIBLE 調色盤與冷暖色規則 | ✔ 全部使用 palette.js |
| 尺寸符合規格、整數放大 | ✔ |
| 敵人朝右、程式中翻轉 | ✔ |
| 透明背景（背景圖除外） | ✔ RGBA PNG |
| 無文字、浮水印 | ✔ |
| 動畫格完整、能正確播放 | ✔ 遊戲內實測（BootScene 依 manifest 建立動畫） |
| 素材能在遊戲中載入 | ✔ 開發版與 `npm run build` 發行版皆無載入錯誤 |
| manifest 所有路徑實際存在 | ✔ build.js 自動檢查（missing files: 0） |

## 4. 程式讀取方式

`src/scenes/BootScene.js` 直接讀取 `config/asset-manifest.json`：`load: "spritesheet"` 的項目用 `displayFrameSize` 切格，有 `anim` 欄位的項目自動建立 `<key>-move`（循環）或 `<key>-play`（一次）動畫。新增素材只要改 `build.js`，不用改遊戲程式。
