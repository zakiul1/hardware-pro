<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->with(['category', 'brand', 'unit', 'supplier'])
            ->when($request->search, fn ($query, $search) => $query->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            }))
            ->when($request->category_id, fn ($query, $categoryId) => $query->where('category_id', $categoryId))
            ->when($request->stock_status === 'low', fn ($query) => $query->whereColumn('stock_qty', '<=', 'min_stock_qty'))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));

        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);
        $data['stock_qty'] = $data['stock_qty'] ?? 0;

        $product = DB::transaction(function () use ($data, $request) {
            $product = Product::create($data);

            if ((float) $product->stock_qty > 0) {
                StockMovement::create([
                    'product_id' => $product->id,
                    'user_id' => $request->user()?->id,
                    'type' => 'in',
                    'quantity' => $product->stock_qty,
                    'before_qty' => 0,
                    'after_qty' => $product->stock_qty,
                    'unit_cost' => $product->purchase_price,
                    'reason' => 'Opening stock',
                    'reference_no' => 'OPENING-'.$product->sku,
                ]);
            }

            return $product->load(['category', 'brand', 'unit', 'supplier']);
        });

        return response()->json(['message' => 'Product created successfully.', 'data' => $product], 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json([
            'data' => $product->load(['category', 'brand', 'unit', 'supplier', 'stockMovements' => fn ($q) => $q->latest()->limit(30)]),
        ]);
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $this->validatedData($request, $product);
        unset($data['stock_qty']);

        $product->update($data);

        return response()->json(['message' => 'Product updated successfully.', 'data' => $product->load(['category', 'brand', 'unit', 'supplier'])]);
    }

    public function destroy(Product $product): JsonResponse
    {
        if ($product->stockMovements()->exists()) {
            return response()->json(['message' => 'This product has stock history and cannot be deleted. Set it inactive instead.'], 422);
        }

        $product->delete();
        return response()->json(['message' => 'Product deleted successfully.']);
    }

    public function stockIn(Request $request, Product $product): JsonResponse
    {
        return $this->moveStock($request, $product, 'in');
    }

    public function stockOut(Request $request, Product $product): JsonResponse
    {
        return $this->moveStock($request, $product, 'out');
    }


    public function label(Product $product)
    {
        $product->load(['unit', 'category']);
        $barcode = e($product->barcode ?: $product->sku);
        $price = number_format((float) $product->selling_price, 2);
        $html = "<!doctype html><html><head><meta charset=\"utf-8\"><title>Product Label</title><style>body{font-family:Arial,sans-serif;padding:24px}.label{width:280px;border:1px solid #111;border-radius:14px;padding:14px;text-align:center}.shop{font-weight:900;font-size:16px}.name{font-weight:800;margin-top:8px}.code{letter-spacing:3px;font-size:28px;margin:10px 0;border-top:1px solid #222;border-bottom:1px solid #222;padding:8px 0}.price{font-size:20px;font-weight:900}.muted{color:#555;font-size:12px}@media print{button{display:none}body{padding:0}.label{page-break-inside:avoid}}</style></head><body><button onclick=\"window.print()\">Print Label</button><div class=\"label\"><div class=\"shop\">HardwarePro ERP</div><div class=\"name\">".e($product->name)."</div><div class=\"muted\">".e($product->category?->name ?? '')."</div><div class=\"code\">$barcode</div><div class=\"muted\">SKU: ".e($product->sku)."</div><div class=\"price\">৳ $price</div></div></body></html>";
        return response($html)->header('Content-Type', 'text/html');
    }

    public function lowStock(): JsonResponse
    {
        $products = Product::with(['category', 'unit'])
            ->whereColumn('stock_qty', '<=', 'min_stock_qty')
            ->where('status', 'active')
            ->orderBy('stock_qty')
            ->limit(20)
            ->get();

        return response()->json(['data' => $products]);
    }

    private function validatedData(Request $request, ?Product $product = null): array
    {
        return $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'brand_id' => ['nullable', 'exists:brands,id'],
            'unit_id' => ['required', 'exists:units,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'name' => ['required', 'string', 'max:180'],
            'sku' => ['required', 'string', 'max:80', Rule::unique('products', 'sku')->ignore($product?->id)],
            'barcode' => ['nullable', 'string', 'max:100', Rule::unique('products', 'barcode')->ignore($product?->id)],
            'purchase_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'wholesale_price' => ['nullable', 'numeric', 'min:0'],
            'stock_qty' => [$product ? 'nullable' : 'required', 'numeric', 'min:0'],
            'min_stock_qty' => ['required', 'numeric', 'min:0'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'description' => ['nullable', 'string'],
        ]);
    }

    private function moveStock(Request $request, Product $product, string $type): JsonResponse
    {
        $data = $request->validate([
            'quantity' => ['required', 'numeric', 'min:0.001'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'reason' => ['nullable', 'string', 'max:120'],
            'reference_no' => ['nullable', 'string', 'max:120'],
            'note' => ['nullable', 'string'],
        ]);

        $updatedProduct = DB::transaction(function () use ($product, $data, $type, $request) {
            $product = Product::query()->lockForUpdate()->findOrFail($product->id);
            $before = (float) $product->stock_qty;
            $quantity = (float) $data['quantity'];
            $after = $type === 'in' ? $before + $quantity : $before - $quantity;

            if ($after < 0) {
                abort(422, 'Stock out quantity is greater than available stock.');
            }

            $product->update(['stock_qty' => $after]);

            StockMovement::create([
                'product_id' => $product->id,
                'user_id' => $request->user()?->id,
                'type' => $type,
                'quantity' => $quantity,
                'before_qty' => $before,
                'after_qty' => $after,
                'unit_cost' => $data['unit_cost'] ?? null,
                'reason' => $data['reason'] ?? ($type === 'in' ? 'Stock in' : 'Stock out'),
                'reference_no' => $data['reference_no'] ?? null,
                'note' => $data['note'] ?? null,
            ]);

            return $product->load(['category', 'brand', 'unit', 'supplier']);
        });

        return response()->json(['message' => $type === 'in' ? 'Stock added successfully.' : 'Stock removed successfully.', 'data' => $updatedProduct]);
    }
}
