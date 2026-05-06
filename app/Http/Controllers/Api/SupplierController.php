<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use App\Models\SupplierLedger;
use App\Models\SupplierDocument;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = (int) $request->get('per_page', 50);
        $query = Supplier::query()
            ->withCount('documents')
            ->withSum('purchases as total_purchase', 'grand_total')
            ->withSum('payments as total_paid', 'amount')
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('address', 'like', "%{$search}%");
                });
            })
            ->latest();

        $suppliers = $perPage > 0 ? $query->paginate($perPage) : $query->get();
        $decorate = function ($supplier) {
            $balance = (float) (SupplierLedger::where('supplier_id', $supplier->id)->latest('id')->value('balance') ?? $supplier->opening_due ?? 0);
            $supplier->ledger_balance = $balance;
            $supplier->current_due = max(0, $balance);
            $supplier->credit_balance = max(0, -$balance);
            $supplier->last_purchase_at = $supplier->purchases()->latest('purchase_date')->value('purchase_date');
            $supplier->last_payment_at = $supplier->payments()->latest('payment_date')->value('payment_date');
            return $supplier;
        };
        if ($suppliers instanceof \Illuminate\Pagination\LengthAwarePaginator) {
            $suppliers->getCollection()->transform($decorate);
            return response()->json($suppliers);
        }
        return response()->json(['data' => $suppliers->map($decorate)->values()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
            'opening_due' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $supplier = Supplier::create($data);

        if ((float) ($supplier->opening_due ?? 0) > 0) {
            SupplierLedger::create([
                'supplier_id' => $supplier->id,
                'type' => 'opening_due',
                'debit' => 0,
                'credit' => $supplier->opening_due,
                'balance' => $supplier->opening_due,
                'note' => 'Opening supplier due',
                'created_by' => $request->user()?->id,
            ]);
        }

        return response()->json(['message' => 'Supplier created successfully.', 'data' => $supplier], 201);
    }


    public function show(Supplier $supplier): JsonResponse
    {
        $supplier->load([
            'documents',
            'purchases.items.product.unit',
            'payments',
            'supplierLedgers' => fn ($q) => $q->latest()->limit(150),
        ]);
        $balance = (float) ($supplier->supplierLedgers()->latest('id')->value('balance') ?? $supplier->opening_due ?? 0);
        $supplier->ledger_balance = $balance;
        $supplier->current_due = max(0, $balance);
        $supplier->credit_balance = max(0, -$balance);
        $supplier->total_purchase = (float) $supplier->purchases()->sum('grand_total');
        $supplier->total_paid = (float) $supplier->payments()->sum('amount');
        $supplier->documents_count = $supplier->documents()->count();
        $supplier->documents->each(fn ($doc) => $doc->file_url = url('/media/'.$doc->file_path));
        return response()->json(['data' => $supplier]);
    }

    public function uploadDocument(Request $request, Supplier $supplier): JsonResponse
    {
        $data = $request->validate([
            'type' => ['nullable','string','max:80'],
            'title' => ['nullable','string','max:180'],
            'files' => ['required','array','min:1'],
            'files.*' => ['file','max:10240','mimes:jpg,jpeg,png,webp,pdf'],
        ]);
        $created = [];
        foreach ($request->file('files', []) as $file) {
            $path = $file->store('suppliers/'.$supplier->id.'/documents', 'public');
            $created[] = SupplierDocument::create([
                'supplier_id' => $supplier->id,
                'type' => $data['type'] ?? 'supplier_memo',
                'title' => $data['title'] ?? null,
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
                'uploaded_by' => $request->user()?->id,
            ]);
        }
        return response()->json(['message' => 'Supplier memo/document uploaded.', 'data' => $created], 201);
    }

    public function destroyDocument(Supplier $supplier, SupplierDocument $document): JsonResponse
    {
        abort_if($document->supplier_id !== $supplier->id, 404);
        Storage::disk('public')->delete($document->file_path);
        $document->delete();
        return response()->json(['message' => 'Supplier document deleted.']);
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string'],
            'opening_due' => ['nullable', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
        ]);

        $supplier->update($data);

        return response()->json(['message' => 'Supplier updated successfully.', 'data' => $supplier]);
    }

    public function destroy(Supplier $supplier): JsonResponse
    {
        if ($supplier->products()->exists() || $supplier->purchases()->exists()) {
            return response()->json(['message' => 'This supplier has products or purchases and cannot be deleted.'], 422);
        }

        $supplier->delete();
        return response()->json(['message' => 'Supplier deleted successfully.']);
    }
}
