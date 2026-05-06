<?php

namespace Database\Seeders;

use App\Models\ExpenseCategory;
use App\Models\Supplier;
use App\Models\SupplierLedger;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BusinessDataSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['Shop Rent','Staff Salary','Electric Bill','Transport Cost','Loading/Unloading','Tea/Snacks','Repair Cost','Other Expense'] as $name) {
            ExpenseCategory::firstOrCreate(['name' => $name], ['slug' => Str::slug($name), 'is_active' => true]);
        }

        Supplier::where('opening_due', '>', 0)->each(function ($supplier) {
            SupplierLedger::firstOrCreate(
                ['supplier_id' => $supplier->id, 'type' => 'opening_due'],
                ['credit' => $supplier->opening_due, 'debit' => 0, 'balance' => $supplier->opening_due, 'note' => 'Opening supplier due']
            );
        });
    }
}
