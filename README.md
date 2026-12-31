# Shree Ganesham Billing

Offline billing software for the shop, for Windows and Android. Bills are stored
on the device itself; nothing is uploaded.

**Features:** discounts, modify / delete / reprint bills, WhatsApp sharing, bill
search, udhaar khata, stock, sales report, daily Excel, payment QR and backup.

## Install

| Device | File |
|---|---|
| Computer | `Shree Ganesham Billing Setup.exe` |
| Phone / tablet | `Shree-Ganesham-Billing.apk` (install over the old app; do not uninstall it first) |

Export a backup before updating. The user guide is in `READ ME - Billing.txt`.

## Code

| Path | Purpose |
|---|---|
| `index.html` | Main screen and bill form |
| `database.js` | Local storage, backup and restore |
| `daily-ui.js` | Payment, saving, modify / delete, day finalizing |
| `history.js`, `bill-tools.js` | Recent bills, search, WhatsApp |
| `khata.js`, `reports.js`, `products.js` | Udhaar khata, sales report, products and stock |
| `daily-report.js`, `daily-template.js` | Daily Excel (`tools/build-exact-template.cjs` makes the template) |
| `receipt-image.js`, `payment-qr.js` | Receipt printing and payment QR |
| `BillingLauncher.cs`, `BillingSetup.cs` | Windows launcher and installer |
| `android-app/` | Android app |
| `cloud-sync/` | Unfinished sync prototype, not used by the app |

## Test and build

Run from the repository folder. Tests need Node.js and Microsoft Edge, and
`test-daily.cjs` also needs the original `Billing Format.xlsx` on the Desktop.

```
npm install
npm test
npm run test:mobile
```

To build the APK, set `ANDROID_HOME` to an Android SDK with platform 35 and
build-tools 35.0.0, then run `android-app/build.ps1`.
