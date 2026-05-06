<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CashbookEntry;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SupplierLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function profitLoss(Request $request): JsonResponse
    {
        $from = $request->get('from', now()->startOfMonth()->toDateString());
        $to = $request->get('to', now()->toDateString());
        $sales = Sale::whereBetween('sale_date', [$from, $to]);
        $purchases = Purchase::whereBetween('purchase_date', [$from, $to]);
        $expenses = Expense::whereBetween('expense_date', [$from, $to]);

        $grossProfit = (float) (clone $sales)->sum('profit_amount');
        $totalExpense = (float) (clone $expenses)->sum('amount');

        return response()->json(['data' => [
            'from'=>$from,
            'to'=>$to,
            'sales_total'=>(float) (clone $sales)->sum('grand_total'),
            'sales_paid'=>(float) (clone $sales)->sum('paid_amount'),
            'customer_due'=> (float) Customer::sum('total_due'),
            'purchase_total'=>(float) (clone $purchases)->sum('grand_total'),
            'purchase_paid'=>(float) (clone $purchases)->sum('paid_amount'),
            'supplier_due'=>(float) SupplierLedger::selectRaw('COALESCE(SUM(balance),0) as total')->whereIn('id', function($q){ $q->selectRaw('MAX(id)')->from('supplier_ledgers')->groupBy('supplier_id'); })->value('total'),
            'expense_total'=>$totalExpense,
            'gross_profit'=>$grossProfit,
            'net_profit'=>$grossProfit - $totalExpense,
            'cash_in'=>(float) CashbookEntry::where('type','in')->whereBetween('entry_date', [$from,$to])->sum('amount'),
            'cash_out'=>(float) CashbookEntry::where('type','out')->whereBetween('entry_date', [$from,$to])->sum('amount'),
        ]]);
    }

    public function sales(Request $request): JsonResponse
    {
        $query = $this->salesQuery($request);
        $summaryQuery = clone $query;
        return response()->json([
            'data' => $query->latest()->paginate((int) $request->get('per_page', 30)),
            'summary' => [
                'total_sales' => (float) $summaryQuery->sum('grand_total'),
                'total_paid' => (float) (clone $summaryQuery)->sum('paid_amount'),
                'total_due' => (float) (clone $summaryQuery)->sum('due_amount'),
                'total_profit' => (float) (clone $summaryQuery)->sum('profit_amount'),
            ],
        ]);
    }

    public function purchases(Request $request): JsonResponse
    {
        $query = $this->purchaseQuery($request);
        $summaryQuery = clone $query;
        return response()->json([
            'data' => $query->latest()->paginate((int) $request->get('per_page', 30)),
            'summary' => [
                'total_purchase' => (float) $summaryQuery->sum('grand_total'),
                'total_paid' => (float) (clone $summaryQuery)->sum('paid_amount'),
                'total_due' => (float) (clone $summaryQuery)->sum('due_amount'),
            ],
        ]);
    }

    public function stock(Request $request): JsonResponse
    {
        $products = Product::with(['category:id,name', 'brand:id,name', 'unit:id,name,short_name'])
            ->when($request->search, fn ($q, $s) => $q->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")->orWhere('sku', 'like', "%{$s}%");
            }))
            ->when($request->category_id, fn ($q, $id) => $q->where('category_id', $id))
            ->when($request->stock_status === 'low', fn ($q) => $q->whereColumn('stock_qty', '<=', 'min_stock_qty'))
            ->orderBy('name')
            ->paginate((int) $request->get('per_page', 50));

        return response()->json($products);
    }

    public function export(Request $request, string $type): StreamedResponse
    {
        $filename = $type.'-report-'.now()->format('Ymd-His').'.csv';
        return response()->streamDownload(function () use ($request, $type) {
            $out = fopen('php://output', 'w');
            if ($type === 'sales') {
                fputcsv($out, ['Invoice', 'Date', 'Customer', 'Area', 'Total', 'Paid', 'Due', 'Profit', 'Status']);
                $this->salesQuery($request)->chunk(200, function ($rows) use ($out) {
                    foreach ($rows as $row) {
                        fputcsv($out, [$row->invoice_no, optional($row->sale_date)->format('Y-m-d'), $row->customer?->name, $row->area?->name, $row->grand_total, $row->paid_amount, $row->due_amount, $row->profit_amount, $row->payment_status]);
                    }
                });
            } elseif ($type === 'purchases') {
                fputcsv($out, ['Purchase No', 'Date', 'Supplier', 'Total', 'Paid', 'Due', 'Status']);
                $this->purchaseQuery($request)->chunk(200, function ($rows) use ($out) {
                    foreach ($rows as $row) {
                        fputcsv($out, [$row->purchase_no, optional($row->purchase_date)->format('Y-m-d'), $row->supplier?->name, $row->grand_total, $row->paid_amount, $row->due_amount, $row->payment_status]);
                    }
                });
            } else {
                fputcsv($out, ['SKU', 'Product', 'Category', 'Brand', 'Stock', 'Unit', 'Buy Price', 'Sell Price', 'Low Stock']);
                Product::with(['category', 'brand', 'unit'])->orderBy('name')->chunk(200, function ($rows) use ($out) {
                    foreach ($rows as $row) {
                        fputcsv($out, [$row->sku, $row->name, $row->category?->name, $row->brand?->name, $row->stock_qty, $row->unit?->short_name, $row->purchase_price, $row->selling_price, $row->is_low_stock ? 'YES' : 'NO']);
                    }
                });
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv']);
    }

    private function salesQuery(Request $request)
    {
        return Sale::query()->with(['customer:id,name,phone', 'area:id,name'])
            ->when($request->from, fn ($q, $from) => $q->whereDate('sale_date', '>=', $from))
            ->when($request->to, fn ($q, $to) => $q->whereDate('sale_date', '<=', $to))
            ->when($request->customer_id, fn ($q, $id) => $q->where('customer_id', $id))
            ->when($request->area_id, fn ($q, $id) => $q->where('area_id', $id))
            ->when($request->payment_status, fn ($q, $status) => $q->where('payment_status', $status));
    }

    private function purchaseQuery(Request $request)
    {
        return Purchase::query()->with('supplier:id,name,phone')
            ->when($request->from, fn ($q, $from) => $q->whereDate('purchase_date', '>=', $from))
            ->when($request->to, fn ($q, $to) => $q->whereDate('purchase_date', '<=', $to))
            ->when($request->supplier_id, fn ($q, $id) => $q->where('supplier_id', $id))
            ->when($request->payment_status, fn ($q, $status) => $q->where('payment_status', $status));
    }
}
