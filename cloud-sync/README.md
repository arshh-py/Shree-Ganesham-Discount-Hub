# Cloud sync development

These files are a preliminary, isolated implementation. They are not wired to
the live billing application and do not configure or deploy Firebase.

The coordinator validates bills in integer paise and combines each new sale
and day status in a single transaction. The next implementation steps are:
authenticated access and security rules, migration of existing local bills and
products, payment QR and backup sync, finalized report snapshots, safe reopen,
Android packaging and Bluetooth printer support, and integration with the PC.
Do not use this prototype for real sales until those pieces are implemented and
tested against the actual Firebase project and both devices.
