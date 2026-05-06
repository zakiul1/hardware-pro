<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CashbookEntry;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\SupplierLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClosingReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $date = $request->get('date', now()->toDateString());
        $from = $request->get('from', $date);
        $to = $request->get('to', $date);

        $sales = Sale::whereBetween('sale_date', [$from, $to]);
        $purchases = Purchase::whereBetween('purchase_date', [$from, $to]);
        $expenses = Expense::whereBetween('expense_date', [$from, $to]);

        return response()->json(['data' => [
            'from' => $from,
            'to' => $to,
            'sales_count' => (clone $sales)->count(),
            'sales_total' => (float) (clone $sales)->sum('grand_total'),
            'sales_paid' => (float) (clone $sales)->sum('paid_amount'),
            'sales_due' => (float) (clone $sales)->sum('due_amount'),
            'gross_profit' => (float) (clone $sales)->sum('profit_amount'),
            'purchase_total' => (float) (clone $purchases)->sum('grand_total'),
            'purchase_paid' => (float) (clone $purchases)->sum('paid_amount'),
            'expense_total' => (float) (clone $expenses)->sum('amount'),
            'cash_in' => (float) CashbookEntry::where('type', 'in')->whereBetween('entry_date', [$from, $to])->sum('amount'),
            'cash_out' => (float) CashbookEntry::where('type', 'out')->whereBetween('entry_date', [$from, $to])->sum('amount'),
            'customer_due_total' => (float) Customer::sum('total_due'),
            'supplier_due_total' => (float) SupplierLedger::selectRaw('COALESCE(SUM(balance),0) as total')->whereIn('id', function ($q) { $q->selectRaw('MAX(id)')->from('supplier_ledgers')->groupBy('supplier_id'); })->value('total'),
        ]]);
    }
}
