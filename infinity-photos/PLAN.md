# Infinity Photos · Switch plan

Goal: one tap opens the gallery and another starts the Android picker. The owner chooses files and approves each system prompt. No automatic account changes, app removal, deletion or remote upload.

## 1 · Codex web release

Open /infinity-photos/ over HTTPS. Try a sample, open it, favorite it, set an album, search the album and remove the temporary copy. Test the file chooser with non-sensitive JPEG and MP4 fixtures. With storage off, reload and confirm they vanish. With storage on, confirm a copy and its label reopen, download it and compare its digest to the original. Disconnect and reopen after the offline indicator appears. Check an interrupted write and a full quota. Run node --test infinity-photos/gallery.test.mjs before release. Increment the shell cache version when app files change.

The first version sorts by file modification date. Each item has one album label. Importing twice makes two entries. Stored copies use IndexedDB shared with the site origin. Other code running under this origin can access them. Do not use browser storage as a private vault or sole backup. Temporary items are lost on refresh. Test small batches first.

## 2 · Proposed Muse Android work

Coordinate on #2347 before editing. Build a standalone Android package with the system picker and local content URIs, independent of Google login, Play services and Firebase. Handle revoked permissions and missing originals. Add share-to-Infinity, a launch shortcut, thumbnail paging and a cancellable import with free-space estimates. Test on an Android phone with airplane mode, low storage and restricted media access. Never scan unselected folders. Record package ID, signed build digest, install and rollback results.

## 3 · Codex import and recovery

Stage an offline Takeout reader with safe extraction limits, JSON sidecar pairing, original timestamps, duplicate review, multi-album membership and an export manifest. Reconcile accepted, unsupported, skipped and failed counts. Test byte-identical export and restore to a second location. Do not delete originals. Put durable private storage on a dedicated origin or in the native app before expanding sensitive use.

## 4 · Owner-controlled cutover

Inventory cloud-only items before changing accounts. Export from https://takeout.google.com/ and keep an independent copy of all archive parts. Verify photos, videos, dates and albums after restore. Keep the old access available while testing. Choose a home screen shortcut or install option if offered. Review individual app and account settings only after recovery checks. System apps and dependencies vary by phone. A full phone migration needs separate plans for contacts, calendar, mail, authentication, maps and backups. Keep recovery credentials accessible during every step.

Export guide: https://support.google.com/photos/answer/3024190
Android settings: https://support.google.com/android/answer/13627571
