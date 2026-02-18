# ER model migration (safe steps)

After schema changes for the ER model (Review.bookingId, ConsultancyBooking, indexes, cascades):

1. **Backup** (if production): Export MongoDB collections or take a snapshot.

2. **Validate schema**
   ```bash
   npx prisma validate
   ```

3. **Generate client**
   ```bash
   npx prisma generate
   ```

4. **Apply to database** (MongoDB uses `db push`; no SQL migrations)
   ```bash
   npx prisma db push
   ```
   This adds new fields (e.g. `Review.bookingId`) and the `ConsultancyBooking` collection. Existing documents are unchanged; new fields are optional until you backfill.

5. **Optional backfill**  
   - `Review.bookingId`: Leave null for old reviews, or set from booking when user had one booking per service.  
   - `ConsultancyBooking`: Only new CONSULTATION bookings get a row automatically; for old ones you can run a one-off script that inserts `ConsultancyBooking` for each `Booking` where `bookingType = 'CONSULTATION'`.

6. **Run CRUD test**
   ```bash
   npx tsx scripts/crud-test.ts
   ```

7. **Run E2E flow** (backend must be running)
   ```bash
   npm run e2e:flow
   ```
