# HardwarePro Phase 7.7.6 Big Data Search Select Patch

## Goal
Make every future big-data dropdown behave like the product selector: searchable, mobile friendly, and able to fetch records from the server instead of loading/scrolling a long native select.

## Updated reusable component
`resources/js/components/SearchableSelect.jsx`

New capability:
- Supports optional `endpoint` prop.
- When opened, it fetches paginated records from the API.
- While typing, it debounces server-side search with `search` query parameter.
- Keeps selected/local options merged so old forms still show selected labels.
- Returns `(id, selectedItem)` to `onChange`, so product selectors can immediately use price/stock without needing the record preloaded.
- Mobile dropdown stays fixed and centered within viewport.

## Converted big-data selectors
- Sales invoice customer selector: `/api/customers`
- Sales invoice product selector: `/api/products`
- Purchase supplier selector: `/api/suppliers`
- Purchase product selector: `/api/products`
- Supplier payment supplier selector: `/api/suppliers`
- Customer reference selector: `/api/customers`
- Customer due collection selector: `/api/customers`
- Customer document upload selector: `/api/customers`
- Customer edit reference selector: `/api/customers`
- Sale return invoice selector: `/api/sales`
- Product form supplier selector: `/api/suppliers`
- Stock movement product selector: `/api/products`

## Kept as native select intentionally
Small fixed lists remain native select because they will not become big data:
- Payment method
- Risk level
- Customer type
- Document type
- PDF template
- Payment status filter
- Stock status filter
- Staff active/inactive status

## Verification
- `npm install --ignore-scripts` completed successfully.
- `npm run build` completed successfully.

## Install commands
```bash
npm install
npm run build
php artisan optimize:clear
```
