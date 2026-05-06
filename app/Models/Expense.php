<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['expense_category_id','expense_date','amount','payment_method','reference_no','title','note','created_by'])]
class Expense extends Model
{
    use HasFactory;
    protected function casts(): array { return ['expense_date'=>'date','amount'=>'decimal:2']; }
    public function category(): BelongsTo { return $this->belongsTo(ExpenseCategory::class, 'expense_category_id'); }
}
