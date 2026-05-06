<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            InventorySeeder::class,
            AreaCustomerSeeder::class,
            BusinessDataSeeder::class,
            BusinessSettingSeeder::class,
        ]);
    }
}
