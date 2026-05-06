import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Boxes, PackagePlus, Plus, Printer, Search, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { api, openApiHtml } from '../services/api.js';
import QuickCreate from '../components/QuickCreate.jsx';
import Pagination from '../components/Pagination.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import MasterDataManager from '../components/MasterDataManager.jsx';

const emptyProduct = {
    name: '', sku: '', barcode: '', category_id: '', brand_id: '', unit_id: '', supplier_id: '',
    purchase_price: '', selling_price: '', wholesale_price: '', stock_qty: '', min_stock_qty: '',
    status: 'active', description: '',
};

const emptyMaster = { name: '', short_name: '', country: '', phone: '', email: '', address: '', opening_due: 0 };

export default function Products() {
    const [products, setProducts] = useState([]);
    const [meta, setMeta] = useState({ total: 0, current_page: 1, last_page: 1 });
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [categories, setCategories] = useState([]);
    const [brands, setBrands] = useState([]);
    const [units, setUnits] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [stockFilter, setStockFilter] = useState('all');
    const [productForm, setProductForm] = useState(emptyProduct);
    const [movement, setMovement] = useState({ product_id: '', type: 'in', quantity: '', unit_cost: '', reason: '', reference_no: '' });
    const [quickForm, setQuickForm] = useState(emptyMaster);
    const [quickType, setQuickType] = useState('category');

    const lowStockCount = useMemo(() => products.filter((p) => Number(p.stock_qty) <= Number(p.min_stock_qty)).length, [products]);

    async function loadAll() {
        setLoading(true);
        try {
            const query = new URLSearchParams({ search, page, per_page: perPage, ...(stockFilter === 'low' ? { stock_status: 'low' } : {}) }).toString();
            const [productRes, categoryRes, brandRes, unitRes, supplierRes] = await Promise.all([
                api(`/api/products?${query}`),
                api('/api/categories'),
                api('/api/brands'),
                api('/api/units'),
                api('/api/suppliers'),
            ]);
            setProducts(productRes.data || []);
            setMeta(productRes.meta || productRes || { total: productRes.total || 0 });
            setCategories(categoryRes.data || []);
            setBrands(brandRes.data || []);
            setUnits(unitRes.data || []);
            setSuppliers(supplierRes.data || []);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadAll();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stockFilter, page, perPage]);

    async function printLabel(product) {
        try {
            await openApiHtml(`/api/products/${product.id}/label`);
        } catch (error) {
            toast.error(error.message);
        }
    }

    async function saveProduct(event) {
        event.preventDefault();
        try {
            await api(productForm.id ? `/api/products/${productForm.id}` : '/api/products', { method: productForm.id ? 'PUT' : 'POST', body: JSON.stringify(productForm) });
            toast.success(productForm.id ? 'Product updated successfully' : 'Product created successfully');
            setProductForm(emptyProduct);
            loadAll();
        } catch (error) {
            toast.error(error.message);
        }
    }

    async function saveQuick(event) {
        event.preventDefault();
        const endpoint = { category: 'categories', brand: 'brands', unit: 'units', supplier: 'suppliers' }[quickType];
        const payload = quickType === 'unit'
            ? { name: quickForm.name, short_name: quickForm.short_name, allow_decimal: true, is_active: true }
            : quickType === 'brand'
                ? { name: quickForm.name, country: quickForm.country, is_active: true }
                : quickType === 'supplier'
                    ? { name: quickForm.name, phone: quickForm.phone, email: quickForm.email, address: quickForm.address, opening_due: quickForm.opening_due || 0, is_active: true }
                    : { name: quickForm.name, is_active: true };

        try {
            await api(`/api/${endpoint}`, { method: 'POST', body: JSON.stringify(payload) });
            toast.success(`${quickType} created successfully`);
            setQuickForm(emptyMaster);
            loadAll();
        } catch (error) {
            toast.error(error.message);
        }
    }

    async function moveStock(event) {
        event.preventDefault();
        if (!movement.product_id) return toast.error('Select a product first');
        try {
            const endpoint = movement.type === 'in' ? 'stock-in' : 'stock-out';
            await api(`/api/products/${movement.product_id}/${endpoint}`, { method: 'POST', body: JSON.stringify(movement) });
            toast.success(movement.type === 'in' ? 'Stock added' : 'Stock removed');
            setMovement({ product_id: '', type: 'in', quantity: '', unit_cost: '', reason: '', reference_no: '' });
            loadAll();
        } catch (error) {
            toast.error(error.message);
        }
    }

    return (
        <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 rounded-[2rem] bg-gradient-to-r from-zinc-950 via-stone-900 to-amber-900 p-6 text-white shadow-2xl md:flex-row md:items-end">
                <div>
                    <p className="text-sm font-bold uppercase tracking-widest text-amber-200">Inventory Module</p>
                    <h1 className="mt-2 text-3xl font-black">Products & Stock Management</h1>
                    <p className="mt-2 text-slate-300">Manage category, brand, unit, supplier, product and stock movement in one organized workspace.</p>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                    <StatMini label="Products" value={meta.total || products.length} icon={Boxes} />
                    <StatMini label="Low Stock" value={lowStockCount} icon={AlertTriangle} />
                    <StatMini label="Suppliers" value={suppliers.length} icon={Truck} />
                </div>
            </div>

            <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(420px,420px)]">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <h2 className="text-xl font-black">Product List</h2>
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <label className="flex items-center gap-2 rounded-2xl bg-slate-100 px-3 py-2 dark:bg-slate-800">
                                <Search className="h-4 w-4 text-slate-500" />
                                <input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (page !== 1 ? setPage(1) : loadAll())} placeholder="Search name, SKU, barcode" className="bg-transparent text-sm outline-none" />
                            </label>
                            <select value={stockFilter} onChange={(e) => { setStockFilter(e.target.value); setPage(1); }} className="rounded-2xl bg-slate-100 px-3 py-2 text-sm outline-none dark:bg-slate-800">
                                <option value="all">All stock</option>
                                <option value="low">Low stock only</option>
                            </select>
                            <button onClick={loadAll} className="rounded-2xl bg-amber-600 px-4 py-2 text-sm font-bold text-white">Search</button>
                        </div>
                    </div>

                    <div className="table-wrap">
                        <table className="data-table">
                            <thead className="text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="px-3 py-3">Product</th>
                                    <th className="px-3 py-3">Category</th>
                                    <th className="px-3 py-3">Stock</th>
                                    <th className="px-3 py-3">Buy</th>
                                    <th className="px-3 py-3">Sell</th>
                                    <th className="px-3 py-3">Status</th>
                                    <th className="px-3 py-3">Label</th><th className="px-3 py-3">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {loading ? (
                                    <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500">Loading...</td></tr>
                                ) : products.length === 0 ? (
                                    <tr><td colSpan="8" className="px-3 py-8 text-center text-slate-500">No products found.</td></tr>
                                ) : products.map((product) => {
                                    const low = Number(product.stock_qty) <= Number(product.min_stock_qty);
                                    return (
                                        <tr key={product.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <td className="px-3 py-4">
                                                <p className="font-bold">{product.name}</p>
                                                <p className="text-xs text-slate-500">SKU: {product.sku}</p>
                                            </td>
                                            <td className="px-3 py-4">{product.category?.name}</td>
                                            <td className="px-3 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${low ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'}`}>
                                                    {Number(product.stock_qty).toFixed(2)} {product.unit?.short_name}
                                                </span>
                                            </td>
                                            <td className="px-3 py-4">৳ {Number(product.purchase_price).toFixed(2)}</td>
                                            <td className="px-3 py-4">৳ {Number(product.selling_price).toFixed(2)}</td>
                                            <td className="px-3 py-4"><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700 dark:bg-stone-500/10 dark:text-stone-300">{product.status}</span></td>
                                            <td className="px-3 py-4"><button type="button" onClick={() => printLabel(product)} className="inline-flex items-center gap-1 rounded-xl bg-stone-900 px-3 py-2 text-xs font-black text-white transition hover:bg-amber-600 dark:bg-white dark:text-stone-950 dark:hover:bg-amber-300"><Printer className="h-3.5 w-3.5" /> Print</button></td><td className="px-3 py-4"><button type="button" onClick={() => setProductForm({ ...product, category_id: product.category_id || product.category?.id || '', brand_id: product.brand_id || product.brand?.id || '', unit_id: product.unit_id || product.unit?.id || '', supplier_id: product.supplier_id || product.supplier?.id || '' })} className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-800">Edit</button></td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    <Pagination meta={meta} page={page} perPage={perPage} label="products" onPageChange={setPage} onPerPageChange={(value) => { setPerPage(value); setPage(1); }} />
                </motion.div>

                <div className="space-y-6">
                    <Panel title={productForm.id ? "Edit Product" : "Add Product"} icon={Plus} className={productForm.id ? "mobile-edit-sheet" : ""}>
                        <form onSubmit={saveProduct} className="grid gap-3">
                            <Input label="Product Name" value={productForm.name} onChange={(v) => setProductForm({ ...productForm, name: v })} required />
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Input label="SKU" value={productForm.sku} onChange={(v) => setProductForm({ ...productForm, sku: v })} required />
                                <Input label="Barcode" value={productForm.barcode} onChange={(v) => setProductForm({ ...productForm, barcode: v })} />
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Select label="Category" value={productForm.category_id} onChange={(v) => setProductForm({ ...productForm, category_id: v })} options={categories} required quick={<QuickCreate label="Category" endpoint="/api/categories" onCreated={loadAll} />} />
                                <Select label="Unit" value={productForm.unit_id} onChange={(v) => setProductForm({ ...productForm, unit_id: v })} options={units} required optionLabel="short_name" quick={<QuickCreate label="Unit" endpoint="/api/units" fields={['name','short_name']} payloadBuilder={(f)=>({name:f.name, short_name:f.short_name, allow_decimal:true, is_active:true})} onCreated={loadAll} />} />
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Select label="Brand" value={productForm.brand_id} onChange={(v) => setProductForm({ ...productForm, brand_id: v })} options={brands} quick={<QuickCreate label="Brand" endpoint="/api/brands" fields={['name','country']} payloadBuilder={(f)=>({name:f.name, country:f.country, is_active:true})} onCreated={loadAll} />} />
                                <Select label="Supplier" value={productForm.supplier_id} onChange={(v) => setProductForm({ ...productForm, supplier_id: v })} options={suppliers} endpoint="/api/suppliers" quick={<QuickCreate label="Supplier" endpoint="/api/suppliers" fields={['name','phone','email','address']} payloadBuilder={(f)=>({name:f.name, phone:f.phone, email:f.email, address:f.address, opening_due:0, is_active:true})} onCreated={loadAll} />} />
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Input label="Purchase Price" type="number" value={productForm.purchase_price} onChange={(v) => setProductForm({ ...productForm, purchase_price: v })} required />
                                <Input label="Selling Price" type="number" value={productForm.selling_price} onChange={(v) => setProductForm({ ...productForm, selling_price: v })} required />
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 2xl:grid-cols-1">
                                <Input label="Wholesale" type="number" value={productForm.wholesale_price} onChange={(v) => setProductForm({ ...productForm, wholesale_price: v })} />
                                <Input label="Opening Stock" type="number" value={productForm.stock_qty} onChange={(v) => setProductForm({ ...productForm, stock_qty: v })} required />
                                <Input label="Min Alert" type="number" value={productForm.min_stock_qty} onChange={(v) => setProductForm({ ...productForm, min_stock_qty: v })} required />
                            </div>
                            <button className="rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 font-black text-white shadow-lg">{productForm.id ? 'Update Product' : 'Save Product'}</button>{productForm.id && <button type="button" onClick={()=>setProductForm(emptyProduct)} className="rounded-2xl bg-slate-200 px-4 py-3 font-black dark:bg-slate-800">Cancel Edit</button>}
                        </form>
                    </Panel>

                    <Panel title="Stock In / Stock Out" icon={PackagePlus}>
                        <form onSubmit={moveStock} className="grid gap-3">
                            <Select label="Product" value={movement.product_id} onChange={(v, selectedProduct) => { if (selectedProduct && !products.some(p => String(p.id) === String(selectedProduct.id))) setProducts((old) => [selectedProduct, ...old]); setMovement({ ...movement, product_id: v }); }} options={products} endpoint="/api/products" required />
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Select label="Type" value={movement.type} onChange={(v) => setMovement({ ...movement, type: v })} options={[{ id: 'in', name: 'Stock In' }, { id: 'out', name: 'Stock Out' }]} required />
                                <Input label="Quantity" type="number" value={movement.quantity} onChange={(v) => setMovement({ ...movement, quantity: v })} required />
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-1">
                                <Input label="Unit Cost" type="number" value={movement.unit_cost} onChange={(v) => setMovement({ ...movement, unit_cost: v })} />
                                <Input label="Reference No" value={movement.reference_no} onChange={(v) => setMovement({ ...movement, reference_no: v })} />
                            </div>
                            <Input label="Reason" value={movement.reason} onChange={(v) => setMovement({ ...movement, reason: v })} />
                            <button className="rounded-2xl bg-slate-950 px-4 py-3 font-black text-white shadow-lg dark:bg-white dark:text-slate-950">Update Stock</button>
                        </form>
                    </Panel>

                    <Panel title="Quick Create Master Data" icon={Plus}>
                        <form onSubmit={saveQuick} className="grid gap-3">
                            <Select label="Create Type" value={quickType} onChange={setQuickType} options={[{ id: 'category', name: 'Category' }, { id: 'brand', name: 'Brand' }, { id: 'unit', name: 'Unit' }, { id: 'supplier', name: 'Supplier' }]} required />
                            <Input label="Name" value={quickForm.name} onChange={(v) => setQuickForm({ ...quickForm, name: v })} required />
                            {quickType === 'unit' && <Input label="Short Name" value={quickForm.short_name} onChange={(v) => setQuickForm({ ...quickForm, short_name: v })} required />}
                            {quickType === 'brand' && <Input label="Country" value={quickForm.country} onChange={(v) => setQuickForm({ ...quickForm, country: v })} />}
                            {quickType === 'supplier' && <>
                                <Input label="Phone" value={quickForm.phone} onChange={(v) => setQuickForm({ ...quickForm, phone: v })} />
                                <Input label="Email" value={quickForm.email} onChange={(v) => setQuickForm({ ...quickForm, email: v })} />
                                <Input label="Address" value={quickForm.address} onChange={(v) => setQuickForm({ ...quickForm, address: v })} />
                            </>}
                            <button className="rounded-2xl bg-emerald-600 px-4 py-3 font-black text-white shadow-lg">Create</button>
                        </form>
                    </Panel>
                </div>
            </div>

            <MasterDataManager title="Manage Category, Brand, Unit & Supplier" onChanged={loadAll} groups={[
                { key:'categories', label:'Categories', endpoint:'/api/categories', items: categories },
                { key:'brands', label:'Brands', endpoint:'/api/brands', items: brands },
                { key:'units', label:'Units', endpoint:'/api/units', items: units },
                { key:'suppliers', label:'Suppliers', endpoint:'/api/suppliers', items: suppliers },
            ]} />
        </section>
    );
}

function StatMini({ label, value, icon: Icon }) {
    return <div className="rounded-2xl bg-white/10 p-4 backdrop-blur"><Icon className="mx-auto mb-2 h-5 w-5" /><p className="text-2xl font-black">{value}</p><p className="text-xs text-amber-100">{label}</p></div>;
}

function Panel({ title, icon: Icon, children, className = "" }) {
    return <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className={`min-w-0 rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 ${className}`}><h2 className="mb-4 flex items-center gap-2 text-xl font-black"><Icon className="h-5 w-5 text-amber-500" /> {title}</h2>{children}</motion.div>;
}

function Input({ label, value, onChange, type = 'text', required = false }) {
    return <label className="grid gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300"><span>{label}</span><input type={type} step={type === 'number' ? 'any' : undefined} inputMode={type === 'number' ? 'decimal' : undefined} value={value} onChange={(e) => onChange(e.target.value)} required={required} className="w-full min-w-0 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-amber-400 dark:border-slate-700 dark:bg-slate-950 dark:text-white" /></label>;
}

function Select({ label, value, onChange, options, required = false, optionLabel = 'name', quick = null, endpoint = '' }) {
    return <label className="grid min-w-0 gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300"><span>{label}</span><div className="flex min-w-0 gap-2"><SearchableSelect className="min-w-0 flex-1" value={value} onChange={onChange} options={options} endpoint={endpoint} required={required} placeholder="Select" searchPlaceholder={`Search ${label.toLowerCase()}`} getLabel={(option)=>option.name} getSubLabel={(option)=>optionLabel !== 'name' && option[optionLabel] ? option[optionLabel] : (option.sku || option.phone || '')} />{quick}</div></label>;
}
