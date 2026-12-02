# SKILLS REGISTRY：工具能力與限制

> 本專案實際使用的 AI 開發工具為 **Claude Code（Anthropic）**，而非課堂範本預設的 Codex。
> `game-skills.txt` 列出的 Skills 是為 Codex 的 skills 安裝器準備的；以下如實記錄每一項的狀態與替代方案。

## 1. game-skills.txt 列出的 Skills

| Skill | 來源 | 用途 | 狀態 | 替代方案 / 實際做法 |
|---|---|---|---|---|
| game-feel | gamedev-skills/awesome-gamedev-agent-skills | 操作手感、打擊回饋 | 未安裝（Codex 專用安裝器） | 依其原則實作：命中閃白、震動、塔的後座 Tween、浮字、音效回饋（VFX_DESIGN.md） |
| game-ui-ux | 同上 | 介面設計 | 未安裝 | 4399 式全滑鼠 UI、塔旁彈出選單、可建造格綠／紅提示、下一波預告 |
| level-design | 同上 | 關卡設計 | 未安裝 | S 形路徑、10 波難度曲線（GAME_BALANCE.md §6） |
| procedural-gen | 同上 | 程序生成 | 未安裝 | **自製程序化像素繪圖工具** `tools/pixel-art/`，固定亂數種子 |
| shader-programming | 同上 | 著色器 | 未安裝 | 不需要；光暈用 Phaser ADD 混合模式 |
| pixelfx | patch-gg/pixelfx | 像素技能特效圖集 | 未安裝 | 特效 spritesheet 由 `sprites.js` 繪製＋Phaser Tween / 粒子 |
| agent-sprite-forge | 0x0funky/agent-sprite-forge | 角色與素材製作 | 未安裝 | 同 procedural-gen 的自製工具 |
| mattpocock/skills | mattpocock/skills | 釐清需求與架構 | 未安裝 | 以訪談＋規格文件釐清需求；程式分層：data / objects / systems / scenes / ui |

未安裝原因：這些 Skills 需透過 `npx skills add` 安裝到 Codex；本次開發使用 Claude Code，且依 AGENTS.md §9.3「不執行來源不明的安裝腳本」原則，沒有另外下載第三方技能套件。所有對應能力都以上表的替代方案完成，**沒有任何一項宣稱為「已安裝」**。

## 2. 實際使用的工具

| 工具 | 版本 | 用途 | 驗證 |
|---|---|---|---|
| Node.js | v26.14.0（官方 LTS） | 執行 Vite、素材腳本 | `node -v` ✔ |
| npm | 11.21.3 | 套件管理 | `npm install` ✔ |
| Vite | 6.3.5（固定版本） | 開發伺服器、發行建置 | `npm run dev`、`npm run build` ✔ |
| Phaser | 3.90.0（固定版本） | 遊戲框架 | 遊戲可執行 ✔ |
| tools/pixel-art | 本專案自製 | 像素素材、概念圖、asset-manifest | `npm run art` → 23 項、缺檔 0 ✔ |
| src/debug/bot.js | 本專案自製 | 自動平衡測試 | 三種難度實測（GAME_BALANCE.md §8）✔ |
| Web Audio API | 瀏覽器內建 | 程式合成音效與配樂 | 無音訊檔、無授權問題 ✔ |
| Claude Code 內建瀏覽器 | — | 遊玩測試、截圖、主控台錯誤檢查 | PLAYTEST.md ✔ |

## 3. 費用

所有工具皆免費、本機執行，未使用任何付費 API 或付費素材。
