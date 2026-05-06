<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Customer;
use App\Models\CustomerLedger;
use App\Models\CashbookEntry;
use App\Models\BusinessSetting;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StockMovement;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $sales = Sale::query()
            ->with(['customer:id,name,phone,area_id', 'customer.area:id,name', 'area:id,name'])
            ->when($request->search, fn ($q, $s) => $q->where('invoice_no', 'like', "%{$s}%")->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")))
            ->when($request->area_id, fn ($q, $area) => $q->where('area_id', $area))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));

        return response()->json($sales);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['nullable', 'exists:customers,id'],
            'sale_date' => ['nullable', 'date'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'transport_cost' => ['nullable', 'numeric', 'min:0'],
            'labour_cost' => ['nullable', 'numeric', 'min:0'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'string', 'max:60'],
            'note' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $sale = DB::transaction(function () use ($request, $data) {
            $customer = !empty($data['customer_id']) ? Customer::query()->lockForUpdate()->find($data['customer_id']) : null;
            $subtotal = 0; $profit = 0; $items = [];

            foreach ($data['items'] as $row) {
                $product = Product::query()->lockForUpdate()->findOrFail($row['product_id']);
                $qty = (float) $row['quantity'];
                if ((float) $product->stock_qty < $qty) {
                    throw ValidationException::withMessages(['items' => "{$product->name} stock is not enough."]);
                }
                $unitPrice = (float) $row['unit_price'];
                $lineDiscount = (float) ($row['discount'] ?? 0);
                $lineTotal = max(0, ($qty * $unitPrice) - $lineDiscount);
                $lineProfit = (($unitPrice - (float) $product->purchase_price) * $qty) - $lineDiscount;
                $subtotal += $lineTotal;
                $profit += $lineProfit;
                $items[] = compact('product', 'qty', 'unitPrice', 'lineDiscount', 'lineTotal', 'lineProfit');
            }

            $discount = (float) ($data['discount'] ?? 0);
            $transport = (float) ($data['transport_cost'] ?? 0);
            $labour = (float) ($data['labour_cost'] ?? 0);
            $grandTotal = max(0, $subtotal - $discount + $transport + $labour);
            $paid = min((float) ($data['paid_amount'] ?? 0), $grandTotal);
            $due = $grandTotal - $paid;

            $sale = Sale::create([
                'invoice_no' => $this->nextInvoiceNo(),
                'customer_id' => $customer?->id,
                'area_id' => $customer?->area_id,
                'sale_date' => $data['sale_date'] ?? now()->toDateString(),
                'subtotal' => $subtotal,
                'discount' => $discount,
                'transport_cost' => $transport,
                'labour_cost' => $labour,
                'grand_total' => $grandTotal,
                'paid_amount' => $paid,
                'due_amount' => $due,
                'profit_amount' => $profit - $discount + $transport + $labour,
                'payment_method' => $data['payment_method'] ?? 'cash',
                'payment_status' => $due <= 0 ? 'paid' : ($paid > 0 ? 'partial' : 'due'),
                'note' => $data['note'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            foreach ($items as $item) {
                $product = $item['product'];
                $before = (float) $product->stock_qty;
                $after = $before - $item['qty'];
                $product->update(['stock_qty' => $after]);
                $sale->items()->create([
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'sku' => $product->sku,
                    'quantity' => $item['qty'],
                    'purchase_price' => $product->purchase_price,
                    'unit_price' => $item['unitPrice'],
                    'discount' => $item['lineDiscount'],
                    'line_total' => $item['lineTotal'],
                    'profit_amount' => $item['lineProfit'],
                ]);
                StockMovement::create([
                    'product_id' => $product->id,
                    'user_id' => $request->user()?->id,
                    'type' => 'out',
                    'quantity' => $item['qty'],
                    'before_qty' => $before,
                    'after_qty' => $after,
                    'unit_cost' => $product->purchase_price,
                    'reason' => 'Sale invoice',
                    'reference_no' => $sale->invoice_no,
                ]);
            }

            if (!$customer && $paid > 0) {
                CashbookEntry::create(['entry_date' => $sale->sale_date, 'type' => 'in', 'source' => 'walkin_sale', 'source_id' => $sale->id, 'amount' => $paid, 'method' => $sale->payment_method, 'note' => 'Walk-in sale '.$sale->invoice_no, 'created_by' => $request->user()?->id]);
            }

            if ($customer) {
                $customer->increment('total_purchase', $grandTotal);
                $customer->increment('total_paid', $paid);
                $customer->increment('total_due', $due);
                $customer->update(['last_purchase_at' => now(), 'last_payment_at' => $paid > 0 ? now() : $customer->last_payment_at]);
                $balance = (float) $customer->fresh()->total_due;
                CustomerLedger::create([
                    'customer_id' => $customer->id,
                    'sale_id' => $sale->id,
                    'type' => 'sale',
                    'debit' => $grandTotal,
                    'credit' => $paid,
                    'balance' => $balance,
                    'note' => 'Sale invoice '.$sale->invoice_no,
                    'created_by' => $request->user()?->id,
                ]);
                if ($paid > 0) {
                    $payment = Payment::create(['customer_id' => $customer->id, 'sale_id' => $sale->id, 'payment_date' => $sale->sale_date, 'amount' => $paid, 'method' => $sale->payment_method, 'note' => 'Invoice payment', 'created_by' => $request->user()?->id]);
                    CashbookEntry::create(['entry_date' => $sale->sale_date, 'type' => 'in', 'source' => 'sale_payment', 'source_id' => $payment->id, 'amount' => $paid, 'method' => $sale->payment_method, 'note' => 'Invoice payment '.$sale->invoice_no, 'created_by' => $request->user()?->id]);
                }
            }

            return $sale->load(['customer.area', 'items.product.unit']);
        });

        ActivityLog::create(['user_id' => $request->user()?->id, 'action' => 'create', 'module' => 'sales', 'description' => 'Created invoice '.$sale->invoice_no, 'ip_address' => $request->ip(), 'user_agent' => substr((string) $request->userAgent(), 0, 1000)]);
        return response()->json(['message' => 'Invoice created successfully.', 'data' => $sale], 201);
    }

    public function show(Sale $sale): JsonResponse
    {
        return response()->json(['data' => $sale->load(['customer.area', 'area', 'items.product.unit', 'payments'])]);
    }


    public function update(Request $request, Sale $sale): JsonResponse
    {
        if ($sale->returns()->exists()) {
            return response()->json(['message' => 'This invoice has sale return records. Edit is blocked to keep ledger safe.'], 422);
        }
        $data = $request->validate([
            'customer_id' => ['nullable', 'exists:customers,id'],
            'sale_date' => ['nullable', 'date'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'transport_cost' => ['nullable', 'numeric', 'min:0'],
            'labour_cost' => ['nullable', 'numeric', 'min:0'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['nullable', 'string', 'max:60'],
            'note' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.quantity' => ['required', 'numeric', 'min:0.001'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'items.*.discount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $sale = DB::transaction(function () use ($request, $data, $sale) {
            $sale->load(['items', 'customer']);
            foreach ($sale->items as $oldItem) {
                $product = Product::query()->lockForUpdate()->find($oldItem->product_id);
                if ($product) $product->increment('stock_qty', (float) $oldItem->quantity);
            }
            if ($sale->customer) {
                $sale->customer->decrement('total_purchase', (float) $sale->grand_total);
                $sale->customer->decrement('total_paid', min((float) $sale->customer->total_paid, (float) $sale->paid_amount));
                $sale->customer->decrement('total_due', min((float) $sale->customer->total_due, (float) $sale->due_amount));
            }
            $oldPaymentIds = Payment::where('sale_id', $sale->id)->pluck('id');
            CashbookEntry::where('source','sale_payment')->whereIn('source_id', $oldPaymentIds)->delete();
            CashbookEntry::where('source','walkin_sale')->where('source_id', $sale->id)->delete();
            Payment::where('sale_id', $sale->id)->delete();
            CustomerLedger::where('sale_id', $sale->id)->delete();
            $sale->items()->delete();

            $customer = !empty($data['customer_id']) ? Customer::query()->lockForUpdate()->find($data['customer_id']) : null;
            $subtotal = 0; $profit = 0; $items = [];
            foreach ($data['items'] as $row) {
                $product = Product::query()->lockForUpdate()->findOrFail($row['product_id']);
                $qty = (float) $row['quantity'];
                if ((float) $product->stock_qty < $qty) throw ValidationException::withMessages(['items' => "{$product->name} stock is not enough."]);
                $unitPrice = (float) $row['unit_price'];
                $lineDiscount = (float) ($row['discount'] ?? 0);
                $lineTotal = max(0, ($qty * $unitPrice) - $lineDiscount);
                $lineProfit = (($unitPrice - (float) $product->purchase_price) * $qty) - $lineDiscount;
                $subtotal += $lineTotal; $profit += $lineProfit;
                $items[] = compact('product','qty','unitPrice','lineDiscount','lineTotal','lineProfit');
            }
            $discount = (float) ($data['discount'] ?? 0);
            $transport = (float) ($data['transport_cost'] ?? 0);
            $labour = (float) ($data['labour_cost'] ?? 0);
            $grandTotal = max(0, $subtotal - $discount + $transport + $labour);
            $paid = min((float) ($data['paid_amount'] ?? 0), $grandTotal);
            $due = $grandTotal - $paid;
            $sale->update([
                'customer_id'=>$customer?->id, 'area_id'=>$customer?->area_id, 'sale_date'=>$data['sale_date'] ?? $sale->sale_date,
                'subtotal'=>$subtotal, 'discount'=>$discount, 'transport_cost'=>$transport, 'labour_cost'=>$labour,
                'grand_total'=>$grandTotal, 'paid_amount'=>$paid, 'due_amount'=>$due, 'profit_amount'=>$profit - $discount + $transport + $labour,
                'payment_method'=>$data['payment_method'] ?? 'cash', 'payment_status'=>$due <= 0 ? 'paid' : ($paid > 0 ? 'partial' : 'due'),
                'note'=>$data['note'] ?? null,
            ]);
            foreach ($items as $item) {
                $product = $item['product']; $before = (float) $product->stock_qty; $after = $before - $item['qty'];
                $product->update(['stock_qty' => $after]);
                $sale->items()->create(['product_id'=>$product->id,'product_name'=>$product->name,'sku'=>$product->sku,'quantity'=>$item['qty'],'purchase_price'=>$product->purchase_price,'unit_price'=>$item['unitPrice'],'discount'=>$item['lineDiscount'],'line_total'=>$item['lineTotal'],'profit_amount'=>$item['lineProfit']]);
                StockMovement::create(['product_id'=>$product->id,'user_id'=>$request->user()?->id,'type'=>'out','quantity'=>$item['qty'],'before_qty'=>$before,'after_qty'=>$after,'unit_cost'=>$product->purchase_price,'reason'=>'Sale invoice update','reference_no'=>$sale->invoice_no]);
            }
            if ($customer) {
                $customer->increment('total_purchase', $grandTotal); $customer->increment('total_paid', $paid); $customer->increment('total_due', $due);
                $customer->update(['last_purchase_at'=>now(), 'last_payment_at'=>$paid > 0 ? now() : $customer->last_payment_at]);
                CustomerLedger::create(['customer_id'=>$customer->id,'sale_id'=>$sale->id,'type'=>'sale_update','debit'=>$grandTotal,'credit'=>$paid,'balance'=>(float) $customer->fresh()->total_due,'note'=>'Updated sale invoice '.$sale->invoice_no,'created_by'=>$request->user()?->id]);
                if ($paid > 0) {
                    $payment = Payment::create(['customer_id'=>$customer->id,'sale_id'=>$sale->id,'payment_date'=>$sale->sale_date,'amount'=>$paid,'method'=>$sale->payment_method,'note'=>'Updated invoice payment','created_by'=>$request->user()?->id]);
                    CashbookEntry::create(['entry_date'=>$sale->sale_date,'type'=>'in','source'=>'sale_payment','source_id'=>$payment->id,'amount'=>$paid,'method'=>$sale->payment_method,'note'=>'Updated invoice payment '.$sale->invoice_no,'created_by'=>$request->user()?->id]);
                }
            } elseif ($paid > 0) {
                CashbookEntry::create(['entry_date'=>$sale->sale_date,'type'=>'in','source'=>'walkin_sale','source_id'=>$sale->id,'amount'=>$paid,'method'=>$sale->payment_method,'note'=>'Walk-in sale '.$sale->invoice_no,'created_by'=>$request->user()?->id]);
            }
            return $sale->load(['customer.area','items.product.unit']);
        });
        return response()->json(['message'=>'Invoice updated successfully.','data'=>$sale]);
    }

    public function destroy(Sale $sale): JsonResponse
    {
        if ($sale->returns()->exists()) return response()->json(['message'=>'This invoice has sale return records and cannot be deleted.'], 422);
        DB::transaction(function () use ($sale) {
            $sale->load(['items','customer']);
            foreach ($sale->items as $item) {
                $product = Product::query()->lockForUpdate()->find($item->product_id);
                if ($product) $product->increment('stock_qty', (float) $item->quantity);
            }
            if ($sale->customer) {
                $sale->customer->decrement('total_purchase', (float) $sale->grand_total);
                $sale->customer->decrement('total_paid', min((float) $sale->customer->total_paid, (float) $sale->paid_amount));
                $sale->customer->decrement('total_due', min((float) $sale->customer->total_due, (float) $sale->due_amount));
            }
            $oldPaymentIds = Payment::where('sale_id',$sale->id)->pluck('id');
            CashbookEntry::where('source','sale_payment')->whereIn('source_id', $oldPaymentIds)->delete();
            CashbookEntry::where('source','walkin_sale')->where('source_id',$sale->id)->delete();
            Payment::where('sale_id',$sale->id)->delete();
            CustomerLedger::where('sale_id',$sale->id)->delete();
            $sale->delete();
        });
        return response()->json(['message'=>'Invoice deleted and stock/customer ledger adjusted.']);
    }

    public function pdf(Request $request, Sale $sale)
    {
        $sale->load(['customer.area', 'items.product.unit']);
        $defaults = [
            'shop_name' => 'HardwarePro ERP',
            'shop_phone' => '',
            'shop_address' => '',
            'currency_symbol' => '৳',
            'invoice_footer' => 'Thank you for your business.',
            'invoice_terms' => 'Sold goods are returnable only after owner approval.',
        ];
        $settings = array_merge($defaults, BusinessSetting::pluck('value', 'key')->toArray());
        $template = $request->get('template', $settings['invoice_template'] ?? 'a4');
        $view = $template === 'pos' ? 'pdf.invoice-pos' : 'pdf.invoice';
        $pdf = Pdf::loadView($view, compact('sale', 'settings'))->setOptions(['defaultFont' => 'Noto Sans Bengali', 'isHtml5ParserEnabled' => true, 'isRemoteEnabled' => true]);
        if ($template === 'pos') {
            $pdf->setPaper([0, 0, 226.77, 720], 'portrait');
        } else {
            $pdf->setPaper('a4');
        }
        return $pdf->download($sale->invoice_no.'-'.$template.'.pdf');
    }

    private function nextInvoiceNo(): string
    {
        $prefix = 'INV-'.now()->format('Y').'-';
        $last = Sale::where('invoice_no', 'like', $prefix.'%')->lockForUpdate()->latest('id')->value('invoice_no');
        $next = $last ? ((int) substr($last, -6)) + 1 : 1;
        return $prefix.str_pad((string) $next, 6, '0', STR_PAD_LEFT);
    }
}
