# 班級情緒雷達 class-emotion-radar

新的 GitHub + Firebase 專案，用來建立班級情緒儀表板、情緒詞彙學習與即時展示牆。

這個資料夾是獨立專案，不讀寫也不修改「情緒大飯店」資料。

## 功能

- V2 新增低年級「天氣卡模式」：學生先選太陽、彩虹、微風、小雨、烏雲、打雷或問號雲，再選 1 到 3 個簡單心情詞。
- 學生不需要輸入班級代碼或活動代碼。
- 學生先點選自己的座號；低年級可用天氣卡，中高年級可用情緒儀表位置與情緒詞。
- 已完成打卡的座號會用黃、綠、藍、紅標示目前情緒區。
- 問號雲會以灰色標示，供學生表達「還說不出來」，不納入四區比例。
- 系統會依瀏覽器/電腦日期自動切換每日資料，例如 `2026-05-11`。
- 教師端可清空今日打卡；只刪今天資料，不刪班級設定或其他日期資料。
- 展示牆會顯示最近 7 天黃、綠、藍、紅四區變化。
- 教師管理內容登入成功後才顯示。
- 點擊展示牆座號會開啟資訊視窗，顯示情緒詞與收到的支持句，不顯示支持者。
- 「想讓老師知道」只寫入教師完整資料，不公開在展示牆。
- Mood Meter 採「愉悅/舒適」與「能量/活力」雙軸。
- 教師可切換簡化詞彙與完整 10x10 詞彙。
- 展示牆即時顯示座號、情緒點、象限、情緒詞與高頻詞。
- 自由文字原因與需求只給教師看，不公開到展示牆。
- 同儕互動只允許預設支持句卡，不開放自由留言。

## 檔案

- `index.html`：主介面。
- `styles.css`：視覺樣式。
- `app.js`：Firebase 與互動邏輯。
- `firebase-config.js`：Firebase 專案設定。
- `firebase-config.example.js`：設定範本。
- `firestore.rules`：Firestore 隱私規則。
- `firebase.json`：Firebase Hosting / Firestore 部署設定。

## Firebase 設定

1. 到 Firebase Console 建立 Web App。
2. 複製 Firebase config 到 `firebase-config.js`。
3. 將 `CLASS_EMOTION_RADAR_ADMIN_EMAILS` 改成教師 Google 帳號。
4. 啟用 Firebase Authentication 的 Google 登入。
5. 啟用 Firestore Database。
6. 部署規則與網站。

```powershell
firebase deploy --only firestore:rules
firebase deploy --only hosting
```

## 建立班級設定

1. 開啟網站。
2. 到「教師端」用 Google 登入。
3. 設定班級名稱、座號上限、詞彙模式、年級層級與低年級顯示方式。
4. 按「建立 / 更新活動」。
5. 學生回到「學生打卡」，直接點選座號即可使用。

第一版使用固定班級路徑 `classes/main`，每日打卡會自動存到當天日期，例如 `classes/main/sessions/2026-05-11`。

日期變更時，學生座號上限、班級名稱、詞彙模式會沿用教師設定；學生當日打卡資料會自然變成空白。昨天以前的資料保留在舊日期底下，教師可回頭匯出。

## 清空今日打卡

教師端按「清空今日打卡」會刪除當天：

- `checkins`
- `publicEntries`
- `supports`

不會刪除：

- 班級設定
- 教師 Email
- 詞彙模式
- 其他日期的歷史資料

## 隱私設計

- `checkins` 是教師完整資料，包含自由文字與需求。
- `publicEntries` 是展示牆資料，只包含座號、座標、象限與情緒詞。
- `publicEntries.supportCards` 只保存最近收到的預設支持句卡 ID，不保存贈與者。
- `supports` 只接受預設支持句卡 ID。
- 未登入者不能讀完整打卡資料。
- 教師必須在班級文件的 `teacherEmails` 中，才可讀完整資料。

## 本機預覽

如果尚未填 Firebase config，網站會進入示範模式。

```powershell
npx serve .
```
