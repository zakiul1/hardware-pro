<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\CashbookEntry;
use App\Models\Supplier;
use App\Models\SupplierLedger;
use App\Models\SupplierPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SupplierPaymentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $payments = SupplierPayment::with('supplier:id,name,phone')
            ->when($request->supplier_id, fn ($q, $id) => $q->where('supplier_id', $id))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));
        return response()->json($payments);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id' => ['required','exists:suppliers,id'],
            'payment_date' => ['nullable','date'],
            'amount' => ['required','numeric','min:0.01'],
            'method' => ['nullable','string','max:50'],
            'reference_no' => ['nullable','string','max:120'],
            'note' => ['nullable','string'],
        ]);

        $payment = DB::transaction(function () use ($data, $request) {
            $supplier = Supplier::findOrFail($data['supplier_id']);
            $payment = SupplierPayment::create([
                'supplier_id' => $supplier->id,
                'payment_date' => $data['payment_date'] ?? today(),
                'amount' => $data['amount'],
                'method' => $data['method'] ?? 'cash',
                'reference_no' => $data['reference_no'] ?? null,
                'note' => $data['note'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            $lastBalance = (float) SupplierLedger::where('supplier_id',$supplier->id)->latest('id')->value('balance');
            SupplierLedger::create([
                'supplier_id'=>$supplier->id,
                'supplier_payment_id'=>$payment->id,
                'type'=>'supplier_payment',
                'debit'=>$payment->amount,
                'credit'=>0,
                'balance'=>$lastBalance - (float) $payment->amount,
                'note'=>$payment->note ?: 'Supplier payment received',
                'created_by'=>$request->user()?->id,
            ]);

            CashbookEntry::create(['entry_date'=>$payment->payment_date,'type'=>'out','source'=>'supplier_payment','source_id'=>$payment->id,'amount'=>$payment->amount,'method'=>$payment->method,'note'=>$payment->note,'created_by'=>$request->user()?->id]);

            return $payment->load('supplier');
        });

        ActivityLog::create(['user_id'=>$request->user()?->id,'action'=>'create','module'=>'supplier_payments','description'=>'Paid supplier amount ৳'.$payment->amount,'ip_address'=>$request->ip(),'user_agent'=>substr((string) $request->userAgent(),0,1000)]);
        return response()->json(['message'=>'Supplier payment saved successfully.','data'=>$payment], 201);
    }
}
