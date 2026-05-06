<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Area;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AreaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $areas = Area::query()
            ->withCount('customers')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $areas]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120', 'unique:areas,name'], 'status' => ['boolean']]);
        $area = Area::create(['name' => $data['name'], 'slug' => Str::slug($data['name']) ?: Str::random(8), 'status' => $data['status'] ?? true]);
        return response()->json(['message' => 'Area created successfully.', 'data' => $area], 201);
    }

    public function update(Request $request, Area $area): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120', 'unique:areas,name,'.$area->id], 'status' => ['boolean']]);
        $area->update(['name' => $data['name'], 'slug' => Str::slug($data['name']) ?: $area->slug, 'status' => $data['status'] ?? $area->status]);
        return response()->json(['message' => 'Area updated successfully.', 'data' => $area]);
    }

    public function destroy(Area $area): JsonResponse
    {
        if ($area->customers()->exists()) {
            return response()->json(['message' => 'This area has customers and cannot be deleted.'], 422);
        }
        $area->delete();
        return response()->json(['message' => 'Area deleted successfully.']);
    }
}
