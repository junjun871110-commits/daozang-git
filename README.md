# daozang-git：道藏智慧庫程式版本庫

依〈方案_版本控制與自動更新〉v02（Jun 12/03 14:35 定折中方案）。版本控制 1.0 建立於 2026-12-03。

## 一、放什麼、不放什麼
1. 只放程式、設定、檢查表、規則文件（派工包、分身規則）。
2. 不放：定本、快照、影像、Jun 答案、匯出檔、測試結果。這些留 NAS，照「新檔名不覆寫」。
3. 校勘台站台的純資料檔（題目、逐字、頁表等 69 檔）不收，只在 `jiaokantai/site_5c08_資料清單.tsv` 記檔名、大小、sha256；判定規則＝長行（>2000 字）佔檔案 50% 以上且「function」出現 ≤2 次，或站台子資料夾的 json。
4. 程式和資料混在同一檔的（例：coll25.js、batch31.js、qimg26.js）有收，因為少了它們站台建不起來。推上 GitHub 前要由 Jun 決定這幾檔要不要一起推（見收件）。

## 二、資料夾
| 資料夾 | 內容 | 來源（詳見 收錄清單.tsv，每檔有 sha256） |
|---|---|---|
| jiaokantai/site_5c08/ | 校勘台正式台 1796287966-5c08（build n7-v06-s30a）的程式檔 79 個 | 校勘台系統 30.0 備份 `_分割_校勘台系統30.0_v01`（a6f268fc06c3f5de）的 w30/s30p；與修正紀錄 7 檔 sha 全同 |
| jiaokantai/w30/ | 30.0 的修補（m22、pv30）、測試、自動匯出工具 v01／v02 | 同上 |
| jiaokantai/build28/ | 建站程式 build28h.sh、30 支修補、影響判斷 impact28、t27 測試腳本 | `校勘台系統28.0_工具與測試補_v08_20261202.tgz` |
| chaxuntai/ | 對話式查詢台：cx10、gk10（關卡）、rp10、rf10、split10、cmp12、分身規則 v02–v06 | `_查詢介面/查詢台_v01_20261203/` |
| chaxun_jiemian/ | 查詢介面資料層：zl10、ord33、upd10、map10、base10、tile10 | `_查詢介面/` 各資料夾 |
| fanyi/ | 翻譯：mkin11、asm11、check_tr、fin11、fincd、fin_v03、trmap10、merge_tr10、cmp_units、派工包 | `_查詢介面/翻譯*` |
| zongjian_yanshou/ | 總監驗收：check_snap、chk_ans v01／v02 | `_工作區備份/總監12.0_快照驗收_v01_20261203/` |
| tools/ | 秒級檢查、git 鉤子、NAS 備份 | 版本控制 1.0 新寫 |
| config/ | 設定值（NAS 掛載位置）。路徑只准寫在這裡 | 版本控制 1.0 新寫 |

收錄時保留原檔名（含 _v01、_v02），一個字都沒改。

**總監 12/03 18:45 定**：
1. 以後改程式直接改同一檔名，舊版由 git 記；NAS 上既有的程式檔、資料檔照舊「不覆寫、新檔名」。
2. 各線改完程式自己存版本（commit），鉤子會擋錯；總監只看 NAS 備份紀錄與存版本清單。
3. 程式和題目資料混在一起的 20 檔（清單 config/github_exclude.txt）不推 GitHub，本機與 NAS 照收；之後把資料拆成獨立檔，程式部分才推。

## 三、存版本（commit）時自動做的事
1. 存之前（pre-commit，約 1–3 秒）：`tools/checks/precheck.py`
   - 語法：py、js、json、sh、index.html 內嵌程式。
   - 校勘台同名函式重複定義：只准減不准增（和上一版比）。目前 = 見第一次存版本的輸出。
   - 寫死路徑：每個檔只准減不准增；新檔 0。路徑寫進 config/。
   - 不收：影像、壓縮檔、jsonl、5 MB 以上的檔。
   - 新增的行不准有密碼或金鑰。
   - 快速測試：tools/checks/quick/test_*.py（每支 20 秒內）。
   - 沒過就不存，畫面列出原因。
2. 存之後（post-commit）：①當天第一次存版本時，把整個版本庫打成一份 bundle 存到 NAS `_版本庫/每日備份/daozang-git_日期.bundle`（新檔名、不覆寫、不刪；附 .sha256；`_版本庫/備份紀錄.tsv` 加一行）。要馬上多存一份：`python3 tools/backup/nas_daily.py --now`。②同步 GitHub（見第五節）。
3. 鉤子放在 `tools/hooks/`，用 `git config core.hooksPath tools/hooks` 啟用（已設定）。新電腦 clone 後要再設一次。

## 四、還原
1. 從 NAS：`git clone /Volumes/daozang/_版本庫/每日備份/daozang-git_日期.bundle 新資料夾名`
2. 看某檔的歷史：`git log --follow -- 路徑`；看改了哪幾行：`git show 版本號`。

## 五、GitHub
1. 每次存版本後，`tools/github/sync_github.py` 把 main 去掉不推的檔，存成本機分支 github；Mac 本機的系統排程（tools/github/mac_push.sh，每 5 分鐘）再推到 GitHub 私人存放處的 main。Claude 工作區的網路不准推送，所以推送一定在 Mac 本機做。本機 main 不受影響。安裝排程：在 Mac 終端機執行一次 `sh ~/daozang-git/tools/github/install_mac_push.sh`。
2. 遠端名稱 github；權杖由 Jun 自己存在 .git/github_credential（不在版本庫裡、不推送）。推送紀錄在 .git/github_push.log。
3. GitHub 上再跑一次秒級檢查（.github/workflows/precheck.yml）。
