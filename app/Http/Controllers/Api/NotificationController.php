<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Supplier;
use App\Models\SupplierLedger;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    public function index(): JsonResponse
    {
        $lowStock = Product::with(['unit:id,name,short_name', 'category:id,name'])
            ->where('status', 'active')
            ->whereColumn('stock_qty', '<=', 'min_stock_qty')
            ->orderBy('stock_qty')
            ->limit(25)
            ->get();

        $highDueCustomers = Customer::with('area:id,name')
            ->where('total_due', '>', 0)
            ->where(function ($q) {
                $q->whereColumn('total_due', '>=', 'credit_limit')
                    ->orWhere('risk_level', 'high');
            })
            ->orderByDesc('total_due')
            ->limit(25)
            ->get();

        $supplierFinancials = Supplier::query()
            ->where('is_active', true)
            ->latest()
            ->get(['id', 'name', 'phone', 'opening_due'])
            ->map(function (Supplier $supplier) {
                $balance = (float) (SupplierLedger::where('supplier_id', $supplier->id)->latest('id')->value('balance') ?? $supplier->opening_due ?? 0);
                $supplier->current_due = max(0, $balance);
                $supplier->credit_balance = max(0, -$balance);
                $supplier->last_purchase_at = $supplier->purchases()->latest('purchase_date')->value('purchase_date');
                $supplier->last_payment_at = $supplier->payments()->latest('payment_date')->value('payment_date');
                return $supplier;
            });

        $supplierDues = $supplierFinancials->filter(fn (Supplier $supplier) => (float) $supplier->current_due > 0)->sortByDesc('current_due')->take(15)->values();
        $supplierCredits = $supplierFinancials->filter(fn (Supplier $supplier) => (float) $supplier->credit_balance > 0)->sortByDesc('credit_balance')->take(15)->values();

        return response()->json([
            'data' => [
                'low_stock' => $lowStock,
                'high_due_customers' => $highDueCustomers,
                'supplier_dues' => $supplierDues,
                'supplier_credits' => $supplierCredits,
                'total_alerts' => $lowStock->count() + $highDueCustomers->count() + $supplierDues->count() + $supplierCredits->count(),
            ],
        ]);
    }
}
