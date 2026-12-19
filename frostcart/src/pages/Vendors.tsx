import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Truck, MapPin, Star, PackageCheck, Plus, CheckCircle2 } from 'lucide-react';
import { api, useStore } from '../data/store';
import { consolidate, DEMO_VENDORS, inr, isOpen, progress } from '../lib/rewards';
import { Badge, Button, Card } from '../components/ui';

export default function Vendors() {
  const s = useStore();
  const me = s.users.find(u => u.id === s.currentUserId);
  const myOpenHosted = s.groups.filter(g => g.hostId === me?.id && g.status === 'open');
  const myOpenMember = s.groups.filter(g => me && g.memberIds.includes(me.id) && isOpen(g));

  const [tab, setTab] = useState<'shops' | 'dashboard'>(me?.role === 'vendor' ? 'dashboard' : 'shops');
  const [selectedGroupId, setSelectedGroupId] = useState<string>(myOpenHosted[0]?.id ?? myOpenMember[0]?.id ?? '');
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [msg, setMsg] = useState<string | null>(null);

  const vendorOrders = s.groups.filter(g => g.vendorId || g.status === 'closed' || g.status === 'placed');

  const handleAssign = (vendorId: string) => {
    if (!selectedGroupId) { setMsg('Select one of your hosted open groups first.'); return; }
    const err = api.assignVendor(selectedGroupId, vendorId, fulfillment);
    setMsg(err ?? 'Local vendor assigned to your group!');
  };

  const handleAddBulkProduct = (name: string, groupPrice: number, minBulkQty: number) => {
    const gid = selectedGroupId || myOpenMember[0]?.id;
    if (!gid) { setMsg('Join or create an open group to add vendor deals.'); return; }
    const err = api.addItem(gid, { name, qty: minBulkQty, price: groupPrice });
    setMsg(err ?? `Added ${minBulkQty}x ${name} to group cart!`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Local Shops & Vendor Hub</h1>
          <p className="text-sm text-slate-600">Partner kiranas, bulk deals, and consolidated vendor fulfillment.</p>
        </div>
        <div className="flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setTab('shops')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === 'shops' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Local Shops
          </button>
          <button
            onClick={() => setTab('dashboard')}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === 'dashboard' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Vendor Order Dashboard
          </button>
        </div>
      </div>

      {msg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{msg}</span>
          <button onClick={() => setMsg(null)} className="text-xs font-semibold underline">Dismiss</button>
        </div>
      )}

      {tab === 'shops' ? (
        <>
          {(myOpenHosted.length > 0 || myOpenMember.length > 0) && (
            <Card className="flex flex-wrap items-center gap-4 bg-slate-50/70">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Target Open Group</label>
                <select
                  value={selectedGroupId}
                  onChange={e => setSelectedGroupId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Select a group --</option>
                  {myOpenMember.map(g => (
                    <option key={g.id} value={g.id}>
                      {g.name} {g.hostId === me?.id ? '(Host)' : '(Member)'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Fulfillment</label>
                <div className="mt-1 flex gap-2">
                  {(['pickup', 'delivery'] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFulfillment(f)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold capitalize ${fulfillment === f ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-600'}`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          )}

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {DEMO_VENDORS.map(v => (
              <Card key={v.id} className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="flex items-center gap-2 font-bold text-slate-900">
                        <Store className="h-4 w-4 text-emerald-600" /> {v.name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5" /> {v.area}
                      </p>
                    </div>
                    <Badge tone="mint">
                      <Star className="mr-1 inline h-3 w-3" /> {v.rating}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="amber">{v.dealBadge}</Badge>
                    <Badge tone="gray">Min {inr(v.minOrder)}</Badge>
                    {v.fulfillment.map(f => (
                      <Badge key={f} tone="ice">
                        {f === 'delivery' ? <Truck className="mr-1 inline h-3 w-3" /> : <PackageCheck className="mr-1 inline h-3 w-3" />}
                        {f}
                      </Badge>
                    ))}
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Group Bulk Deals</p>
                    {v.products.map(p => (
                      <div key={p.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">{p.name}</p>
                          <p className="text-slate-500">
                            <span className="line-through">{inr(p.price)}</span>{' '}
                            <span className="font-bold text-emerald-700">{inr(p.groupPrice)}</span> · Min {p.minBulkQty}x
                          </p>
                        </div>
                        <button
                          onClick={() => handleAddBulkProduct(p.name, p.groupPrice, p.minBulkQty)}
                          className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 font-semibold text-emerald-700 shadow-sm ring-1 ring-slate-200 hover:bg-emerald-50"
                        >
                          <Plus className="h-3 w-3" /> Add {p.minBulkQty}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  variant="outline"
                  onClick={() => handleAssign(v.id)}
                  disabled={!myOpenHosted.some(g => g.id === selectedGroupId)}
                  className="w-full"
                >
                  <CheckCircle2 className="h-4 w-4" /> Assign to Hosted Group
                </Button>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Consolidated Group Orders for Vendors</h2>
          {vendorOrders.length === 0 ? (
            <Card className="text-center text-sm text-slate-500 py-10">
              No closed or vendor-assigned group orders yet.
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {vendorOrders.map(g => {
                const vendor = DEMO_VENDORS.find(v => v.id === g.vendorId);
                const list = consolidate(g);
                const p = progress(g);
                return (
                  <Card key={g.id} className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <Link to={`/app/groups/${g.id}`} className="font-bold text-slate-900 hover:text-emerald-700">
                          {g.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {vendor ? `${vendor.name} (${g.fulfillment ?? 'pickup'})` : 'Unassigned (Ready for local/platform fulfillment)'}
                        </p>
                      </div>
                      <Badge tone={g.status === 'placed' ? 'mint' : 'amber'}>{g.status}</Badge>
                    </div>
                    <div className="flex gap-4 text-xs text-slate-600">
                      <span>{g.memberIds.length} members</span>
                      <span>{list.length} unique items</span>
                      <span className="font-semibold text-slate-900">Payable: {inr(p.payable)}</span>
                    </div>
                    <div className="max-h-36 overflow-y-auto rounded-lg bg-slate-50 p-2.5 text-xs space-y-1">
                      {list.map(item => (
                        <div key={item.name} className="flex justify-between">
                          <span className="text-slate-700">{item.name} × {item.qty}</span>
                          <span className="font-medium text-slate-900">{inr(item.total)}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
