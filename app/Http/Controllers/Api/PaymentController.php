<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerLedger;
use App\Models\ActivityLog;
use App\Models\CashbookEntry;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_id' => ['required', 'exists:customers,id'],
            'sale_id' => ['nullable', 'exists:sales,id'],
            'payment_date' => ['nullable', 'date'],
            'amount' => ['required', 'numeric', 'min:1'],
            'method' => ['nullable', 'string', 'max:60'],
            'reference_no' => ['nullable', 'string', 'max:120'],
            'note' => ['nullable', 'string'],
        ]);

        $payment = DB::transaction(function () use ($request, $data) {
            $customer = Customer::query()->lockForUpdate()->findOrFail($data['customer_id']);
            $amount = (float) $data['amount'];
            $payment = Payment::create([
                'customer_id' => $customer->id,
                'sale_id' => $data['sale_id'] ?? null,
                'payment_date' => $data['payment_date'] ?? now()->toDateString(),
                'amount' => $amount,
                'method' => $data['method'] ?? 'cash',
                'reference_no' => $data['reference_no'] ?? null,
                'note' => $data['note'] ?? null,
                'created_by' => $request->user()?->id,
            ]);
            $customer->increment('total_paid', $amount);
            $customer->decrement('total_due', $amount);
            if ((float) $customer->fresh()->total_due < 0) {
                $customer->update(['total_due' => 0]);
            }
            $customer->update(['last_payment_at' => now()]);
            CustomerLedger::create([
                'customer_id' => $customer->id,
                'payment_id' => $payment->id,
                'sale_id' => $data['sale_id'] ?? null,
                'type' => 'payment',
                'debit' => 0,
                'credit' => $amount,
                'balance' => $customer->fresh()->total_due,
                'note' => $data['note'] ?? 'Due collection',
                'created_by' => $request->user()?->id,
            ]);
            CashbookEntry::create([
                'entry_date' => $payment->payment_date,
                'type' => 'in',
                'source' => 'customer_payment',
                'source_id' => $payment->id,
                'amount' => $amount,
                'method' => $payment->method,
                'note' => $data['note'] ?? 'Customer due collection',
                'created_by' => $request->user()?->id,
            ]);
            return $payment->load('customer.area');
        });

        ActivityLog::create(['user_id'=>$request->user()?->id,'action'=>'create','module'=>'payments','description'=>'Collected customer due payment ৳'.$payment->amount,'ip_address'=>$request->ip(),'user_agent'=>substr((string) $request->userAgent(),0,1000)]);
        return response()->json(['message' => 'Payment received successfully.', 'data' => $payment], 201);
    }
}
