<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class StaffController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $users = User::query()
            ->with('roles:id,name,guard_name', 'permissions:id,name,guard_name')
            ->when($request->search, fn ($q, $s) => $q->where(function ($q) use ($s) {
                $q->where('name', 'like', "%{$s}%")
                    ->orWhere('email', 'like', "%{$s}%")
                    ->orWhere('phone', 'like', "%{$s}%");
            }))
            ->latest()
            ->paginate((int) $request->get('per_page', 20));

        return response()->json($users);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:6'],
            'role' => ['required', Rule::in(['Owner', 'Staff'])],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'password' => Hash::make($data['password']),
            'status' => $data['status'],
        ]);
        $user->assignRole($data['role']);
        $user->syncPermissions($data['permissions'] ?? []);

        $this->log($request, 'create', 'staff', "Created staff/user {$user->name}");

        return response()->json(['message' => 'Staff created successfully.', 'data' => $user->load('roles', 'permissions')], 201);
    }

    public function update(Request $request, User $staff): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', Rule::unique('users', 'email')->ignore($staff->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:6'],
            'role' => ['required', Rule::in(['Owner', 'Staff'])],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'permissions' => ['array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        $payload = [
            'name' => $data['name'],
            'email' => $data['email'],
            'phone' => $data['phone'] ?? null,
            'status' => $data['status'],
        ];
        if (! empty($data['password'])) {
            $payload['password'] = Hash::make($data['password']);
        }
        $staff->update($payload);
        $staff->syncRoles([$data['role']]);
        $staff->syncPermissions($data['permissions'] ?? []);

        $this->log($request, 'update', 'staff', "Updated staff/user {$staff->name}");

        return response()->json(['message' => 'Staff updated successfully.', 'data' => $staff->load('roles', 'permissions')]);
    }

    public function destroy(Request $request, User $staff): JsonResponse
    {
        if ($request->user()?->id === $staff->id) {
            return response()->json(['message' => 'You cannot delete your own account.'], 422);
        }
        $staff->delete();
        $this->log($request, 'delete', 'staff', "Deleted staff/user {$staff->name}");
        return response()->json(['message' => 'Staff deleted successfully.']);
    }

    public function permissions(): JsonResponse
    {
        return response()->json([
            'roles' => Role::query()->select('id', 'name')->orderBy('name')->get(),
            'permissions' => Permission::query()->select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    private function log(Request $request, string $action, string $module, string $description): void
    {
        ActivityLog::create([
            'user_id' => $request->user()?->id,
            'action' => $action,
            'module' => $module,
            'description' => $description,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 1000),
        ]);
    }
}
