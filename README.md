# BrowserCtl 🛰️

שליטה מלאה בדפדפן Chrome מהמחשב שלך — דרך פורט מקומי מאובטח (127.0.0.1 בלבד).

התוסף מאפשר לכלי חיצוני (כמו Freebuff/AI) לשלוח לו פקודות: פתיחת טאבים, קריאת וכתיבת עוגיות,
הרצת JavaScript בדפים, צילומי מסך, היסטוריה, הורדות, התראות ועוד — **בלי דגלים, בלי CDP, בלי טריקים**.

---

## ארכיטקטורה

```
אתה / AI  ──►  tools/bctl.js (CLI)  ──►  tools/control-server.js (relay מקומי)
                                              │  ws://127.0.0.1:9798  + טוקן
                                              ▼
                                        התוסף BrowserCtl
                                        (offscreen WebSocket bridge)
                                              │
                                              ▼
                                   Service Worker (chrome.* APIs)
                                   טאבים • עוגיות • סקריפטים • הורדות...
```

- **השרת** (`tools/control-server.js`) — גשר WebSocket מקומי, **אפס תלותויות**, נקשר ל-`127.0.0.1` בלבד.
- **התוסף** מתחבר החוצה לשרת (לא צריך הרשאות מיוחדות, עובד גם מאחורי חומת אש).
- **טוקן** — סוד משותף בין השרת לתוסף; בלי הטוקן שום חיבור לא מתקבל.

---

## התקנה (פעם אחת)

### 1. טעינת התוסף בכרום

1. פתח את `chrome://extensions`
2. הפעל **מצב פיתוח** (Developer mode) בפינה
3. לחץ **"טעינת פריט Unpacked"** ובחר את התיקייה `browserctl/`
4. פתח את דף ההגדרות של התוסף (לחץ על האייקון שלו → "הגדרות" או "פרטים → אפשרויות")

### 2. הפעלת השרת המקומי

בטרמינל (בתיקיית הפרויקט):

```bash
node tools/control-server.js
```

השרת מדפיס **טוקן** (ונשמר גם בקובץ `tools/bctl.token`).

### 3. קישור התוסף לשרת

בדף ההגדרות של התוסף:
- הדבק את הטוקן בשדה "טוקן חיבור" (או לחץ 🎲 ליצירת אחד ושמור)
- ודא שהפורט תואם (ברירת מחדל `9798`)
- לחץ **שמור הגדרות**

התוסף מתחבר אוטומטית — נראה את הנקודה הירוקה "מחובר".

> **קיצור דרך:** אם הטוקן כבר הוזן פעם אחת, התוסף זוכר אותו — צריך רק להפעיל את השרת.

---

## שימוש

```bash
# רשימת כל הטאבים
node tools/bctl.js tabs.list

# הטאב הפעיל
node tools/bctl.js tabs.active

# פתיחת טאב חדש
node tools/bctl.js tabs.open '{"url":"https://example.com"}'

# הרצת JavaScript בטאב (אובייקט/ערך מוחזר)
node tools/bctl.js tabs.js '{"id":123,"code":"return { title: document.title, url: location.href };"}'

# הרצה ברמת DevTools (חופשי מ-CSP של הדף)
node tools/bctl.js tabs.eval '{"code":"document.title"}'

# טקסט הדף
node tools/bctl.js tabs.html '{"max":1000}'

# התקנה על פרופיל חדש — בלי להדביק טוקן ביד!
# 1) ה-relay רץ: node tools/control-server.js
# 2) chrome://extensions → מצב מפתח → טען פריט לא ארוז → תיקיית browserctl
# 3) הקוד החדש מתחבר אוטומטית: אם אין טוקן בזיכרון, התוסף שולף אותו מה-relay
#    (http://127.0.0.1:9798/token) ושומר לעצמו. אין צורך להזין כלום.
#    אם התוסף כבר היה טעון לפני הגרסה הזו — לחץ reload בכרטיס שלו (או אתחל כרום).

# צילום מסך (מחזיר dataUrl PNG)
node tools/bctl.js tabs.screenshot

# עוגיות
node tools/bctl.js cookies.list '{"domain":"example.com"}'
node tools/bctl.js cookies.get '{"url":"https://example.com","name":"sid"}'
node tools/bctl.js cookies.set '{"url":"https://example.com","name":"k","value":"v"}'
node tools/bctl.js cookies.remove '{"url":"https://example.com","name":"k"}'

# היסטוריה והורדות
node tools/bctl.js history.search '{"text":"youtube","max":10}'
node tools/bctl.js downloads.list '{"max":5}'

# התראה
node tools/bctl.js notifications.send '{"title":"היי","message":"מהטרמינל!"}'

# מצב החיבור
curl http://127.0.0.1:9798/health
```

