<?php

namespace Database\Seeders;

use App\Models\Area;
use App\Models\Customer;
use App\Models\CustomerLedger;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AreaCustomerSeeder extends Seeder
{
    public function run(): void
    {
        $areas = ['পূর্বপাড়া', 'পশ্চিম পাড়া', 'উত্তর পাড়া', 'ধর্মকুড়া', 'পুগলিপাড়', 'শাদিপাটি'];
        foreach ($areas as $area) {
            Area::firstOrCreate(['name' => $area], ['slug' => Str::slug($area) ?: Str::random(8), 'status' => true]);
        }

        $east = Area::where('name', 'পূর্বপাড়া')->first();
        $west = Area::where('name', 'পশ্চিম পাড়া')->first();

        $karim = Customer::firstOrCreate(
            ['phone' => '01700000001'],
            [
                'name' => 'Karim Contractor',
                'area_id' => $east?->id,
                'address' => 'পূর্বপাড়া বাজারের পাশে',
                'opening_due' => 5000,
                'credit_limit' => 50000,
                'customer_type' => 'contractor',
                'risk_level' => 'medium',
                'total_due' => 5000,
                'note' => 'Demo customer with opening due.',
            ]
        );

        if (! CustomerLedger::where('customer_id', $karim->id)->where('type', 'opening_due')->exists()) {
            CustomerLedger::create(['customer_id' => $karim->id, 'type' => 'opening_due', 'debit' => 5000, 'credit' => 0, 'balance' => 5000, 'note' => 'Opening demo due']);
        }

        Customer::firstOrCreate(
            ['phone' => '01700000002'],
            [
                'name' => 'Rahim Mia',
                'area_id' => $west?->id,
                'reference_customer_id' => $karim->id,
                'address' => 'পশ্চিম পাড়া',
                'opening_due' => 0,
                'credit_limit' => 20000,
                'customer_type' => 'regular',
                'risk_level' => 'low',
            ]
        );
    }
}
