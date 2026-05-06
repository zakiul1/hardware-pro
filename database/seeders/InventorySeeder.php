<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\Unit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class InventorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = collect(['Cement', 'Rod', 'Pipe', 'Paint', 'Adhesive', 'Tools', 'Electrical', 'Sanitary', 'Hardware Fittings'])
            ->mapWithKeys(fn ($name) => [$name => Category::firstOrCreate(['name' => $name], ['slug' => Str::slug($name), 'is_active' => true])]);

        $brands = collect(['Bashundhara', 'Fresh', 'BSRM', 'KSRM', 'RFL', 'Asian Paints', 'Akij'])
            ->mapWithKeys(fn ($name) => [$name => Brand::firstOrCreate(['name' => $name], ['slug' => Str::slug($name), 'country' => 'Bangladesh', 'is_active' => true])]);

        $units = collect([
            ['name' => 'Bag', 'short_name' => 'bag', 'allow_decimal' => false],
            ['name' => 'Kilogram', 'short_name' => 'kg', 'allow_decimal' => true],
            ['name' => 'Ton', 'short_name' => 'ton', 'allow_decimal' => true],
            ['name' => 'Piece', 'short_name' => 'pcs', 'allow_decimal' => false],
            ['name' => 'Feet', 'short_name' => 'ft', 'allow_decimal' => true],
            ['name' => 'Bundle', 'short_name' => 'bundle', 'allow_decimal' => false],
            ['name' => 'Box', 'short_name' => 'box', 'allow_decimal' => false],
        ])->mapWithKeys(fn ($unit) => [$unit['name'] => Unit::firstOrCreate(['name' => $unit['name']], $unit + ['is_active' => true])]);

        $supplier = Supplier::firstOrCreate(
            ['name' => 'Main Wholesale Supplier'],
            ['phone' => '01700000000', 'address' => 'Local market', 'opening_due' => 0, 'is_active' => true]
        );

        $samples = [
            ['name' => 'Bashundhara Cement 50kg', 'sku' => 'CEM-BASH-50', 'category' => 'Cement', 'brand' => 'Bashundhara', 'unit' => 'Bag', 'purchase' => 485, 'sell' => 520, 'stock' => 80, 'min' => 20],
            ['name' => 'BSRM Rod 12mm', 'sku' => 'ROD-BSRM-12', 'category' => 'Rod', 'brand' => 'BSRM', 'unit' => 'Ton', 'purchase' => 94000, 'sell' => 97000, 'stock' => 3.5, 'min' => 1],
            ['name' => 'RFL PVC Pipe 1 inch', 'sku' => 'PIPE-RFL-1IN', 'category' => 'Pipe', 'brand' => 'RFL', 'unit' => 'Piece', 'purchase' => 170, 'sell' => 220, 'stock' => 45, 'min' => 15],
            ['name' => 'Asian Paints White 20L', 'sku' => 'PNT-ASIAN-W20', 'category' => 'Paint', 'brand' => 'Asian Paints', 'unit' => 'Piece', 'purchase' => 2450, 'sell' => 2850, 'stock' => 8, 'min' => 5],
        ];

        foreach ($samples as $item) {
            $product = Product::firstOrCreate(
                ['sku' => $item['sku']],
                [
                    'name' => $item['name'],
                    'category_id' => $categories[$item['category']]->id,
                    'brand_id' => $brands[$item['brand']]->id,
                    'unit_id' => $units[$item['unit']]->id,
                    'supplier_id' => $supplier->id,
                    'purchase_price' => $item['purchase'],
                    'selling_price' => $item['sell'],
                    'wholesale_price' => $item['sell'] - 15,
                    'stock_qty' => $item['stock'],
                    'min_stock_qty' => $item['min'],
                    'status' => 'active',
                ]
            );

            StockMovement::firstOrCreate(
                ['product_id' => $product->id, 'reference_no' => 'SEED-'.$product->sku],
                [
                    'type' => 'in',
                    'quantity' => $product->stock_qty,
                    'before_qty' => 0,
                    'after_qty' => $product->stock_qty,
                    'unit_cost' => $product->purchase_price,
                    'reason' => 'Seed opening stock',
                ]
            );
        }
    }
}
