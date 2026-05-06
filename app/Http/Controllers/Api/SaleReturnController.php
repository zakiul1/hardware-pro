<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\CashbookEntry;
use App\Models\CustomerLedger;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SaleReturn;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleReturnController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $returns = SaleReturn::with(['sale:id,invoice_no', 'customer:id,name,phone', 'items'])
            ->when($request->search, fn ($q, $s) => $q->where('return_no', 'like', "%{$s}%")->orWhereHas('sale', fn ($sale) => $sale->where('invoice_no', 'like', "%{$s}%")))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));

        return response()->json($returns);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sale_id' => ['required', 'exists:sales,id'],
            'return_date' => ['nullable', 'date'],
            'method' => ['nullable', 'string', 'max:60'],
            'reason' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.sale_item_id' => ['required', 'exists:sale_items,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
        ]);

        $saleReturn = DB::transaction(function () use ($request, $data) {
            $sale = Sale::with(['customer', 'items'])->lockForUpdate()->findOrFail($data['sale_id']);
            $rows = [];
            $subtotal = 0;

            foreach ($data['items'] as $row) {
                $saleItem = SaleItem::query()->where('sale_id', $sale->id)->lockForUpdate()->findOrFail($row['sale_item_id']);
                $alreadyReturned = DB::table('sale_return_items')->where('sale_item_id', $saleItem->id)->sum('quantity');
                $available = (float) $saleItem->quantity - (float) $alreadyReturned;
                $quantity = (float) $row['quantity'];

                if ($quantity > $available) {
                    throw ValidationException::withMessages(['items' => "Return quantity for {$saleItem->product_name} is greater than sold quantity."]);
                }

                $lineTotal = $quantity * (float) $saleItem->unit_price;
                $subtotal += $lineTotal;
                $rows[] = compact('saleItem', 'quantity', 'lineTotal');
            }

            $customer = $sale->customer;
            $dueAdjusted = 0;
            $cashRefunded = 0;

            if ($customer) {
                $dueAdjusted = min($subtotal, (float) $sale->due_amount, (float) $customer->total_due);
                $cashRefunded = max(0, $subtotal - $dueAdjusted);
                $customer->decrement('total_purchase', $subtotal);
                $customer->decrement('total_due', $dueAdjusted);
                if ($cashRefunded > 0) {
                    $customer->decrement('total_paid', min((float) $customer->total_paid, $cashRefunded));
                }
                $sale->decrement('grand_total', $subtotal);
                $sale->decrement('due_amount', $dueAdjusted);
            } else {
                $cashRefunded = $subtotal;
                $sale->decrement('grand_total', $subtotal);
            }

            $saleReturn = SaleReturn::create([
                'return_no' => $this->nextReturnNo(),
                'sale_id' => $sale->id,
                'customer_id' => $customer?->id,
                'return_date' => $data['return_date'] ?? now()->toDateString(),
                'subtotal' => $subtotal,
                'due_adjusted' => $dueAdjusted,
                'cash_refunded' => $cashRefunded,
                'method' => $data['method'] ?? 'cash',
                'reason' => $data['reason'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            foreach ($rows as $item) {
                $product = Product::query()->lockForUpdate()->findOrFail($item['saleItem']->product_id);
                $before = (float) $product->stock_qty;
                $after = $before + $item['quantity'];
                $product->update(['stock_qty' => $after]);

                $saleReturn->items()->create([
                    'sale_item_id' => $item['saleItem']->id,
                    'product_id' => $product->id,
                    'product_name' => $item['saleItem']->product_name,
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['saleItem']->unit_price,
                    'line_total' => $item['lineTotal'],
                ]);

                StockMovement::create([
                    'product_id' => $product->id,
                    'user_id' => $request->user()?->id,
                    'type' => 'in',
                    'quantity' => $item['quantity'],
                    'before_qty' => $before,
                    'after_qty' => $after,
                    'unit_cost' => $product->purchase_price,
                    'reason' => 'Sale return',
                    'reference_no' => $saleReturn->return_no,
                ]);
            }

            if ($customer) {
                CustomerLedger::create([
                    'customer_id' => $customer->id,
                    'sale_id' => $sale->id,
                    'type' => 'sale_return',
                    'debit' => 0,
                    'credit' => $subtotal,
                    'balance' => (float) $customer->fresh()->total_due,
                    'note' => 'Sale return '.$saleReturn->return_no,
                    'created_by' => $request->user()?->id,
                ]);
            }

            if ($cashRefunded > 0) {
                CashbookEntry::create(['entry_date' => $saleReturn->return_date, 'type' => 'out', 'source' => 'sale_return', 'source_id' => $saleReturn->id, 'amount' => $cashRefunded, 'method' => $saleReturn->method, 'note' => 'Refund '.$saleReturn->return_no, 'created_by' => $request->user()?->id]);
            }

            return $saleReturn->load(['sale', 'customer', 'items.product.unit']);
        });

        ActivityLog::create(['user_id' => $request->user()?->id, 'action' => 'create', 'module' => 'sale_returns', 'description' => 'Created sale return '.$saleReturn->return_no, 'ip_address' => $request->ip(), 'user_agent' => substr((string) $request->userAgent(), 0, 1000)]);
        return response()->json(['message' => 'Sale return completed successfully.', 'data' => $saleReturn], 201);
    }

    private function nextReturnNo(): string
    {
        $prefix = 'SR-'.now()->format('Y').'-';
        $last = SaleReturn::where('return_no', 'like', $prefix.'%')->lockForUpdate()->latest('id')->value('return_no');
        $next = $last ? ((int) substr($last, -6)) + 1 : 1;
        return $prefix.str_pad((string) $next, 6, '0', STR_PAD_LEFT);
    }
}
