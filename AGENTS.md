# Repository Guidelines

## Project Structure

ShopLedger is an Express point-of-sale app with inventory, Khata credit, and GST invoicing. `server.js` serves the static UI and printable invoices and mounts the routers in `routes/` under `/api`. Keep request handling in the routers and business logic in `lib/`. The browser uses `public/index.html`, `public/js/app.js`, and `public/css/style.css`. `config.js` holds shop settings, GST slabs, and coupon rules. `lib/store.js` reads and rewrites `data/db.json`. See `docs/architecture.svg` for the checkout flow.

## Local Development

- `npm install` installs the Express and body-parser dependencies.
- `npm start` runs `server.js`. Open `http://localhost:3000` unless you set a different `PORT`.
- `node --check routes/orders.js` checks JavaScript syntax without starting the server. Substitute the path of each changed JavaScript file.

The app has no build step. Use disposable data in a local copy when exercising write endpoints. Checkout, cancellation, and settlements rewrite the database file.

## Coding Style

Match the surrounding JavaScript. Use two-space indentation, single quotes, statement semicolons, CommonJS imports and exports, and camelCase function and variable names. No formatter or linter is configured. Keep field names consistent with persisted data. Order lines use `id` and `qty`, and products track `stock` and `reserved` separately.

## Testing

There is no test framework, test naming convention, or coverage threshold. `npm test` is a placeholder that exits with an error. For checkout changes, verify order creation, insufficient stock, cancellation, and Khata balances against disposable data. For pricing changes, compare the checkout preview, saved totals, printable invoice, and GST reconciliation.

## Commits and Pull Requests

Follow the history’s short, lowercase commit subjects that name the change, such as `invoice page for accountant`. In pull requests, summarize the behavior change, list verification steps, and call out effects on persisted data. Link the ticket when available and include screenshots for visible changes. Keep local database changes and credentials out of the diff.
