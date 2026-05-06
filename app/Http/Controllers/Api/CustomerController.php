<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\CustomerDocument;
use App\Models\CustomerLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::query()
            ->with(['area:id,name', 'referenceCustomer:id,name,phone'])
            ->withCount('documents')
            ->when($request->search, fn ($q, $s) => $q->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")->orWhere('alternative_phone', 'like', "%{$s}%");
            }))
            ->when($request->area_id, fn ($q, $area) => $q->where('area_id', $area))
            ->when($request->due_only, fn ($q) => $q->where('total_due', '>', 0))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));

        return response()->json($customers);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['total_due'] = $data['opening_due'] ?? 0;

        $customer = DB::transaction(function () use ($request, $data) {
            if ($request->hasFile('photo')) {
                $data['photo_path'] = $request->file('photo')->store('customers/photos', 'public');
            }
            $customer = Customer::create($data);
            if ((float) $customer->opening_due > 0) {
                CustomerLedger::create([
                    'customer_id' => $customer->id,
                    'type' => 'opening_due',
                    'debit' => $customer->opening_due,
                    'credit' => 0,
                    'balance' => $customer->opening_due,
                    'note' => 'Opening due balance',
                    'created_by' => $request->user()?->id,
                ]);
            }
            return $customer;
        });

        return response()->json(['message' => 'Customer created successfully.', 'data' => $customer->load(['area', 'referenceCustomer'])], 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        return response()->json(['data' => $customer->load([
            'area', 'referenceCustomer:id,name,phone',
            'documents' => fn ($q) => $q->latest(),
            'sales' => fn ($q) => $q->with(['items.product.unit'])->latest()->limit(30),
            'payments' => fn ($q) => $q->latest()->limit(30),
            'ledgers' => fn ($q) => $q->with(['sale:id,invoice_no', 'payment:id,amount,method'])->latest()->limit(100),
        ])]);
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $data = $this->validated($request, $customer);
        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('customers/photos', 'public');
        }
        $customer->update($data);
        return response()->json(['message' => 'Customer updated successfully.', 'data' => $customer->load(['area', 'referenceCustomer'])]);
    }

    public function uploadDocument(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', Rule::in(['customer_photo', 'nid_front', 'nid_back', 'manual_memo', 'old_due_paper', 'payment_proof', 'other'])],
            'title' => ['nullable', 'string', 'max:160'],
            'file' => ['nullable', 'file', 'max:5120', 'mimes:jpg,jpeg,png,pdf,webp'],
            'files' => ['nullable', 'array'],
            'files.*' => ['file', 'max:5120', 'mimes:jpg,jpeg,png,pdf,webp'],
        ]);

        $files = [];
        if ($request->hasFile('files')) {
            $files = $request->file('files');
        } elseif ($request->hasFile('file')) {
            $files = [$request->file('file')];
        }

        if (count($files) === 0) {
            return response()->json(['message' => 'Please select at least one file.'], 422);
        }

        $folder = $data['type'] === 'manual_memo' ? 'customers/memos' : 'customers/documents';
        $documents = collect($files)->map(function ($file) use ($request, $customer, $data, $folder) {
            $path = $file->store($folder, 'public');
            return CustomerDocument::create([
                'customer_id' => $customer->id,
                'type' => $data['type'],
                'title' => $data['title'] ?? $file->getClientOriginalName(),
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
                'uploaded_by' => $request->user()?->id,
            ]);
        })->values();

        return response()->json(['message' => 'Document uploaded successfully.', 'data' => $documents], 201);
    }

    public function destroyDocument(Customer $customer, CustomerDocument $document): JsonResponse
    {
        if ((int) $document->customer_id !== (int) $customer->id) {
            return response()->json(['message' => 'Document does not belong to this customer.'], 404);
        }
        Storage::disk('public')->delete($document->file_path);
        $document->delete();
        return response()->json(['message' => 'Document deleted successfully.']);
    }

    public function dueReport(Request $request): JsonResponse
    {
        $rows = Customer::query()
            ->with('area:id,name')
            ->where('total_due', '>', 0)
            ->when($request->area_id, fn ($q, $area) => $q->where('area_id', $area))
            ->orderByDesc('total_due')
            ->paginate((int) $request->get('per_page', 50));

        $totalDue = Customer::query()->when($request->area_id, fn ($q, $area) => $q->where('area_id', $area))->sum('total_due');
        return response()->json(['data' => $rows->items(), 'meta' => ['total_due' => $totalDue, 'total' => $rows->total()]]);
    }

    private function validated(Request $request, ?Customer $customer = null): array
    {
        return $request->validate([
            'area_id' => ['nullable', 'exists:areas,id'],
            'reference_customer_id' => ['nullable', 'exists:customers,id'],
            'name' => ['required', 'string', 'max:180'],
            'phone' => ['nullable', 'string', 'max:30'],
            'alternative_phone' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string'],
            'photo' => ['nullable', 'image', 'max:3072'],
            'opening_due' => ['nullable', 'numeric', 'min:0'],
            'credit_limit' => ['nullable', 'numeric', 'min:0'],
            'customer_type' => ['required', Rule::in(['regular', 'dealer', 'contractor', 'retail'])],
            'guarantor_name' => ['nullable', 'string', 'max:120'],
            'guarantor_phone' => ['nullable', 'string', 'max:30'],
            'risk_level' => ['required', Rule::in(['low', 'medium', 'high'])],
            'status' => ['required', Rule::in(['active', 'blocked'])],
            'note' => ['nullable', 'string'],
        ]);
    }
}
