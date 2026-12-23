# 交換禮物派對 8 合 1 — 自訂音效替換說明

`gift_v2.html` 內建升級版 **立體擬真 Web Audio API 合成音效**，即使這個資料夾是空的也能直接玩！

想換成你自己的 MP3 音效時，有兩種超簡單方式：

## 方式 A：直接丟 MP3 進來（推薦，免改程式碼）
把 MP3 檔案放進本資料夾 (`assets/sounds/`) 並依照下方檔名命名，`gift_v2.html` 載入時會**自動優先播放 MP3**，沒放的音效則自動使用內建 Web Audio API 合成音備援。

## 方式 B：修改檔名對照表
打開 `gift_v2.html`，搜尋 `const SOUND_FILES = {`，就能修改每個音效對應的檔名；把值改成 `null` 即可強制改回內建合成音。

## 音效檔名清單

| 音效鍵名 (Key) | 建議檔名 | 用途 |
|---|---|---|
| `roulette_tick` | `roulette_tick.mp3` | 俄羅斯輪盤滾球撞格喀聲 |
| `roulette_drop` | `roulette_drop.mp3` | 俄羅斯輪盤落格回彈聲 |
| `wheel_tick` | `wheel_tick.mp3` | 射飛鏢轉盤撥片聲 |
| `dart_throw` | `dart_throw.mp3` | 飛鏢投出破風聲 |
| `dart_hit` | `dart_hit.mp3` | 飛鏢扎中軟木靶聲 |
| `mole_pop` | `mole_pop.mp3` | 地鼠冒出彈跳聲 |
| `mole_whack` | `mole_whack.mp3` | 木槌打中地鼠聲 |
| `ladder_fuse` | `ladder_fuse.mp3` | 爬梯子引信燃燒滋滋聲 |
| `slot_step` | `slot_step.mp3` | 小瑪莉跑燈電子音 |
| `slot_win` | `slot_win.mp3` | 小瑪莉停格連音 |
| `pinball_launch` | `pinball_launch.mp3` | 彈珠台彈簧拉桿發射聲 |
| `pinball_peg` | `pinball_peg.mp3` | 彈珠撞擊鋼釘清脆聲 |
| `pinball_bumper` | `pinball_bumper.mp3` | 彈珠撞擊彈力柱叮咚聲 |
| `pinball_slot` | `pinball_slot.mp3` | 彈珠落入底部木格聲 |
| `claw_move` | `claw_move.mp3` | 夾娃娃機天車移動聲 |
| `claw_drop` | `claw_drop.mp3` | 夾娃娃機下爪聲 |
| `claw_grab` | `claw_grab.mp3` | 夾爪合攏抓起扭蛋聲 |
| `claw_slip` | `claw_slip.mp3` | 扭蛋中途滑落聲 |
| `claw_chute` | `claw_chute.mp3` | 扭蛋掉入取物口聲 |
| `fish_splash` | `fish_splash.mp3` | 下網潑水聲 |
| `fish_catch` | `fish_catch.mp3` | 撈到魚兒叮鈴聲 |
| `reveal` | `reveal.mp3` | 夾娃娃/捕魚揭曉卡片短音 |
| `win` | `win.mp3` | 開獎勝利號角 |
| `ui_click` | `ui_click.mp3` | 按鈕輕快點擊音 |

> **小提示**：透過本地伺服器（如 VS Code Live Server、`python -m http.server`）開啟 `gift_v2.html` 時，瀏覽器會以 Web Audio 解碼播放 MP3（零延遲、可疊音與立體聲定位）；直接雙擊檔案（`file://`）也能自動退回 `<audio>` 元素播放。
