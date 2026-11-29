# Delegate payments: local testing and Google Sheets

The website now has `/payments`, linked from the homepage and navigation. It shows the estimated full fee (LKR 5,000–7,000), first installment (LKR 3,000), the supplied bank details, and the original Entity Refund Policy 26.27 PDF. The form collects registration ID, full name, email, entity, faculty, front office, a receipt, and policy acknowledgment. `KR7 1234` and `KR7-1234` both become `KR7-1234`.

Receipts are JPG, PNG, or PDF, up to 3 MB. They are stored privately, outside the public website. Submission means **Pending verification**, not payment approval. The committee should match the registration ID and email to the registrations sheet and verify the transaction before updating the status. No email is sent by the payment feature.

## 1. Test locally first

From the `Kandy-Roar` project directory:

```sh
npm run dev
```

Open <http://localhost:3000/payments> (use the port printed by Next.js if 3000 is already occupied). Test with synthetic details, such as `KR7-0000`, and a sample JPG, PNG, or PDF. Local development defaults to local storage, even when the registration webhook is already configured.

Successful test submissions appear in `data/payments/` as individual JSON records; the receipts are in `data/payments/receipts/`. The success screen explicitly says the receipt was saved locally. These files are ignored by Git and there is no public endpoint to read them. Avoid submitting the same test in the registration form: this separate payment test does not create a registration.

To run the local upload integration checks against your running dev server:

```sh
npm run test:payments
```

This uses synthetic delegate details and sample files, checks validation and duplicate handling, and removes only the records and receipts created by its own run. It refuses to run if the receiver is not in local mode.

## 2. Prepare a separate Google Apps Script project

Keep your existing registration Apps Script and its webhook unchanged.

1. Open <https://script.google.com/> with the Google account that should own payment responses and receipts. Create a **new project**, such as **Kandy Roar 7.0 — Payments**.
2. Replace its starter code with `payment-collection.gs` from this directory.
3. Open **Project Settings → Script properties** and add `PAYMENT_WEBHOOK_SECRET`, using a random secret of at least 32 characters. Keep it private. You can generate one locally with `openssl rand -hex 32`.
4. Optional: set `PAYMENT_SPREADSHEET_ID` to a spreadsheet you want to reuse and `PAYMENT_RECEIPTS_FOLDER_ID` to an existing private Drive folder. Leave these unset to have setup create a response spreadsheet and receipt folder automatically. Use a folder shared only with the committee; files inherit its access.
5. Run **setupPaymentCollection** from the function dropdown and authorize Sheets/Drive access. The execution log gives you the response spreadsheet and receipt folder URLs. The script creates a **Payment Responses** tab without changing the registration tab. Rerunning setup reuses the resources.
6. Use **Deploy → New deployment → Web app**. Choose **Execute as: Me** and **Who has access: Anyone**. Deploy and copy the `/exec` URL. If your Workspace account does not permit that audience, ask its administrator to allow this web app or use an account that does. The website authenticates requests with the secret; the script does not expose a records listing.

Store the spreadsheet and folder URLs for committee use. Share both privately with the committee members who need to verify receipts. Do not enable public or “anyone with the link” access to the receipts folder or responses.

Google's references: [web app deployment](https://developers.google.com/apps-script/guides/web), [Drive file creation](https://developers.google.com/apps-script/reference/drive/folder#createFile(BlobSource)).

## 3. Test the real Google connection from localhost

Add these entries to your existing `.env.local`, preserving `GOOGLE_SHEETS_WEBHOOK_URL`:

```dotenv
PAYMENT_STORAGE=google
PAYMENT_GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_PAYMENT_DEPLOYMENT_ID/exec
PAYMENT_WEBHOOK_SECRET=THE_SAME_SECRET_AS_THE_PAYMENT_SCRIPT
```

Restart `npm run dev`. Submit one clearly marked test payment from `/payments`. Confirm the row appears in **Payment Responses**, its receipt link opens for an authorized committee account, and its status is **Pending verification**. The website's success message now says the receipt was submitted to the committee. Retry the same registration ID, email, and file; there should still be one row and one receipt. Local-only integration checks are not intended for this mode.

To return to computer-only testing, set `PAYMENT_STORAGE=local` and restart the dev server. Local test submissions are never copied into Google automatically.

## 4. Deploy later, after your review

No deployment is part of this change. When you are ready, set the three payment variables above in Vercel's server environment and deploy the website through your normal workflow. Never prefix the secret or webhook variable with `NEXT_PUBLIC_`. Production requires Google mode and the payment webhook; missing configuration returns an unavailable message and cannot report a local-only save as a successful live submission.

After editing the Apps Script code later, deploy a new version of that Apps Script web app. Git/Vercel deployments do not update it. Preserve its existing `/exec` URL when possible.

The receiving script serializes writes with a script lock. The submission reference is derived from registration ID, email, and receipt checksum so network retries do not add another row. A receipt uploaded before an interrupted sheet write is reused on retry. Committee edits to the status do not affect retry detection. Do not delete submission IDs or reorder the response columns.
