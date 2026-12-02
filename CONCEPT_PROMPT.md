# CONCEPT PROMPT：《守燈人》概念藝術

> 狀態：**已完成並確認**。輸出：`references/concept.png`、`references/player_master.png`、`references/enemy_master.png`。

## 1. 設計目的

在大量製作素材前，先用一張完整遊戲畫面確認：色彩對比（暖色塔 vs 冷色敵人）、路徑可讀性、UI 配置、單位大小是否合適。

## 2. 生成方式

本專案的開發環境沒有可用的 ImageGen 工具（見 SKILLS_REGISTRY.md），因此概念圖由 `tools/pixel-art/build.js` 以**同一套程式繪製的正式素材**組合而成。好處是概念圖與遊戲內素材 100% 一致，不會出現「概念圖很美、實際素材不同」的落差。

## 3. 構圖

- 上方 HUD 條（長明燈耐久、香火錢）。
- 左側 960×576 的地圖：S 形石板巷從左邊巷口延伸到右側廟口。
- 右側 240 寬的建造面板，4 張塔卡片。
- 地圖上擺放 6 座不同等級的塔、各種敵人、Boss 與一個爆炸特效，模擬第 7–10 波的戰況。

## 4. 等效提示詞（若改用 ImageGen 時使用）

```text
Top-down 3/4 view pixel art tower defense game screenshot, 16-bit style, night scene of a fictional
Taiwanese old-town night market with red brick alleys and stone-slab path winding in an S shape to a small
temple with a glowing bronze lamp. Warm-colored defense towers (red paper lantern posts, firecracker stalls
with striped awnings, bronze gong frames, bamboo towers with floating sky lanterns) versus cool-colored
mist monsters (pale blue ghosts, icy-blue fox spirits, stone golems with cyan cracks, purple moths, an
indigo serpent boss with bronze horns). Dark indigo UI panel on the right with gold borders.
1px dark outlines, limited palette, crisp pixels, no text, no watermark.
```

## 5. 需要避免

真實廟宇名稱與神像、文字、寫實風格、血腥、過多雜訊讓路徑看不清楚。

## 6. 確認結果

| 檢查項目 | 結果 |
|---|---|
| 塔與敵人冷暖色是否分得開 | ✔ |
| 路徑是否一眼可辨 | ✔ |
| 單位在 48 px 格子內是否清楚 | ✔ |
| UI 是否遮住地圖 | ✔ 地圖與面板分開 |
| 調整 | 敵人總覽圖寬度不足、長明燈被截掉 → 已加寬重新輸出 |
