<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Area;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\Expense;
use App\Models\SupplierLedger;
use App\Models\Sale;
use App\Models\StockMovement;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $supplierBalances = SupplierLedger::selectRaw('supplier_id, MAX(id) as ledger_id')->groupBy('supplier_id')->pluck('ledger_id');
        $supplierDue = SupplierLedger::whereIn('id', $supplierBalances)->where('balance', '>', 0)->sum('balance');
        $supplierCredit = abs(SupplierLedger::whereIn('id', $supplierBalances)->where('balance', '<', 0)->sum('balance'));
        $topSupplierDue = Supplier::query()->get(['id','name','phone'])->map(function ($supplier) {
            $balance = (float) (SupplierLedger::where('supplier_id', $supplier->id)->latest('id')->value('balance') ?? $supplier->opening_due ?? 0);
            $supplier->current_due = max(0, $balance);
            $supplier->credit_balance = max(0, -$balance);
            return $supplier;
        })->filter(fn ($supplier) => $supplier->current_due > 0)->sortByDesc('current_due')->take(5)->values();
        $topSupplierCredit = Supplier::query()->get(['id','name','phone'])->map(function ($supplier) {
            $balance = (float) (SupplierLedger::where('supplier_id', $supplier->id)->latest('id')->value('balance') ?? $supplier->opening_due ?? 0);
            $supplier->current_due = max(0, $balance);
            $supplier->credit_balance = max(0, -$balance);
            return $supplier;
        })->filter(fn ($supplier) => $supplier->credit_balance > 0)->sortByDesc('credit_balance')->take(5)->values();

        return response()->json(['data' => [
            'products' => Product::count(),
            'categories' => Category::count(),
            'suppliers' => Supplier::count(),
            'areas' => Area::count(),
            'customers' => Customer::count(),
            'total_due' => Customer::sum('total_due'),
            'today_sales' => Sale::whereDate('sale_date', today())->sum('grand_total'),
            'today_profit' => Sale::whereDate('sale_date', today())->sum('profit_amount'),
            'today_purchases' => Purchase::whereDate('purchase_date', today())->sum('grand_total'),
            'today_expenses' => Expense::whereDate('expense_date', today())->sum('amount'),
            'monthly_purchase' => Purchase::whereMonth('purchase_date', now()->month)->whereYear('purchase_date', now()->year)->sum('grand_total'),
            'monthly_expense' => Expense::whereMonth('expense_date', now()->month)->whereYear('expense_date', now()->year)->sum('amount'),
            'supplier_due' => $supplierDue,
            'supplier_credit' => $supplierCredit,
            'top_supplier_due' => $topSupplierDue,
            'top_supplier_credit' => $topSupplierCredit,
            'recent_supplier_payments' => \App\Models\SupplierPayment::with('supplier:id,name,phone')->latest()->limit(5)->get(),
            'recent_supplier_purchases' => Purchase::with('supplier:id,name,phone')->latest()->limit(5)->get(),
            'low_stock' => Product::whereColumn('stock_qty', '<=', 'min_stock_qty')->count(),
            'stock_in_today' => StockMovement::where('type', 'in')->whereDate('created_at', today())->sum('quantity'),
            'stock_out_today' => StockMovement::where('type', 'out')->whereDate('created_at', today())->sum('quantity'),
        ]]);
    }
}
