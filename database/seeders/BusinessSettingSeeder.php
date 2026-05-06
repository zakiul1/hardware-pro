<?php

namespace Database\Seeders;

use App\Models\BusinessSetting;
use Illuminate\Database\Seeder;

class BusinessSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            'shop_name' => 'HardwarePro ERP',
            'shop_phone' => '01700000000',
            'shop_address' => 'Hardware market, Bangladesh',
            'invoice_footer' => 'Thank you for your business. Please keep this invoice for future reference.',
            'currency_symbol' => '৳',
            'low_stock_days_note' => 'Check cement, rod and high-moving stock every morning.',
            'default_payment_method' => 'cash',
            'invoice_terms' => 'Return, refund and due adjustment require owner approval.',
        ];

        foreach ($settings as $key => $value) {
            BusinessSetting::updateOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