כל פקודה מחזירה JSON. סטטוס יציאה: `0` = הצלחה, `1` = שגיאה.

---

## פקודות מלאות

| פקודה | פרמטרים | תיאור |
|---|---|---|
| `ping` | — | בדיקת חיים |
| `info` | — | שם, גרסה, האם הוגדר טוקן |
| `tabs.list` | — | כל הטאבים |
| `tabs.active` | — | הטאב הפעיל |
| `tabs.open` | `url`, `active?` | פתיחת טאב |
| `tabs.close` | `id` או `ids[]` | סגירת טאבים |
| `tabs.navigate` | `id`, `url` | ניווט |
| `tabs.js` | `id?`, `code`, `params?`, `world?` | הרצת JS (fallback אוטומטי ל-DevTools אם ה-CSP חוסם) |
| `tabs.eval` | `id?`, `code` | הרצת JS ברמת DevTools — עוקף CSP |
| `tabs.html` | `id?`, `max?` | טקסט הדף |
| `tabs.screenshot` | `id?` | צילום מסך PNG (dataUrl) |
| `cookies.list` | `domain?` | כל העוגיות |
| `cookies.get` | `url`, `name` | עוגיה אחת |
| `cookies.set` | `url`, `name`, `value`, ... | כתיבת עוגיה |
| `cookies.remove` | `url`, `name` | מחיקת עוגיה |
| `downloads.download` | `url`, `filename?` | הורדה |
| `downloads.list` | `max?` | הורדות אחרונות |
| `history.search` | `text?`, `max?` | חיפוש בהיסטוריה |
| `bookmarks.list` | — | סימניות |
| `notifications.send` | `title`, `message` | התראה |
| `voice.execute` | `text` | **שליטה קולית** — מפרש פקודה בעברית לפעולת דפדפן |
| `storage.get` / `storage.set` | — | אחסון התוסף |
| `log.get` | — | יומן ביקורת |

---

## 🎙️ שליטה קולית (דרך קו טלפון של ימות)

אפשר לחבר את BrowserCtl למערכת טלפונית של ימות (Yemot) — מתקשר לקו, משאיר הודעה קולית,
וההודעה מתומללת ומבוצעת בדפדפן אוטומטית.

### פקודת `voice.execute`

מקבלת טקסט בעברית ומבצעת פעולה בדפדפן:

```bash
# פתיחת אתר / חיפוש בגוגל
node tools/bctl.js voice.execute '{"text":"פתח youtube.com"}'
node tools/bctl.js voice.execute '{"text":"חיפוש היסטוריה של פורום"}'

# רשימת טאבים
node tools/bctl.js voice.execute '{"text":"מה פתוח"}'

# צילום מסך
node tools/bctl.js voice.execute '{"text":"צלם מסך"}'

# סגירת הטאב הפעיל
node tools/bctl.js voice.execute '{"text":"סגור את הטאב"}'
```

תבניות מובנות: **פתח … / לך ל …** · **מה פתוח / רשימת טאבים** · **צלם מסך** · **סגור טאב** · **חיפוש …**.
מה שלא מזוהה → נפתח כחיפוש בגוגל.

### הגשר הקולי המלא (`tools/voice-bridge.js`)

מחבר קו ימות → מחשב:

```
מתקשר → קו ימות → הודעה קולית → YemotManager (mirror.db)
     → tools/voice-bridge.js פולאינג → הורדת WAV → תמלול (Gemini) → voice.execute → דפדפן
```

הרצה:

```bash
node tools/voice-bridge.js            # כברירת מחדל עוקב אחרי הקו 0772226518
# הגשר משתמש כברירת מחדל בקו 0772226518; אין קו חלופי מוגדר כאן.
```

דרישות:
- YemotManager רץ (עם הקו מחובר) ו-BrowserCtl relay רץ
- **מפתח Gemini** — נשמר בקובץ `.freebuff/gemini.key` (מקומי בלבד, כמו ה-token).
  - מסלול התמלול הראשי הוא **ישיר מול Google Gemini API** (`gemini-3.5-flash`), אמין ואינו תלוי
    במנגנון הפנימי של YemotManager. מודל אחר: `GEMINI_MODEL=gemini-3.6-flash node tools/voice-bridge.js`
  - אם המפתח המקומי חסר, הגשר נופל על `/api/transcribe` של YemotManager (דורש פרופיל AI פעיל)
- המתקשר משאיר הודעה דרך שלוחת הקלטה/תא קולי בקו
- הגשר מזהה הקלטות בשני מסלולים: הודעות עם תאריך (`kind='messages'`)
  **וגם** הקלטות תא קולי (`Star/2/*.wav` — `kind='files'` עם size+duration)

