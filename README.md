# 守燈人 Lantern Keeper

> 夜霧吞沒了舊城，只剩廟口的長明燈還亮著。擺設燈籠、鞭炮、銅鑼與天燈，撐過十波夜襲，直到天亮。

![概念圖](references/concept.png)

**▶ 線上遊玩：** https://1448915097-hub.github.io/lantern-keeper/ 　｜　**原始碼：** https://github.com/1448915097-hub/lantern-keeper

## 遊戲介紹

- **類型**：2D 俯視角塔防（Tower Defense）
- **舞台**：虛構的臺灣風舊城夜市，從巷口一路通往廟口
- **目標**：守住長明燈（耐久 20）撐過 10 波，第 10 波 Boss「霧魘大蛇」
- **特色**
  - 4 種防禦塔 × 3 階：燈籠哨（單體、對空）、鞭炮攤（範圍爆炸）、銅鑼台（震波緩速）、天燈塔（長程狙擊、對空）
  - 4 種敵人＋Boss：霧魅、狐火（快）、石甲傀（護甲）、夜蛾（**飛行**，只有部分塔打得到）
  - 2 個主動技能：煙火（範圍爆炸）、晨鐘（全場定身）
  - 提早召喚下一波有獎勵、3 種難度、1–3 星評價與最高分紀錄
  - 從午夜到黎明：每守住一波，畫面就更接近天亮

## 操作方式（只要滑鼠）

| 想做的事 | 怎麼做 |
|---|---|
| 蓋塔 | 點右側的塔 → 點地圖上的綠色空地 |
| 升級 / 販售 | 點已蓋好的塔 → 旁邊出現按鈕 |
| 開始下一波 | 點右下「開始第 N 波」 |
| 技能 | 點「煙火」再點地圖；點「晨鐘」立即生效 |
| 倍速 / 暫停 / 音效 | 右下角小按鈕；右鍵取消選擇 |

（選用快捷鍵：`Space` 下一波、`P` 暫停、`Esc` 取消）

## 安裝與啟動

需要 [Node.js](https://nodejs.org/) 18 以上。

```bash
npm install        # 安裝相依套件
npm run dev        # 啟動開發伺服器，開啟終端機顯示的網址（預設 http://localhost:5173）
npm run build      # 建置發行版到 dist/
npm run preview    # 預覽發行版
npm run art        # 重新產生所有像素素材與 config/asset-manifest.json
```

平衡測試：開啟 `http://localhost:5173/?bot`，在主控台執行 `botInit('normal'); botRun(9000)`。

## 使用技術

Phaser 3.90.0、JavaScript（ES Modules）、HTML、CSS、Vite 6.3.5、Web Audio API（程式合成音效）、GitHub Actions + GitHub Pages。

## 已完成的功能

- [x] 地圖、路徑、可建造格子判定
- [x] 4 種塔 × 3 階、升級、販售（退 70%）
- [x] 4 種敵人、飛行／護甲規則、Boss（召喚＋暴怒）
- [x] 10 波波次、下一波預告、提早召喚獎勵
- [x] 煙火、晨鐘技能（冷卻顯示）
- [x] 香火錢、長明燈耐久、分數、星級、最佳紀錄
- [x] 勝利（黎明）／失敗（熄燈）結算、再玩一次、回標題
- [x] 倍速、暫停、靜音
- [x] 像素美術、動畫、特效、音效、配樂
- [x] 自動平衡測試機器人

## 素材來源與生成方式

所有圖片都由本專案的 `tools/pixel-art/`（Node.js 程序化像素繪圖）依 [ART_BIBLE.md](ART_BIBLE.md) 的調色盤繪製：原始 1x 檔在 `art/raw/`，放大 2 倍的正式素材在 `public/assets/`，清單在 `config/asset-manifest.json`。音效與配樂由 Web Audio API 即時合成。**沒有使用任何外部或付費素材。**

## 規格文件

| 文件 | 內容 |
|---|---|
| [docs/GAME_PROPOSAL.md](docs/GAME_PROPOSAL.md) | 遊戲提案、參考遊戲分析、產生 GDD 的提示詞、迭代修改紀錄 |
| [GDD.md](GDD.md) | 遊戲設計文件（玩法、操作、塔、敵人、Boss、關卡、MVP 範圍） |
| [AGENTS.md](AGENTS.md) | AI 開發規範（教師範本＋本專案追加規範） |
| [WORKFLOW.md](WORKFLOW.md) | 開發階段、完成條件、程式結構 |
| [ART_BIBLE.md](ART_BIBLE.md) | 美術風格、調色盤、技術規格 |
| [CONCEPT_PROMPT.md](CONCEPT_PROMPT.md) | 概念藝術 |
| [IMAGE_GENERATION.md](IMAGE_GENERATION.md) | 素材生成規格與品質檢查 |
| [VFX_DESIGN.md](VFX_DESIGN.md) | 技能與戰鬥特效 |
| [GAME_BALANCE.md](GAME_BALANCE.md) | 全部數值與平衡測試數據 |
| [SKILLS_REGISTRY.md](SKILLS_REGISTRY.md) | 工具能力與限制 |
| [PLAYTEST.md](PLAYTEST.md) | 遊玩測試紀錄 |
| [PROGRESS.json](PROGRESS.json) | 開發進度 |

## 已知限制

- 只支援桌面瀏覽器，未針對手機觸控最佳化。
- 只有一張地圖。
- 視窗很窄時 UI 文字會縮小。

## 後續改善方向

- 第二張地圖「港邊魚市」與多條路徑
- 塔的分支進化（例如燈籠哨 → 走馬燈）
- 無盡模式與排行榜
