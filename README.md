# 比賽計分系統 Competition Scorer

一個功能完整的賽事管理和計分 Web 應用程式，使用 Google Sheets + Apps Script 作為後端。

## 功能特色

### 主辦方功能
- ✅ 建立和管理多個比賽
- ✅ 支援多種比賽格式：
  - 🏆 小組賽 (Round-robin)
  - 🎯 淘汰賽 (Knockout)
  - 🔥 小組晉級賽 (Group + Knockout)
  - ⚙️ 自定義格式

### 計分管理
- 📊 即時錄入比賽分數
- 📈 自動計算積分排名
- 🏅 積分榜顯示（勝/和/負/積分）
- 📋 賽程表查看

### 資料存儲
- ☁️ 使用 Google Sheets 作為資料庫
- 🔄 即時同步更新
- 📱 支援多裝置訪問
- 💾 資料持久化保存

## 專案結構

```
competition-scorer/
├── index.html          # 前端 HTML 結構
├── styles.css          # CSS 樣式表
├── app.js              # 前端 JavaScript 邏輯
├── Code.gs             # Google Apps Script 後端
└── README.md           # 說明文件
```

## 部署步驟

### 第一步：設定 Google Apps Script

1. **建立新的 Google Sheets**
   - 前往 [Google Sheets](https://sheets.google.com)
   - 建立一個新的試算表
   - 記下試算表 ID（在 URL 中 `/d/` 和 `/edit` 之間的字串）
   - 例如：`https://docs.google.com/spreadsheets/d/[THIS_IS_YOUR_SPREADSHEET_ID]/edit`

2. **開啟 Apps Script 編輯器**
   - 在 Google Sheets 中，點擊「擴充功能」→「Apps Script」
   - 刪除預設的 `Code.gs` 內容

3. **複製後端程式碼**
   - 將 `Code.gs` 的完整內容複製並貼上
   - 修改第 5 行：
     ```javascript
     const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
     ```
     改為您的試算表 ID：
     ```javascript
     const SPREADSHEET_ID = '1abc...xyz';
     ```

4. **部署為 Web 應用程式**
   - 點擊右上角「部署」→「新增部署作業」
   - 選擇類型：「網頁應用程式」
   - 設定：
     - 說明：「Competition Scorer API」
     - 執行身分：「我」
     - 具有應用程式存取權的使用者：「任何人」
   - 點擊「部署」
   - **複製 Web 應用程式 URL**（重要！）

5. **授權應用程式**
   - 首次部署時會要求授權
   - 點擊「審查權限」
   - 選擇您的 Google 帳號
   - 點擊「進階」→「前往 [專案名稱]（不安全）」
   - 點擊「允許」

### 第二步：設定前端

1. **修改 API URL**
   - 開啟 `app.js`
   - 修改第 2 行：
     ```javascript
     const API_URL = 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE';
     ```
     改為您從 Apps Script 複製的 Web 應用程式 URL：
     ```javascript
     const API_URL = 'https://script.google.com/macros/s/AKfy...xyz/exec';
     ```

### 第三步：部署前端

有多種方式可以部署前端：

#### 選項 1：使用 GitHub Pages（推薦）

1. 將專案上傳到 GitHub
2. 前往 Repository Settings → Pages
3. 選擇 main 分支
4. 儲存後即可獲得網址

#### 選項 2：使用本地伺服器測試

使用 Python 簡單的 HTTP 伺服器：
```bash
cd competition-scorer
python -m http.server 8000
```
然後訪問 `http://localhost:8000`

使用 Node.js 的 http-server：
```bash
npx http-server competition-scorer -p 8000
```

#### 選項 3：直接開啟檔案

直接在瀏覽器中開啟 `index.html` 檔案

**注意：** 由於 CORS 限制，某些功能可能需要透過伺服器運行。

### 第四步：測試系統

1. **初始化測試資料（可選）**
   - 在 Apps Script 編輯器中
   - 選擇函數 `initializeSampleData`
   - 點擊「執行」
   - 查看執行記錄，找到 Hoster ID

2. **測試前端**
   - 開啟部署的網站
   - 使用測試 Hoster ID 登入：`DEMO_HOST`
   - 應該可以看到範例比賽

3. **建立新比賽**
   - 點擊「建立新比賽」
   - 填寫比賽資訊
   - 選擇比賽類型
   - 輸入參賽隊伍（每行一個）
   - 點擊「建立比賽」

4. **錄入比分**
   - 點擊比賽卡片進入詳情
   - 在「比賽場次」標籤中輸入分數
   - 點擊「保存」
   - 切換到「積分榜」查看排名

## 使用說明

### 登入系統
- 輸入任意主辦方 ID（首次使用會自動建立）
- 系統會記住您的登入狀態

### 建立比賽

#### 小組賽
1. 選擇「小組賽」類型
2. 設定小組數量（例如：4 個小組）
3. 輸入所有參賽隊伍
4. 系統會自動分組並生成小組循環賽

#### 淘汰賽
1. 選擇「淘汰賽」類型
2. 選擇輪數（8強/16強/32強）
3. 輸入參賽隊伍
4. 系統會生成對戰配對

#### 小組晉級賽
1. 選擇「小組晉級賽」類型
2. 設定小組數量和淘汰賽輪數
3. 先進行小組賽，再進行淘汰賽

#### 自定義格式
1. 選擇「自定義格式」
2. 描述您的比賽規則
3. 手動管理賽程

### 錄入比分
1. 進入比賽詳情頁
2. 在「比賽場次」標籤中
3. 為每場比賽輸入兩隊分數
4. 點擊「保存」按鈕

### 查看積分榜
1. 切換到「積分榜」標籤
2. 查看排名、勝負場次、積分等資訊
3. 前三名會顯示金銀銅獎牌圖示

## 資料結構

### Google Sheets 表單結構

#### Competitions 表單
| 欄位 | 說明 |
|------|------|
| ID | 比賽唯一識別碼 |
| Hoster ID | 主辦方 ID |
| Name | 比賽名稱 |
| Type | 比賽類型 |
| Created | 建立日期 |
| Data | 完整比賽資料（JSON） |
| Last Updated | 最後更新時間 |

#### COMP_[ID] 表單（每個比賽獨立表單）
| 欄位 | 說明 |
|------|------|
| Match ID | 比賽場次 ID |
| Group/Round | 組別或輪次 |
| Team 1 | 隊伍 1 |
| Team 2 | 隊伍 2 |
| Score 1 | 隊伍 1 分數 |
| Score 2 | 隊伍 2 分數 |
| Status | 狀態（pending/completed） |
| Updated | 更新時間 |

## 技術架構

### 前端技術
- **HTML5** - 結構與語義
- **CSS3** - 響應式設計與動畫
- **Vanilla JavaScript** - 無框架依賴
- **LocalStorage** - 本地狀態管理

### 後端技術
- **Google Apps Script** - 伺服器端邏輯
- **Google Sheets API** - 資料存儲
- **RESTful API** - 前後端通訊

### API 端點

所有請求都發送到 Apps Script Web App URL：

```javascript
POST /exec
Content-Type: application/json

{
  "action": "ACTION_NAME",
  "data": { ... }
}
```

#### 可用的 Actions：

1. **createCompetition** - 建立新比賽
```json
{
  "action": "createCompetition",
  "data": {
    "id": "comp_123",
    "hosterId": "HOST_001",
    "name": "春季聯賽",
    "type": "group",
    "participants": ["隊伍A", "隊伍B"],
    ...
  }
}
```

2. **getCompetitions** - 獲取主辦方的所有比賽
```json
{
  "action": "getCompetitions",
  "data": {
    "hosterId": "HOST_001"
  }
}
```

3. **getCompetition** - 獲取特定比賽詳情
```json
{
  "action": "getCompetition",
  "data": {
    "competitionId": "comp_123"
  }
}
```

4. **updateMatch** - 更新比賽分數
```json
{
  "action": "updateMatch",
  "data": {
    "competitionId": "comp_123",
    "matchId": "match_456",
    "score1": 3,
    "score2": 1
  }
}
```

## 常見問題

### Q: 如何更新 Apps Script 程式碼？
A: 修改程式碼後，需要建立新的部署版本：
1. 點擊「部署」→「管理部署作業」
2. 點擊編輯圖示（鉛筆）
3. 在「版本」下拉選單選擇「新版本」
4. 點擊「部署」

### Q: 為什麼 API 呼叫失敗？
A: 檢查以下事項：
1. Apps Script 已正確部署為 Web 應用程式
2. `app.js` 中的 API_URL 正確
3. Apps Script 有權限存取 Google Sheets
4. 瀏覽器允許跨來源請求

### Q: 如何備份資料？
A: 
1. 直接下載 Google Sheets 檔案
2. 或使用 Google Sheets 的「建立副本」功能

### Q: 可以多人同時使用嗎？
A: 可以，每個主辦方有獨立的 ID，資料不會互相干擾

### Q: 如何刪除比賽？
A: 目前需要手動在 Google Sheets 中刪除對應的行

## 擴展功能建議

未來可以新增的功能：

- [ ] 比賽結果匯出（PDF/Excel）
- [ ] 即時通知功能
- [ ] 觀眾查看模式（唯讀）
- [ ] 比賽直播計分板
- [ ] 歷史比賽統計
- [ ] 隊伍/選手檔案管理
- [ ] 多語言支援
- [ ] 手機 App 版本

## 授權

MIT License

## 聯絡方式

如有問題或建議，歡迎提出 Issue 或 Pull Request。

---

**祝您使用愉快！🎉**
