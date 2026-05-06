<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['entry_date','type','source','source_id','amount','method','note','created_by'])]
class CashbookEntry extends Model
{
    use HasFactory;
    protected function casts(): array { return ['entry_date'=>'date','amount'=>'decimal:2']; }
}
