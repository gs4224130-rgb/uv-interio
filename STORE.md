# UV Interio storefront

The existing domain and GitHub Pages workflow remain in place. This branch contains a static catalogue and a separate, optional Node service. The source of truth for the collection is range.js. The previous catalogue scripts remain in history and in the repository for reference. Current pages do not load them.

## What can run on GitHub Pages

Serve index.html and its companion files. Visitors can browse, plan, save designs in their browser, print lists and prepare a message to the provided +91 98732 70573. Sending requires a tap in WhatsApp. There is no server receipt for WhatsApp messages. Confirm phone ownership, opening days, landmark and product information before public release. The given hours are interpreted as 9 AM to 9 PM IST.

The 62 entries include 26 fluted finishes, seven showroom chandeliers, six other lighting references, seven room inspirations and 16 AI concept images. The hero image is also a concept. The 4,368 combinations in Room Studio are moodboards. No stock or offer has been activated. The budget estimates are a small retail sample or a range midpoint. See guides.js for sources and calculations. Confirm current terms before publishing. The orderable collection must use the store's own verified prices.

When publishing the static version use a clean public build. The original repository's workflow uploads the whole checkout, including old archives and internal files. Review that workflow and remove unpublished material from the Pages artifact before merging. Never put credentials, private databases or customer records in a public folder or repository.

## Living room gallery

Open #designs for the 10,000 living room concepts. The gallery combines ten AI room settings, ten ceiling lights, ten tables and ten floor accents in the browser. The editor uses the same four choices and a reversible code mapping. Keep the order of the choices and the multiplier in gallery.js stable. The separate 62 collection entries still use range.js. The 16 ST concept images now have individual files.

Customers can save rooms locally, download a JPEG, or prepare a WhatsApp enquiry about the room or one detail. For a forwarded enquiry, search the code, such as UV-10000. Confirm supplier options, actual photographs, price and timing with the customer before accepting a purchase. No room code creates an order or adjusts inventory.

## Local preview and tests

Use Node.js 24 with the built-in SQLite module. No package installation is required.

    node test-store.mjs
    node test-payment.mjs
    node server.mjs

Visit http://127.0.0.1:8787/ on the same computer. Stock and digital enquiries require a randomly generated staff key of at least 32 characters in the UV_ADMIN environment variable. Without it, the site stays in WhatsApp mode. The staff interface is at /desk.html. Store the key only in the server's secret settings. Use a new key per environment. Set UV_DATA to a private writable SQLite path on persistent storage. The default file lives in the service user's home directory. For a disposable rehearsal use the SQLite in-memory setting. Test cases use isolated in-memory databases and a mocked payment provider.

The optional desk is for a supervised pilot. It supports staff-managed offers, stock reservations, enquiry assignment, quote revisions, private tracking, support requests and actions. Only verified physical listings should receive prices. Review each supplied model, pack quantity, tax-inclusive rupee price and inventory. A quote can include separate lines for tax, freight and labour and records a dated customer acceptance. Quote approval alone does not take a payment. A buyer needs their reference and private code to check an enquiry. The private code should never be forwarded to another party.

## Expanding the range

Create a private JSON array of supplier rows and a folder of matching WebP images, then run the dry run. The sample below describes the format only. Replace every placeholder with authorised catalogue data. Set both approval flags only after verification.

    [
      {
        "id": "EXAMPLE-01",
        "name": "Supplier model name",
        "category": "Panels",
        "details": "Actual verified finish description",
        "group": "panel",
        "image": "EXAMPLE-01.webp",
        "tone": "wood",
        "origin": "Verified country",
        "specs": {"Material": "Verified base", "Dimensions": "Actual size with unit"},
        "approved": false,
        "imageRights": false
      }
    ]

    node catalogue.mjs incoming.json photos
    node catalogue.mjs incoming.json photos --apply
    node catalogue.mjs

The second command writes new reference rows and files. The last command rebuilds direct design pages and the sitemap from the current collection. Run on a review branch. The filename must match the code. The importer rejects duplicate IDs and names. Use a distinct name for each variant. Test the resulting pages before release. Product photographs must be licensed and smaller than 1.2 MB each. Supported categories and pricing groups are Panels (panel), Jhoomars (chandelier), Pendants (pendant), Lamps (lamp or wall), and Tables (coffee or side). Import does not grant permission to collect payments. Only approved staff offers enable pickup.

## Production checks still required

- Use a server host with persistent storage for the optional service. GitHub Pages cannot run Node. Keep the service on a private interface behind an HTTPS reverse proxy. Require named staff authentication with MFA on the desk and staff API. Add edge rate limits, proxy-aware client handling, monitoring, encrypted backup and restore procedures, staff permissions, retention rules and incident response. The shared pilot key alone is insufficient for production.
- Verify the legal seller, package declarations, support and grievance contacts, invoices, warranty and cancellation and refund terms. Confirm stock and delivery routes. Shipping and installation require manual quotes. Set up a staff procedure to reconcile uncollected or cancelled reservations, pending payments, damaged items and refunds. This version does not automatically refund, release timed-out stock, schedule delivery, notify staff or sync a physical till.
- For a test checkout use merchant test keys from that seller's account. Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET on the server only. Configure the payment.captured webhook to the HTTPS /api/webhook route and set UV_PAYMENTS to enabled in a test environment. Verify capture, duplicate messages, interrupted checkout and reconciliation with the provider before considering any live key. Treat an abandoned online checkout as pending until reconciled. Never request a second payment solely because a browser callback failed. The gateway was simulated locally. No seller account has been connected.
- Review the current provider documentation at https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/ and https://razorpay.com/docs/webhooks/validate-test/ .
- For rollback, disable new reservations and payments, reconcile pending orders and preserve the private database. Restore the last known good build from version control. Recheck direct links, calls, WhatsApp, stock and receipts before reopening checkout.