### 🎯 ניתוב לפי יעד בהודעה הקולית

מתחיל את ההודעה במילת יעד כדי לבחור איפה לבצע:

| התחלה | משמעות | דוגמה |
|---|---|---|
| `דפדפן` / `כרום` | מבצע בדפדפן (Chrome) | "דפדפן: פתח יוטיוב" |
| `אתה` / `freebuff` | שומר את הבקשה לתור Freebuff + מאשר קליטה | "אתה: תזמין לי כרטיס לרכבת" |
| `מחשב` / `דסקטופ` | פותח קבצים / מדפיס במחשב (לא בדפדפן) | "מחשב: הדפס את המכתב" |
| בלי יעד | ברירת מחדל — דפדפן | "פתח גוגל" |

**שאלות כלליות** (מה/מי/איפה/מתי/כמה…): עונות ישירות מ-Gemini בעברית בלי לפתוח
דפדפן — למשל "מה המגדל הגבוה בישראל". התשובה נשארת כסיכום קולי בשלוחה 1.

**אנשי קשר ממייל:** `gmail-watch.js` בונה ומעדכן את `.freebuff/contacts.json` (שם + כתובת
מייל מתוך הפיד). בפקודות מייל — "שלח מייל לגפן" — השם מוחלף אוטומטית בכתובת המייל האמיתית.

**פעולות מחשב (קובץ/הדפסה):**
- `פתח קובץ <שם>` — חיפוש בשולחן העבודה/מסמכים/הורדות ופתיחה באפליקציית ברירת המחדל.
- `הדפס <שם>` — שליחה למדפסת ברירת המחדל (דורש אישור "אישור" בהודעה חוזרת).
- בדיקה: `node tools/voice-bridge.js` ולוג `.freebuff/voice-bridge.log`.

**מענה מידע מקומי:** תשובות מוכנות ב-`.freebuff/knowledge.json` נענות מיד בהודעה
קולית (למשל אוטובוס חיפה→בני ברק: קו 970 אגד ישיר). כל נושא שתרצה — אפשר להוסיף
שם והוא ייענה בלי דפדפן.

### 🔒 שער אישור לפעולות רגישות

פעולות שמתאימות לדפוסים ב-`requireApproval` (בקובץ ההגדרות) לא מתבצעות מיד:
הגשר משאיר הודעה "הבקשה דורשת אישור — השאר הודעה חוזרת עם המילה אישור".
הודעה חוזרת עם **אישור/כן** מבצעת, עם **ביטול/לא** מבטלת. ברירת מחדל: שליחת מייל,
מחיקה. כל דבר אחר שתרצה לאשר מראש — הוסף דפוס לקובץ ההגדרות.

### 🕐 דוח פעילות שעתי (activity-brief)

`tools/activity-brief.js` — כל שעה משאיר הודעה קולית + בזז עם:
מיילים חדשים, הפעולות הקוליות האחרונות, ההתראות האחרונות וסטטוס הטאבים.
מריץ אוטומטית עם הסטארט-אפ (`start-voice-stack.ps1`). בדיקה ידנית:
`node tools/activity-brief.js --dry` (רק מדפיס, לא שולח) או `--watch` (לולאה).
תדירות: `briefEveryMin` בקובץ ההגדרות (ברירת מחדל 60 דקות).

### ✉️ פקודות מייל ונסיעות קוליות

- `תענה למייל מ-שם: טקסט` → פותח את השרשור בג'ימייל ומכין טיוטה (לא שולח אוטומטית — דורש אישור).
- `פתח מייל מ-שם` → פותח חיפוש בג'ימייל.
- `אוטובוס מ-חיפה ל-בני ברק` → פותח מסלול תחבורה ציבורית במפות Google.
- בקשות עם יעד `אתה` נשמרות ב-`.freebuff/freebuff-requests.log` וממתינות ל-Freebuff.

**חשוב:** YemotManager מסנכרן את הקו רק כשהוא רץ. אם הקלטה נראית באתר call2all
אבל לא מגיעה לגשר — הפעל סנכרון ידני:
`curl -X POST 'http://127.0.0.1:5050/api/sync/start?system=<הקו>' -H 'X-YM-Token: <טוקן>' -d '{"full":true,"downloadAudio":true}'`

הלוג נשמר ב-`.freebuff/voice-bridge.log` והקלטות ב-`.freebuff/voice-inbox/`.

### 🔔 מערכת ההתראות הקוליות (`tools/notify.js` + `tools/gmail-watch.js`)

**בכל פעם שמסתיימת משימה — המערכת משאירה הודעה קולית + צינתוק (בזז) לטלפון.**

המעגל:

