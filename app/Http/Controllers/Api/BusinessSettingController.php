<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\BusinessSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BusinessSettingController extends Controller
{
    public function index(): JsonResponse
    {
        $defaults = [
            'shop_name' => 'HardwarePro ERP',
            'shop_phone' => '',
            'shop_address' => '',
            'invoice_footer' => 'Thank you for your business.',
            'currency_symbol' => '৳',
            'low_stock_days_note' => 'Keep cement, rod and fast-moving items checked every day.',
            'default_payment_method' => 'cash',
            'invoice_terms' => 'Sold goods are returnable only after owner approval.',
            'invoice_template' => 'a4',
            'whatsapp_country_code' => '880',
        ];

        $settings = BusinessSetting::pluck('value', 'key')->toArray();
        return response()->json(['data' => array_merge($defaults, $settings)]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'shop_name' => ['required', 'string', 'max:180'],
            'shop_phone' => ['nullable', 'string', 'max:80'],
            'shop_address' => ['nullable', 'string', 'max:500'],
            'invoice_footer' => ['nullable', 'string', 'max:500'],
            'currency_symbol' => ['required', 'string', 'max:10'],
            'low_stock_days_note' => ['nullable', 'string', 'max:500'],
            'default_payment_method' => ['required', 'string', 'max:60'],
            'invoice_terms' => ['nullable', 'string', 'max:1000'],
            'invoice_template' => ['required', 'in:a4,pos'],
            'whatsapp_country_code' => ['nullable', 'string', 'max:10'],
        ]);

        foreach ($data as $key => $value) {
            BusinessSetting::updateOrCreate(['key' => $key], ['value' => $value]);
        }

        ActivityLog::create(['user_id' => $request->user()?->id, 'action' => 'update', 'module' => 'settings', 'description' => 'Updated business settings', 'ip_address' => $request->ip(), 'user_agent' => substr((string) $request->userAgent(), 0, 1000)]);
        return response()->json(['message' => 'Business settings updated successfully.', 'data' => $data]);
    }
}
