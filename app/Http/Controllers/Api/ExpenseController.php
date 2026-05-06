<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\CashbookEntry;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use Illuminate\Validation\Rule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ExpenseController extends Controller
{
    public function categories(): JsonResponse
    {
        return response()->json(['data' => ExpenseCategory::where('is_active', true)->orderBy('name')->get()]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $request->validate(['name'=>['required','string','max:120','unique:expense_categories,name']]);
        $category = ExpenseCategory::create(['name'=>$data['name'],'slug'=>Str::slug($data['name']),'is_active'=>true]);
        return response()->json(['message'=>'Expense category created.','data'=>$category], 201);
    }

    public function updateCategory(Request $request, ExpenseCategory $category): JsonResponse
    {
        $data = $request->validate(['name'=>['required','string','max:120', Rule::unique('expense_categories','name')->ignore($category->id)], 'is_active'=>['nullable','boolean']]);
        $category->update(['name'=>$data['name'], 'slug'=>Str::slug($data['name']), 'is_active'=>$data['is_active'] ?? $category->is_active]);
        return response()->json(['message'=>'Expense category updated.','data'=>$category]);
    }

    public function destroyCategory(ExpenseCategory $category): JsonResponse
    {
        if ($category->expenses()->exists()) return response()->json(['message'=>'This category has expenses and cannot be deleted.'], 422);
        $category->delete();
        return response()->json(['message'=>'Expense category deleted.']);
    }

    public function index(Request $request): JsonResponse
    {
        $expenses = Expense::with('category')
            ->when($request->from, fn($q,$from)=>$q->whereDate('expense_date','>=',$from))
            ->when($request->to, fn($q,$to)=>$q->whereDate('expense_date','<=',$to))
            ->latest()->paginate((int) $request->get('per_page', 20));
        return response()->json($expenses);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'expense_category_id'=>['nullable','exists:expense_categories,id'],
            'expense_date'=>['nullable','date'],
            'amount'=>['required','numeric','min:0.01'],
            'payment_method'=>['nullable','string','max:50'],
            'reference_no'=>['nullable','string','max:120'],
            'title'=>['required','string','max:180'],
            'note'=>['nullable','string'],
        ]);

        $expense = DB::transaction(function () use ($data, $request) {
            $expense = Expense::create([
                'expense_category_id'=>$data['expense_category_id'] ?? null,
                'expense_date'=>$data['expense_date'] ?? today(),
                'amount'=>$data['amount'],
                'payment_method'=>$data['payment_method'] ?? 'cash',
                'reference_no'=>$data['reference_no'] ?? null,
                'title'=>$data['title'],
                'note'=>$data['note'] ?? null,
                'created_by'=>$request->user()?->id,
            ]);
            CashbookEntry::create(['entry_date'=>$expense->expense_date,'type'=>'out','source'=>'expense','source_id'=>$expense->id,'amount'=>$expense->amount,'method'=>$expense->payment_method,'note'=>$expense->title,'created_by'=>$request->user()?->id]);
            return $expense->load('category');
        });

        ActivityLog::create(['user_id'=>$request->user()?->id,'action'=>'create','module'=>'expenses','description'=>'Created expense '.$expense->title.' ৳'.$expense->amount,'ip_address'=>$request->ip(),'user_agent'=>substr((string) $request->userAgent(),0,1000)]);
        return response()->json(['message'=>'Expense saved successfully.','data'=>$expense], 201);
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        $data = $request->validate([
            'expense_category_id'=>['nullable','exists:expense_categories,id'],
            'expense_date'=>['nullable','date'],
            'amount'=>['required','numeric','min:0.01'],
            'payment_method'=>['nullable','string','max:50'],
            'reference_no'=>['nullable','string','max:120'],
            'title'=>['required','string','max:180'],
            'note'=>['nullable','string'],
        ]);
        $expense->update([
            'expense_category_id'=>$data['expense_category_id'] ?? null,
            'expense_date'=>$data['expense_date'] ?? $expense->expense_date,
            'amount'=>$data['amount'],
            'payment_method'=>$data['payment_method'] ?? 'cash',
            'reference_no'=>$data['reference_no'] ?? null,
            'title'=>$data['title'],
            'note'=>$data['note'] ?? null,
        ]);
        CashbookEntry::where('source','expense')->where('source_id',$expense->id)->update([
            'entry_date'=>$expense->expense_date, 'amount'=>$expense->amount, 'method'=>$expense->payment_method, 'note'=>$expense->title
        ]);
        return response()->json(['message'=>'Expense updated successfully.','data'=>$expense->load('category')]);
    }

    public function destroy(Expense $expense): JsonResponse
    {
        CashbookEntry::where('source','expense')->where('source_id',$expense->id)->delete();
        $expense->delete();
        return response()->json(['message'=>'Expense deleted successfully.']);
    }

}