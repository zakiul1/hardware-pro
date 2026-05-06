<!doctype html>
<html>
<head>
    <meta charset="utf-8">
    <title>{{ $sale->invoice_no }}</title>
    <style>
        @font-face { font-family: 'NotoSansBengali'; src: url('{{ storage_path("fonts/NotoSansBengali-Regular.ttf") }}') format('truetype'); font-weight: normal; font-style: normal; } @font-face { font-family: 'NotoSansBengali'; src: url('{{ storage_path("fonts/NotoSansBengali-Bold.ttf") }}') format('truetype'); font-weight: bold; font-style: normal; } 
        body { font-family: 'NotoSansBengali', 'DejaVu Sans', sans-serif; color: #111; font-size: 10px; margin: 8px; }
        .center { text-align: center; }
        .shop { font-size: 15px; font-weight: 900; }
        .line { border-top: 1px dashed #444; margin: 7px 0; }
        table { width: 100%; border-collapse: collapse; }
        td, th { padding: 3px 0; vertical-align: top; }
        .right { text-align: right; }
        .bold { font-weight: 900; }
    </style>
</head>
<body>
    <div class="center">
        <div class="shop">{{ $settings['shop_name'] ?? 'HardwarePro ERP' }}</div>
        <div>{{ $settings['shop_phone'] ?? '' }}</div>
        <div>{{ $settings['shop_address'] ?? '' }}</div>
    </div>
    <div class="line"></div>
    <div>Invoice: <strong>{{ $sale->invoice_no }}</strong></div>
    <div>Date: {{ optional($sale->sale_date)->format('d M Y') }}</div>
    <div>Customer: {{ $sale->customer?->name ?? 'Walk-in' }}</div>
    <div>Phone: {{ $sale->customer?->phone ?? '-' }}</div>
    <div class="line"></div>
    <table>
        <thead><tr><th align="left">Item</th><th class="right">Total</th></tr></thead>
        <tbody>
        @foreach($sale->items as $item)
            <tr>
                <td>{{ $item->product_name }}<br>{{ $item->quantity }} x {{ number_format($item->unit_price, 2) }}</td>
                <td class="right">{{ number_format($item->line_total, 2) }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
    <div class="line"></div>
    <table>
        <tr><td>Subtotal</td><td class="right">{{ number_format($sale->subtotal, 2) }}</td></tr>
        <tr><td>Discount</td><td class="right">{{ number_format($sale->discount, 2) }}</td></tr>
        <tr><td>Transport/Labour</td><td class="right">{{ number_format($sale->transport_cost + $sale->labour_cost, 2) }}</td></tr>
        <tr class="bold"><td>Grand Total</td><td class="right">{{ money($sale->grand_total, $settings['currency_symbol'] ?? '৳') }}</td></tr>
        <tr><td>Paid</td><td class="right">{{ number_format($sale->paid_amount, 2) }}</td></tr>
        <tr class="bold"><td>Due</td><td class="right">{{ number_format($sale->due_amount, 2) }}</td></tr>
    </table>
    <div class="line"></div>
    <div class="center">{{ $settings['invoice_footer'] ?? 'Thank you.' }}</div>
</body>
</html>
