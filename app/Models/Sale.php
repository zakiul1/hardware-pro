<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sale extends Model
{
    use HasFactory;

    protected $fillable = [
        'invoice_no', 'customer_id', 'area_id', 'sale_date', 'subtotal', 'discount', 'transport_cost',
        'labour_cost', 'grand_total', 'paid_amount', 'due_amount', 'profit_amount', 'payment_method',
        'payment_status', 'note', 'created_by',
    ];

    protected function casts(): array
    {
        return [
            'sale_date' => 'date',
            'subtotal' => 'decimal:2', 'discount' => 'decimal:2', 'transport_cost' => 'decimal:2',
            'labour_cost' => 'decimal:2', 'grand_total' => 'decimal:2', 'paid_amount' => 'decimal:2',
            'due_amount' => 'decimal:2', 'profit_amount' => 'decimal:2',
        ];
    }

    public function customer(): BelongsTo { return $this->belongsTo(Customer::class); }
    public function area(): BelongsTo { return $this->belongsTo(Area::class); }
    public function items(): HasMany { return $this->hasMany(SaleItem::class); }
    public function payments(): HasMany { return $this->hasMany(Payment::class); }
    public function returns(): HasMany { return $this->hasMany(SaleReturn::class); }
}

