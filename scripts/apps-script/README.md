# Pre-Registration Apps Script

Routes pre-registration form submissions into a Google Sheet, saving uploaded files to Drive.

## One-time setup
1. Create (or open) the destination Google Spreadsheet.
2. **Extensions → Apps Script**. Replace `Code.gs` contents with this folder's `Code.gs`. Save.
3. **Deploy → New deployment → Web app.** Execute as: **Me**. Who has access: **Anyone**. Deploy and authorize.
4. Copy the **Web app `/exec` URL**.
5. Set it as `PUBLIC_PREREG_SCRIPT_URL`: in GitHub go to Settings → Secrets and variables → Actions → **Variables** (the workflow reads `vars.*`; a Secret is ignored), or in the local `.env`. Then redeploy the site.
   Deployment order: create the new Apps Script deployment version (see below) BEFORE setting the URL, otherwise decks still fail against the old script.

## Notes
- Files arrive base64-encoded inside the POST (≤20MB/file, ≤35MB total, enforced client-side) and are saved to a Drive folder named `Pre-Registration Uploads`; the sheet stores Drive links that stay private to the script owner.
- The first submission writes the header row automatically.
- `SHEET_COLUMNS` here MUST match `src/lib/pre-registration/sheet-columns.ts` (a build test enforces this).
- After editing `Code.gs`, create a **new deployment version** for changes to take effect.

## After changing Code.gs
Deploy → Manage deployments → Edit → Version: New version → Deploy. The `/exec` URL stays the same.

Uploads are private by default (`SHARE_UPLOADS_PUBLICLY = false` in `Code.gs`). Add reviewers to the "Pre-Registration Uploads" Drive folder instead of sharing links publicly.
