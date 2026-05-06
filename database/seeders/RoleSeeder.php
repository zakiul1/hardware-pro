<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            'dashboard.view',
            'products.manage',
            'products.view_purchase_price',
            'stock.manage',
            'customers.manage',
            'sales.create',
            'sales.view',
            'sales.delete',
            'due.collect',
            'discount.give',
            'purchases.manage',
            'suppliers.manage',
            'expenses.manage',
            'reports.view',
            'profit.view',
            'staff.manage',
            'backup.manage',
            'activity.view',
            'returns.manage',
            'settings.manage',
            'notifications.view',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        $owner = Role::firstOrCreate(['name' => 'Owner', 'guard_name' => 'web']);
        $staff = Role::firstOrCreate(['name' => 'Staff', 'guard_name' => 'web']);

        $owner->syncPermissions($permissions);
        $staff->syncPermissions([
            'dashboard.view', 'products.manage', 'stock.manage', 'customers.manage',
            'sales.create', 'sales.view', 'due.collect', 'discount.give', 'returns.manage', 'notifications.view',
        ]);

        $user = User::firstOrCreate(
            ['email' => 'owner@hardwarepro.test'],
            ['name' => 'HardwarePro Owner', 'phone' => '01700000000', 'password' => Hash::make('password'), 'status' => 'active']
        );

        $user->assignRole($owner);
        $user->syncPermissions([]);

        $demoStaff = User::firstOrCreate(
            ['email' => 'staff@hardwarepro.test'],
            ['name' => 'Demo Staff', 'phone' => '01800000000', 'password' => Hash::make('password'), 'status' => 'active']
        );
        $demoStaff->assignRole($staff);
    }
}
