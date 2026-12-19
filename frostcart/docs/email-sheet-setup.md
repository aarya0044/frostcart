# Footer email sign-up: connect it to a sheet

The landing page footer posts each email to a Google Apps Script, which appends a row to a Google Sheet
(timestamp, email, source). In Google Sheets use **File > Download > Microsoft Excel (.xlsx)** to get an Excel copy.

## One-time setup (5 minutes)
1. Create a Google Sheet named "FrostCart emails". In row 1 type: `Time`, `Email`, `Source`.
2. In the sheet: **Extensions > Apps Script**. Replace the code with:

```js
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var data = {};
  try { data = JSON.parse(e.postData.contents); } catch (err) {}
  var email = String(data.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return ContentService.createTextOutput('invalid');
  var existing = sheet.getRange(2, 2, Math.max(sheet.getLastRow() - 1, 1), 1).getValues().flat();
  if (existing.indexOf(email) === -1) sheet.appendRow([new Date(), email, String(data.source || '')]);
  return ContentService.createTextOutput('ok');
}
```
3. **Deploy > New deployment > Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and authorise.
4. Copy the web app URL (ends in `/exec`) into `.env.local` as `VITE_SUBSCRIBE_URL=...` and restart `npm run dev`
   (for hosting, set the same variable in Amplify's environment settings).

## Notes
- The URL is public by design (anyone with it can add a row). The script ignores invalid emails and skips duplicates.
  If it gets spammed, redeploy a new version to get a new URL.
- The page shows the welcome message even when the request fails silently (browsers hide the response of a `no-cors` request).
  Check the sheet after setup to confirm rows arrive.
- You are collecting personal data: keep the sheet private, only use emails for FrostCart updates, and delete on request.
