<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    use HasFactory;

    protected $appends = ['photo_url'];

    protected $fillable = [
        'area_id', 'reference_customer_id', 'name', 'phone', 'alternative_phone', 'address', 'photo_path',
        'opening_due', 'credit_limit', 'customer_type', 'guarantor_name', 'guarantor_phone', 'risk_level',
        'status', 'note', 'total_purchase', 'total_paid', 'total_due', 'last_purchase_at', 'last_payment_at',
    ];

    protected function casts(): array
    {
        return [
            'opening_due' => 'decimal:2',
            'credit_limit' => 'decimal:2',
            'total_purchase' => 'decimal:2',
            'total_paid' => 'decimal:2',
            'total_due' => 'decimal:2',
            'last_purchase_at' => 'datetime',
            'last_payment_at' => 'datetime',
        ];
    }


    public function getPhotoUrlAttribute(): ?string
    {
        return $this->photo_path ? '/media/'.ltrim($this->photo_path, '/') : null;
    }

    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    public function referenceCustomer(): BelongsTo
    {
        return $this->belongsTo(Customer::class, 'reference_customer_id');
    }

    public function documents(): HasMany
    {
        return $this->hasMany(CustomerDocument::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(Sale::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function ledgers(): HasMany
    {
        return $this->hasMany(CustomerLedger::class);
    }
}
