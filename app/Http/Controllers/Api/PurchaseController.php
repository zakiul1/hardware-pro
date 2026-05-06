<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\CashbookEntry;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\SupplierLedger;
use App\Models\SupplierPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $purchases = Purchase::with(['supplier','items.product.unit'])
            ->when($request->supplier_id, fn($q,$id)=>$q->where('supplier_id',$id))
            ->when($request->from, fn($q,$from)=>$q->whereDate('purchase_date','>=',$from))
            ->when($request->to, fn($q,$to)=>$q->whereDate('purchase_date','<=',$to))
            ->latest()->paginate((int) $request->get('per_page', 20));

        return response()->json($purchases);
    }

    public function show(Purchase $purchase): JsonResponse
    {
        return response()->json(['data' => $purchase->load(['supplier','items.product.unit'])]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id' => ['nullable','exists:suppliers,id'],
            'purchase_date' => ['nullable','date'],
            'discount' => ['nullable','numeric','min:0'],
            'transport_cost' => ['nullable','numeric','min:0'],
            'labour_cost' => ['nullable','numeric','min:0'],
            'paid_amount' => ['nullable','numeric','min:0'],
            'payment_method' => ['nullable','string','max:50'],
            'note' => ['nullable','string'],
            'items' => ['required','array','min:1'],
            'items.*.product_id' => ['required','exists:products,id'],
            'items.*.quantity' => ['required','numeric','min:0.001'],
            'items.*.unit_cost' => ['required','numeric','min:0'],
            'items.*.discount' => ['nullable','numeric','min:0'],
        ]);

        $purchase = DB::transaction(function () use ($data, $request) {
            $subtotal = 0;
            $preparedItems = [];

            foreach ($data['items'] as $item) {
                $product = Product::query()->lockForUpdate()->findOrFail($item['product_id']);
                $qty = (float) $item['quantity'];
                $unitCost = (float) $item['unit_cost'];
                $discount = (float) ($item['discount'] ?? 0);
                $lineTotal = max(0, ($qty * $unitCost) - $discount);
                $subtotal += $lineTotal;
                $preparedItems[] = compact('product','qty','unitCost','discount','lineTotal');
            }

            $discount = (float) ($data['discount'] ?? 0);
            $transport = (float) ($data['transport_cost'] ?? 0);
            $labour = (float) ($data['labour_cost'] ?? 0);
            $grandTotal = max(0, $subtotal - $discount + $transport + $labour);
            $paid = (float) ($data['paid_amount'] ?? 0);
            $due = max(0, $grandTotal - $paid);
            $purchaseNo = $this->nextPurchaseNo();

            $purchase = Purchase::create([
                'purchase_no' => $purchaseNo,
                'supplier_id' => $data['supplier_id'] ?? null,
                'purchase_date' => $data['purchase_date'] ?? today(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'transport_cost' => $transport,
                'labour_cost' => $labour,
                'grand_total' => $grandTotal,
                'paid_amount' => $paid,
                'due_amount' => $due,
                'payment_method' => $data['payment_method'] ?? 'cash',
                'payment_status' => $due <= 0 ? 'paid' : ($paid > 0 ? 'partial' : 'due'),
                'note' => $data['note'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            foreach ($preparedItems as $row) {
                $product = $row['product'];
                $before = (float) $product->stock_qty;
                $after = $before + $row['qty'];

                $purchase->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'quantity' => $row['qty'],
                    'unit_cost' => $row['unitCost'],
                    'discount' => $row['discount'],
                    'line_total' => $row['lineTotal'],
                ]);

                $product->update(['stock_qty' => $after, 'purchase_price' => $row['unitCost']]);
                StockMovement::create([
                    'product_id' => $product->id,
                    'user_id' => $request->user()?->id,
                    'type' => 'in',
                    'quantity' => $row['qty'],
                    'before_qty' => $before,
                    'after_qty' => $after,
                    'unit_cost' => $row['unitCost'],
                    'reason' => 'Purchase invoice',
                    'reference_no' => $purchaseNo,
                    'note' => $data['note'] ?? null,
                ]);
            }

            if (!empty($data['supplier_id'])) {
                $supplier = Supplier::findOrFail($data['supplier_id']);
                if ($grandTotal > 0) $this->supplierLedger($supplier->id, $purchase->id, null, 'purchase_total', 0, $grandTotal, 'Purchase '.$purchaseNo, $request->user()?->id);
                if ($paid > 0) {
                    $payment = SupplierPayment::create([
                        'supplier_id' => $supplier->id,
                        'purchase_id' => $purchase->id,
                        'payment_date' => $purchase->purchase_date,
                        'amount' => $paid,
                        'method' => $purchase->payment_method,
                        'note' => 'Paid during purchase '.$purchaseNo,
                        'created_by' => $request->user()?->id,
                    ]);
                    $this->supplierLedger($supplier->id, $purchase->id, $payment->id, 'purchase_payment', $paid, 0, 'Payment for '.$purchaseNo, $request->user()?->id);
                }
            }

            if ($paid > 0) {
                CashbookEntry::create(['entry_date'=>$purchase->purchase_date,'type'=>'out','source'=>'purchase','source_id'=>$purchase->id,'amount'=>$paid,'method'=>$purchase->payment_method,'note'=>'Purchase payment '.$purchaseNo,'created_by'=>$request->user()?->id]);
            }

            return $purchase->load(['supplier','items.product.unit']);
        });

        ActivityLog::create(['user_id'=>$request->user()?->id,'action'=>'create','module'=>'purchases','description'=>'Created purchase '.$purchase->purchase_no,'ip_address'=>$request->ip(),'user_agent'=>substr((string) $request->userAgent(),0,1000)]);
        return response()->json(['message'=>'Purchase created and stock updated successfully.','data'=>$purchase], 201);
    }


    public function destroy(Purchase $purchase): JsonResponse
    {
        DB::transaction(function () use ($purchase) {
            $purchase->load(['items']);
            foreach ($purchase->items as $item) {
                $product = Product::query()->lockForUpdate()->find($item->product_id);
                if ($product) {
                    $newQty = max(0, (float) $product->stock_qty - (float) $item->quantity);
                    $product->update(['stock_qty' => $newQty]);
                }
            }
            SupplierPayment::where('purchase_id', $purchase->id)->delete();
            SupplierLedger::where('purchase_id', $purchase->id)->delete();
            CashbookEntry::where('source','purchase')->where('source_id',$purchase->id)->delete();
            $purchase->delete();
        });
        return response()->json(['message' => 'Purchase deleted and stock/supplier ledger adjusted.']);
    }

    private function nextPurchaseNo(): string
    {
        $prefix = 'PUR-'.date('Y').'-';
        $last = Purchase::where('purchase_no','like',$prefix.'%')->latest('id')->value('purchase_no');
        $next = $last ? ((int) substr($last, -6)) + 1 : 1;
        return $prefix.str_pad((string) $next, 6, '0', STR_PAD_LEFT);
    }

    private function supplierLedger(int $supplierId, ?int $purchaseId, ?int $paymentId, string $type, float $debit, float $credit, string $note, ?int $userId): void
    {
        $lastBalance = (float) SupplierLedger::where('supplier_id',$supplierId)->latest('id')->value('balance');
        SupplierLedger::create([
            'supplier_id'=>$supplierId,
            'purchase_id'=>$purchaseId,
            'supplier_payment_id'=>$paymentId,
            'type'=>$type,
            'debit'=>$debit,
            'credit'=>$credit,
            'balance'=>$lastBalance + $credit - $debit,
            'note'=>$note,
            'created_by'=>$userId,
        ]);
    }
}
