<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GlobalSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = trim((string) $request->get('q', ''));
        if (mb_strlen($q) < 2) {
            return response()->json(['data' => []]);
        }

        $products = Product::query()
            ->with(['category:id,name', 'unit:id,short_name'])
            ->where(function ($query) use ($q) {
                $query->where('name', 'like', "%{$q}%")
                    ->orWhere('sku', 'like', "%{$q}%")
                    ->orWhere('barcode', 'like', "%{$q}%");
            })
            ->limit(6)
            ->get()
            ->map(fn ($p) => [
                'type' => 'Product',
                'title' => $p->name,
                'subtitle' => trim(($p->sku ? 'SKU: '.$p->sku.' | ' : '').'Stock: '.$p->stock_qty.' '.($p->unit?->short_name ?? '')),
                'page' => 'products',
            ]);

        $customers = Customer::query()
            ->with('area:id,name')
            ->where(function ($query) use ($q) {
                $query->where('name', 'like', "%{$q}%")
                    ->orWhere('phone', 'like', "%{$q}%")
                    ->orWhere('alternative_phone', 'like', "%{$q}%");
            })
            ->limit(6)
            ->get()
            ->map(fn ($c) => [
                'type' => 'Customer',
                'title' => $c->name,
                'subtitle' => trim(($c->phone ? $c->phone.' | ' : '').($c->area?->name ? $c->area->name.' | ' : '').'Due: '.number_format((float) $c->total_due, 2)),
                'page' => 'customers',
            ]);

        $sales = Sale::query()
            ->with('customer:id,name,phone')
            ->where('invoice_no', 'like', "%{$q}%")
            ->limit(6)
            ->get()
            ->map(fn ($s) => [
                'type' => 'Invoice',
                'title' => $s->invoice_no,
                'subtitle' => ($s->customer?->name ?? 'Walk-in').' | Total: '.number_format((float) $s->grand_total, 2).' | Due: '.number_format((float) $s->due_amount, 2),
                'page' => 'sales',
            ]);

        $suppliers = Supplier::query()
            ->where(function ($query) use ($q) {
                $query->where('name', 'like', "%{$q}%")
                    ->orWhere('phone', 'like', "%{$q}%");
            })
            ->limit(4)
            ->get()
            ->map(fn ($s) => [
                'type' => 'Supplier',
                'title' => $s->name,
                'subtitle' => $s->phone ?: 'Supplier profile',
                'page' => 'purchases',
            ]);

        return response()->json(['data' => $products->concat($customers)->concat($sales)->concat($suppliers)->values()]);
    }
}
