<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UnitController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(['data' => Unit::query()->latest()->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', 'unique:units,name'],
            'short_name' => ['required', 'string', 'max:20', 'unique:units,short_name'],
            'allow_decimal' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $unit = Unit::create($data);

        return response()->json(['message' => 'Unit created successfully.', 'data' => $unit], 201);
    }

    public function update(Request $request, Unit $unit): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:80', Rule::unique('units', 'name')->ignore($unit->id)],
            'short_name' => ['required', 'string', 'max:20', Rule::unique('units', 'short_name')->ignore($unit->id)],
            'allow_decimal' => ['boolean'],
            'is_active' => ['boolean'],
        ]);

        $unit->update($data);

        return response()->json(['message' => 'Unit updated successfully.', 'data' => $unit]);
    }

    public function destroy(Unit $unit): JsonResponse
    {
        if ($unit->products()->exists()) {
            return response()->json(['message' => 'This unit has products and cannot be deleted.'], 422);
        }

        $unit->delete();
        return response()->json(['message' => 'Unit deleted successfully.']);
    }
}
