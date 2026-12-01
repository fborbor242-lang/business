import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import StatCard from '../../components/ui/StatCard';
import { Droplets } from 'lucide-react';

export default function KoolaidInventoryPage() {
  const { data: rawInventory, isLoading } = useQuery({
    queryKey: queryKeys.koolaid.rawInventory,
    queryFn: () => api.get('/koolaid/raw-inventory').then(r => r.data),
  });

  if (isLoading) return <PageLoader />;

  const totalPackets = rawInventory?.reduce((sum: number, i: { packetsOnHand: number }) => sum + i.packetsOnHand, 0) || 0;

  return (
    <div className="space-y-5">
      <h1 className="page-title">Kool-Aid Raw Inventory</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard label="Total Packets on Hand" value={totalPackets} icon={<Droplets size={20} />} color="cyan" />
      </div>
      <div className="card">
        <div className="card-header"><h3>Inventory by Flavour</h3></div>
        <div className="table-container">
          <table>
            <thead><tr><th>Flavour</th><th>On Hand</th><th>Total Received</th><th>Total Consumed</th><th>% Used</th></tr></thead>
            <tbody>
              {rawInventory?.map((inv: { flavour: { id: string; name: string }; packetsOnHand: number; totalReceived: number; totalConsumed: number }) => {
                const pctUsed = inv.totalReceived > 0 ? ((inv.totalConsumed / inv.totalReceived) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={inv.flavour.id}>
                    <td className="font-medium">{inv.flavour.name}</td>
                    <td className="font-bold text-brand-600">{inv.packetsOnHand}</td>
                    <td>{inv.totalReceived}</td>
                    <td>{inv.totalConsumed}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-2 max-w-24">
                          <div className="bg-brand-500 rounded-full h-2" style={{ width: `${pctUsed}%` }} />
                        </div>
                        <span className="text-xs text-slate-500">{pctUsed}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rawInventory?.length && <tr><td colSpan={5} className="text-center py-8 text-slate-400">No raw inventory recorded</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
