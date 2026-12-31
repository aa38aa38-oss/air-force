# 阿龜空戰隊

原創直向捲軸彈幕射擊網頁遊戲,手機直式優先。

**開始玩:** https://aa38aa38-oss.github.io/air-force/

- 5 關、5 個多階段 BOSS、4 種難度、4 個角色
- 單人模式,或兩支手機連線雙人合作(開房間、傳連結給朋友)
- 不管用搖桿、拖曳還是鍵盤,移動速度上限都一樣
- 手機:左側虛擬搖桿或直接拖曳,右側嘴砲波、縮殼、狂暴,自動開火
- 按住「縮殼」吸收子彈,放開全部反彈;貪心不放會爆殼
- 電腦:方向鍵移動、空白鍵嘴砲波、按住 X 縮殼、C 狂暴、P 暫停

## 檔案

- `index.html` 介面
- `js/data.js` 難度、關卡、敵人、BOSS 招式、台詞(調平衡改這裡);各關難度爬升看 `RAMP`
- `js/game.js` 主程式
- `js/shell.js` 縮殼反彈與測速規則
- `js/open.js` 開場教學、BOSS 前重來、連續失敗放水
- `js/coop.js` 雙人合作規則與房間畫面,`js/net.js` 連線(不用自己的伺服器)
- `js/audio.js` 即時合成的音效,以及播放 `audio/` 的背景音樂
- `audio/` 八首背景音樂(Gemini 作曲):標題、五關、BOSS、最終 BOSS;由 `tools/build_music.py` 剪成無縫循環
- `art/` 遊戲用圖,`art_src/` 原圖(Gemini 生成)
- `tools/build_art.py` 去背與壓縮,`tools/serve.py` 本機測試(http://localhost:8787),`tools/duo.html` 一頁兩支手機測連線
