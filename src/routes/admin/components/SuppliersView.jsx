import { useCallback, useEffect, useState } from 'react';
import { Plus, Truck, FileText, CreditCard, PackagePlus, AlertCircle } from 'lucide-react';
import { suppliersApi } from '../../../api/suppliers.api';
import { inventoryApi } from '../../../api/inventory.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';

const METHODS = ['CASH', 'UPI', 'BANK', 'CARD'];

export default function SuppliersView() {
  const [data, setData] = useState({ suppliers: [], totalBalanceDue: 0 });
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Supplier Modal
  const [supModal, setSupModal] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', phone: '', gstin: '', address: '' });
  const [savingSup, setSavingSup] = useState(false);

  // Record Purchase Modal
  const [purchaseSupplier, setPurchaseSupplier] = useState(null);
  const [purchaseForm, setPurchaseForm] = useState({
    invoiceNo: '',
    totalAmount: '',
    paidAmount: '0',
    paymentMethod: 'BANK',
    inventoryItemId: '',
    restockQty: '',
    notes: '',
  });
  const [savingPurchase, setSavingPurchase] = useState(false);

  // Record Payment Modal
  const [paySupplier, setPaySupplier] = useState(null);
  const [payForm, setPayForm] = useState({ amount: '', paymentMethod: 'UPI', referenceNo: '', notes: '' });
  const [savingPay, setSavingPay] = useState(false);

  // Ledger Modal
  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [supRes, invRes] = await Promise.all([
        suppliersApi.list(),
        inventoryApi.getInventory().catch(() => ({ items: [] })),
      ]);
      setData(supRes);
      setInventoryItems(invRes.items || invRes || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load suppliers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    setSavingSup(true);
    try {
      await suppliersApi.create({
        name: supForm.name.trim(),
        phone: supForm.phone.trim() || undefined,
        gstin: supForm.gstin.trim() || undefined,
        address: supForm.address.trim() || undefined,
      });
      setSupModal(false);
      setSupForm({ name: '', phone: '', gstin: '', address: '' });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create supplier');
    } finally {
      setSavingSup(false);
    }
  };

  const handleRecordPurchase = async (e) => {
    e.preventDefault();
    if (!purchaseSupplier) return;
    setSavingPurchase(true);
    try {
      await suppliersApi.recordPurchase(purchaseSupplier.id, {
        invoiceNo: purchaseForm.invoiceNo.trim() || undefined,
        totalAmount: Number(purchaseForm.totalAmount),
        paidAmount: Number(purchaseForm.paidAmount || 0),
        paymentMethod: purchaseForm.paymentMethod,
        inventoryItemId: purchaseForm.inventoryItemId || undefined,
        restockQty: purchaseForm.restockQty ? Number(purchaseForm.restockQty) : undefined,
        notes: purchaseForm.notes.trim() || undefined,
      });
      setPurchaseSupplier(null);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record purchase');
    } finally {
      setSavingPurchase(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!paySupplier) return;
    setSavingPay(true);
    try {
      await suppliersApi.recordPayment(paySupplier.id, {
        amount: Number(payForm.amount),
        paymentMethod: payForm.paymentMethod,
        referenceNo: payForm.referenceNo.trim() || undefined,
        notes: payForm.notes.trim() || undefined,
      });
      setPaySupplier(null);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record payment');
    } finally {
      setSavingPay(false);
    }
  };

  const openLedger = async (supplier) => {
    setError('');
    try {
      const res = await suppliersApi.getLedger(supplier.id);
      setLedgerData(res);
      setLedgerOpen(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load supplier ledger');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Truck className="h-5 w-5 text-brand" />
            Suppliers &amp; Unpaid Bills
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Total Payable Balance: <strong className="text-rose-600">₹{Number(data.totalBalanceDue || 0).toFixed(2)}</strong>
          </p>
        </div>

        <Button onClick={() => setSupModal(true)}>
          <Plus className="h-4 w-4" />
          Add Supplier
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          Loading suppliers...
        </div>
      ) : data.suppliers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          No suppliers added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{sup.name}</h3>
                  <p className="text-xs text-slate-500">
                    {sup.phone || 'No phone'} {sup.gstin ? `· GSTIN: ${sup.gstin}` : ''}
                  </p>
                </div>
                <Badge tone={Number(sup.balanceDue) > 0 ? 'danger' : 'success'}>
                  Due: ₹{Number(sup.balanceDue || 0).toFixed(2)}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setPurchaseSupplier(sup);
                    setPurchaseForm({
                      invoiceNo: '',
                      totalAmount: '',
                      paidAmount: '0',
                      paymentMethod: 'BANK',
                      inventoryItemId: '',
                      restockQty: '',
                      notes: '',
                    });
                  }}
                >
                  <PackagePlus className="h-3.5 w-3.5" />
                  Record Purchase
                </Button>

                {Number(sup.balanceDue) > 0 && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setPaySupplier(sup);
                      setPayForm({
                        amount: String(sup.balanceDue),
                        paymentMethod: 'UPI',
                        referenceNo: '',
                        notes: '',
                      });
                    }}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    Pay Due
                  </Button>
                )}

                <Button size="sm" variant="secondary" onClick={() => openLedger(sup)}>
                  <FileText className="h-3.5 w-3.5" />
                  Ledger
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Supplier Modal */}
      <Modal open={supModal} onClose={() => setSupModal(false)} title="Add Supplier">
        <form onSubmit={handleCreateSupplier} className="space-y-3">
          <Input
            label="Supplier Name *"
            required
            value={supForm.name}
            onChange={(e) => setSupForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Metro Wholesale"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Phone"
              value={supForm.phone}
              onChange={(e) => setSupForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <Input
              label="GSTIN"
              value={supForm.gstin}
              onChange={(e) => setSupForm((f) => ({ ...f, gstin: e.target.value }))}
            />
          </div>
          <Input
            label="Address"
            value={supForm.address}
            onChange={(e) => setSupForm((f) => ({ ...f, address: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSupModal(false)}>Cancel</Button>
            <Button type="submit" disabled={savingSup}>{savingSup ? 'Saving...' : 'Save Supplier'}</Button>
          </div>
        </form>
      </Modal>

      {/* Record Purchase Modal */}
      <Modal
        open={Boolean(purchaseSupplier)}
        onClose={() => setPurchaseSupplier(null)}
        title={`Record Purchase · ${purchaseSupplier?.name || ''}`}
      >
        <form onSubmit={handleRecordPurchase} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Invoice No"
              value={purchaseForm.invoiceNo}
              onChange={(e) => setPurchaseForm((f) => ({ ...f, invoiceNo: e.target.value }))}
              placeholder="INV-101"
            />
            <Input
              label="Total Amount (₹) *"
              type="number"
              min="1"
              step="0.01"
              required
              value={purchaseForm.totalAmount}
              onChange={(e) => setPurchaseForm((f) => ({ ...f, totalAmount: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Paid Now (₹)"
              type="number"
              min="0"
              step="0.01"
              value={purchaseForm.paidAmount}
              onChange={(e) => setPurchaseForm((f) => ({ ...f, paidAmount: e.target.value }))}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={purchaseForm.paymentMethod}
                onChange={(e) => setPurchaseForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          {inventoryItems.length > 0 && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Restock Inventory (Optional)
                </label>
                <select
                  value={purchaseForm.inventoryItemId}
                  onChange={(e) => setPurchaseForm((f) => ({ ...f, inventoryItemId: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  <option value="">None</option>
                  {inventoryItems.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name} ({it.unit})
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Restock Qty"
                type="number"
                min="0"
                step="0.01"
                disabled={!purchaseForm.inventoryItemId}
                value={purchaseForm.restockQty}
                onChange={(e) => setPurchaseForm((f) => ({ ...f, restockQty: e.target.value }))}
              />
            </div>
          )}

          <Input
            label="Notes"
            value={purchaseForm.notes}
            onChange={(e) => setPurchaseForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPurchaseSupplier(null)}>Cancel</Button>
            <Button type="submit" disabled={savingPurchase}>
              {savingPurchase ? 'Saving...' : 'Save Purchase'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(paySupplier)}
        onClose={() => setPaySupplier(null)}
        title={`Pay Supplier · ${paySupplier?.name || ''}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount (₹) *"
              type="number"
              min="1"
              step="0.01"
              required
              value={payForm.amount}
              onChange={(e) => setPayForm((f) => ({ ...f, amount: e.target.value }))}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Method
              </label>
              <select
                value={payForm.paymentMethod}
                onChange={(e) => setPayForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
          <Input
            label="Reference / UTR No"
            value={payForm.referenceNo}
            onChange={(e) => setPayForm((f) => ({ ...f, referenceNo: e.target.value }))}
          />
          <Input
            label="Notes"
            value={payForm.notes}
            onChange={(e) => setPayForm((f) => ({ ...f, notes: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPaySupplier(null)}>Cancel</Button>
            <Button type="submit" disabled={savingPay}>
              {savingPay ? 'Recording...' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Ledger Modal */}
      <Modal
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        title={`Supplier Ledger · ${ledgerData?.name || ''}`}
        maxWidth="max-w-2xl"
      >
        {ledgerData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-sm">
              <span>Current Balance Due</span>
              <strong className="text-rose-600">₹{Number(ledgerData.balanceDue || 0).toFixed(2)}</strong>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Purchases ({ledgerData.purchases?.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {(ledgerData.purchases || []).map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
                    <span>
                      {p.invoiceNo || 'Purchase'} · {new Date(p.purchaseDate || p.createdAt).toLocaleDateString()}
                    </span>
                    <span className="font-semibold">
                      Total ₹{Number(p.totalAmount).toFixed(2)} (Paid ₹{Number(p.paidAmount).toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Payments ({ledgerData.payments?.length || 0})
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {(ledgerData.payments || []).map((pay) => (
                  <div key={pay.id} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5">
                    <span>
                      {pay.paymentMethod} {pay.referenceNo ? `(${pay.referenceNo})` : ''} · {new Date(pay.paidAt).toLocaleDateString()}
                    </span>
                    <span className="font-semibold text-emerald-600">₹{Number(pay.amount).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