```
משימה הושלמה (או מייל חדש) → notify.js → TTS בעברית (Gemini ישיר)
     → העלאה לשלוחה 1 (Star/1, שם N_*.wav) → צינתוק חינמי יחיד ל- tzl:personal
המשתמש רואה בזז → חוזר לקו 0772226518 → *1 (שלוחה 1) → שומע את ההודעה והאופציות
```

שליחה ידנית:

```bash
node tools/notify.js --text "המשימה הושלמה" --options "1 - המשך, 2 - סיום" --beep
# --phone 05xxxxxxxxx — שומר את המספר בקובץ ההגדרות (פעם אחת)
```

ניטור מיילים אוטומטי (רץ ברקע, פולאינג כל 60 שניות):

```bash
node tools/gmail-watch.js
# מייל חדש → הודעה קולית: "התקבל מייל חדש מ-<שולח>: <נושא>" + צינתוק
```

**חשוב לדעת:**
- **הצינתוק מוגדר כמסלול חינמי יחיד** דרך רשימת `tzl:personal`; אין מסלול בתשלום ואין fallback.
- **הפתרון — מסלול חינמי (`tools/notify.js` → `sendFreeTzintuk`):** שליחה ישירה מול
  שרת Yemot (`RunTzintuk`) דרך **רשימת צינתוקים חינמית** (`phones=tzl:...`) —
  אומת בשידור חי: `biling: "0.00"` גם עם יתרת יחידות 0.
  ההגדרות בקובץ `.freebuff/notify-settings.json` תחת `freeBeep` מכילות **מסלול יחיד בלבד**:
  `{ "system": "0772226518", "secretFile": ".freebuff/yemot-new.key", "list": "personal" }`.
  **הבזז אמור להופיע מהמספר 0772226518**, ללא fallback וללא מסלול בתשלום.
- **המספר שלך (0534177684) רשום כפעיל ברשימת `personal`** של מערכת 0772226518.
- אם השליחה נכשלת, המערכת מדווחת שגיאה ולא מנסה מספר מערכת אחר.
- הרשמה לרשימה החינמית נעשית דרך ה-IVR; ה-API אינו מאפשר להוסיף מנוי ישירות.
- מספר הטלפון מוגדר ב-`.freebuff/notify-settings.json` (`phones`) — בלי מספר, ההודעה
  מועלת אבל אין בזז.
- הקבצים של המערכת (`N_*.wav`) **מסוננים אוטומטית** מהגשר הקולי — הם לא מתבצעים כפקודות.

### הפעלה אוטומטית עם Windows (בלי להריץ ידנית)

הכל מוכן להפעלה אוטומטית בכל כניסה ל-Windows:

```bash
# התקנה חד-פעמית: מעתיק את המאתחל לתיקיית Startup
powershell -NoProfile -ExecutionPolicy Bypass -File tools/start-voice-stack.ps1
#   → גם מפעיל את ה-relay ואת הגשר מיד
```

מה קורה אחר כך:
- בכל התחברות ל-Windows, `VoiceStack.vbs` (בתיקיית Startup) מריץ את `start-voice-stack.ps1` בלי חלון
- הסקריפט מפעיל את `control-server.js` (relay), `voice-bridge.js`, `gmail-watch.js`
  **וגם** `activity-brief.js --watch` (דוח שעתי) — **רק אם הם לא כבר רצים** (אידמפוטנטי — אין כפילויות)
- לוג ההפעלה: `.freebuff/voice-stack.log`

**ביטול:** מחק את הקובץ `%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\VoiceStack.vbs`
(או הרץ `Remove-Item "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\VoiceStack.vbs"`).

---

## אבטחה

- השרת נקשר ל-`127.0.0.1` בלבד — לא נגיש מהרשת.
- טוקן חובה בכל חיבור; בלי הטוקן החיבור נסגר (`E_BAD_TOKEN`).
- מתג "שליטה פעילה" בדף ההגדרות מכבה את כל הפקודות.
- כל פעולה מתועדת ביומן ביקורת בדף ההגדרות (100 אחרונות).
- דף ההגדרות מציג את סטטוס החיבור בזמן אמת.

> ⚠️ תוסף זה נותן שליטה מלאה (כולל עוגיות וכתיבה בדפים) — השתמש בו רק במחשב שלך,
> אל תפרסם אותו בחנות, והשהה/כבה אותו כשאתה לא משתמש.

---

## הגדרות משתנות

```bash
# פורט אחר
BCTL_PORT=9799 node tools/control-server.js
node tools/bctl.js ...   # עם BCTL_PORT=9799

# טוקן מפורש
BCTL_TOKEN=my-token node tools/control-server.js
```

יש לעדכן גם את שדה הפורט בדף ההגדרות של התוסף אם משנים אותו.
