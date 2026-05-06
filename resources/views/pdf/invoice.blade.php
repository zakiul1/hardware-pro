<!doctype html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $sale->invoice_no }}</title>
    <style>
        @font-face { font-family: 'NotoSansBengali'; src: url('{{ storage_path("fonts/NotoSansBengali-Regular.ttf") }}') format('truetype'); font-weight: normal; font-style: normal; } @font-face { font-family: 'NotoSansBengali'; src: url('{{ storage_path("fonts/NotoSansBengali-Bold.ttf") }}') format('truetype'); font-weight: bold; font-style: normal; } 
        body { font-family: 'NotoSansBengali', 'DejaVu Sans', sans-serif; color: #1c1917; font-size: 12px; margin: 26px; }
        .header { background: #1c1917; color: white; padding: 22px; border-radius: 14px; border-bottom: 7px solid #f59e0b; }
        .shop { font-size: 28px; font-weight: 900; margin: 0; letter-spacing: .5px; }
        .muted { color: #78716c; }
        .grid { width: 100%; margin-top: 16px; }
        .grid td { vertical-align: top; width: 50%; }
        .box { border: 1px solid #e7e5e4; padding: 13px; border-radius: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th { background: #f5f5f4; text-align: left; color: #44403c; font-size: 11px; text-transform: uppercase; }
        th, td { padding: 10px; border: 1px solid #e7e5e4; }
        .right { text-align: right; }
        .total-table { width: 45%; margin-left: auto; }
        .grand { background: #fffbeb; font-weight: 900; }
        .footer { margin-top: 24px; padding-top: 12px; border-top: 1px dashed #a8a29e; color: #57534e; }
    </style>
</head>
<body>
    <div class="header">
        <h1 class="shop">{{ $settings['shop_name'] ?? 'HardwarePro ERP' }}</h1>
        <div>{{ $settings['shop_address'] ?? '' }}</div>
        <div>{{ $settings['shop_phone'] ?? '' }}</div>
    </div>

    <table class="grid">
        <tr>
            <td>
                <div class="box">
                    <strong>Bill To</strong><br>
                    {{ $sale->customer?->name ?? 'Walk-in Customer' }}<br>
                    Phone: {{ $sale->customer?->phone ?? '-' }}<br>
                    Area: {{ $sale->customer?->area?->name ?? '-' }}<br>
                    Address: {{ $sale->customer?->address ?? '-' }}
                </div>
            </td>
            <td>
                <div class="box">
                    <strong>Invoice</strong><br>
                    Invoice No: {{ $sale->invoice_no }}<br>
                    Date: {{ optional($sale->sale_date)->format('d M Y') }}<br>
                    Payment: {{ ucfirst($sale->payment_method) }}<br>
                    Status: {{ ucfirst($sale->payment_status) }}
                </div>
            </td>
        </tr>
    </table>

    <table>
        <thead>
            <tr>
                <th>Product</th>
                <th>SKU</th>
                <th class="right">Qty</th>
                <th class="right">Rate</th>
                <th class="right">Discount</th>
                <th class="right">Total</th>
            </tr>
        </thead>
        <tbody>
            @foreach($sale->items as $item)
                <tr>
                    <td>{{ $item->product_name }}</td>
                    <td>{{ $item->sku }}</td>
                    <td class="right">{{ $item->quantity }} {{ $item->product?->unit?->short_name }}</td>
                    <td class="right">{{ money($item->unit_price, $settings['currency_symbol'] ?? '৳') }}</td>
                    <td class="right">{{ money($item->discount, $settings['currency_symbol'] ?? '৳') }}</td>
                    <td class="right">{{ money($item->line_total, $settings['currency_symbol'] ?? '৳') }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="total-table">
        <tr><th>Subtotal</th><td class="right">{{ money($sale->subtotal, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><th>Discount</th><td class="right">{{ money($sale->discount, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><th>Transport</th><td class="right">{{ money($sale->transport_cost, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><th>Labour</th><td class="right">{{ money($sale->labour_cost, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr class="grand"><th>Grand Total</th><td class="right">{{ money($sale->grand_total, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><th>Paid</th><td class="right">{{ money($sale->paid_amount, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><th>Due</th><td class="right"><strong>{{ money($sale->due_amount, $settings['currency_symbol'] ?? '৳') }}</strong></td></tr>
    </table>

    <div class="footer">
        <strong>Terms:</strong> {{ $settings['invoice_terms'] ?? '' }}<br>
        {{ $settings['invoice_footer'] ?? 'Thank you for your business.' }}
    </div>
</body>
</html>
