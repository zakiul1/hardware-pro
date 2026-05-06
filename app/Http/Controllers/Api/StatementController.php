<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BusinessSetting;
use App\Models\Customer;
use App\Models\Supplier;
use Barryvdh\DomPDF\Facade\Pdf;

class StatementController extends Controller
{
    public function customerPdf(Customer $customer)
    {
        $customer->load(['area', 'ledgers' => fn ($q) => $q->oldest()->limit(500)]);
        $settings = $this->settings();
        $pdf = Pdf::loadView('pdf.customer-statement', compact('customer', 'settings'))->setPaper('a4');
        return $pdf->download('customer-statement-'.$customer->id.'.pdf');
    }

    public function customerReminder(Customer $customer)
    {
        $settings = $this->settings();
        $phone = preg_replace('/\D+/', '', (string) $customer->phone);
        $message = "Assalamu Alaikum {$customer->name}, your current due at {$settings['shop_name']} is {$settings['currency_symbol']}".number_format((float) $customer->total_due, 2).". Please pay when possible. Thank you.";
        return response()->json(['data' => [
            'phone' => $phone,
            'message' => $message,
            'whatsapp_url' => $phone ? 'https://wa.me/'.$phone.'?text='.rawurlencode($message) : null,
        ]]);
    }

    public function supplierPdf(Supplier $supplier)
    {
        $supplier->load(['products:id,name,supplier_id']);
        $ledgers = $supplier->supplierLedgers()->oldest()->limit(500)->get();
        $settings = $this->settings();
        $pdf = Pdf::loadView('pdf.supplier-statement', compact('supplier', 'ledgers', 'settings'))->setPaper('a4');
        return $pdf->download('supplier-statement-'.$supplier->id.'.pdf');
    }

    private function settings(): array
    {
        $defaults = [
            'shop_name' => 'HardwarePro ERP',
            'shop_phone' => '',
            'shop_address' => '',
            'currency_symbol' => '৳',
            'invoice_footer' => 'Thank you for your business.',
        ];

        return array_merge($defaults, BusinessSetting::pluck('value', 'key')->toArray());
    }
}
