# ShikboLab — Backup and recovery

## What holds real data
| Store | What's in it | Where |
|---|---|---|
| Google Sheet behind the Apps Script (the live backend) | Accounts, password hashes, members, progress, payment requests | Your Google Drive |
| Browser `localStorage` | Each visitor's own copy, the admin's local password hash and token | Each device (not a backup) |
| Supabase (future) | Everything in `backend/01_schema.sql` | Supabase project |
| GitHub repo | Site code and `js/content.js` (lessons). **No personal data.** | Public |

## Backup strategy
1. **Google Sheet (daily, automatic).** In the Apps Script editor add a time-driven trigger (Triggers → Add → Day timer) that runs a function like this:
   ```js
   function dailyBackup() {
     var src = DriveApp.getFileById(SpreadsheetApp.getActive().getId());
     var folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('BACKUP_FOLDER_ID'));
     src.makeCopy('shikbolab-backup-' + Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyyy-MM-dd'), folder);
     // keep the last 30 copies
     var files = [], it = folder.getFiles(); while (it.hasNext()) files.push(it.next());
     files.sort(function (a, b) { return b.getDateCreated() - a.getDateCreated(); })
          .slice(30).forEach(function (f) { f.setTrashed(true); });
   }
   ```
   `BACKUP_FOLDER_ID` is a **private** Drive folder (Share → Restricted). Never "Anyone with the link".
2. **Google Sheet (built in).** File → Version history keeps about 30 days of edits. This covers accidental edits, not account loss.
3. **Weekly off-site copy.** Admin → 💾 Backup → download. The file contains student names and payment data:
   - store it on an encrypted drive or in a private cloud folder only;
   - never commit it (`.gitignore` blocks `shikbolab-backup*`, `backups/`, `*.dump`);
   - delete copies older than 90 days.
4. **Supabase (when you move there).** Use a paid plan with daily backups / PITR, plus a weekly `pg_dump` you run yourself:
   `pg_dump "$SUPABASE_DB_URL" -Fc -f shikbolab-$(date +%F).dump`. Keep the DB URL in a password manager, not in a file.

## Recovery procedure
**Lost or corrupted sheet data**
1. Open the newest good copy in the backup folder (or Version history → Restore).
2. In the Apps Script project, point the script at the restored sheet (or copy the tabs back into the original sheet so the Web App URL stays the same).
3. Admin → 🩺 System check. Log in with a test account and confirm progress and plan dates look right.
4. Write down what happened and when in the audit log notes.

**Admin token or Google account compromised**
1. Change the Google account password and turn on 2-Step Verification.
2. Apps Script → Project Settings → Script Properties: set a new `ADMIN_TOKEN` (and new `ADMIN_TOTP_SECRET` once MFA is added), then Deploy → Manage deployments → New version.
3. Check the sheet's recent edits (Version history) for changes you didn't make; restore if needed.

**Restoring from an admin JSON backup**
Admin → 💾 Backup → Restore. The panel saves a `shikbolab-before-restore-*` file first, so the restore itself can be undone.

## Test the backups
Once a month, open one backup copy and check it has today's-ish accounts. A backup you have never opened is not a backup.
