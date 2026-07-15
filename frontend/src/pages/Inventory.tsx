import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Package, AlertTriangle, Plus, Minus, Check, Edit3, X } from "lucide-react";

interface InventoryItem {
  id: string;
  partName: string;
  partNumber: string;
  category: string;
  stockLevel: number;
  reorderLevel: number;
  unitCost: number;
  location: string;
}

const Inventory: React.FC = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Stock editor inline state
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editingStock, setEditingStock] = useState<number>(0);

  const fetchInventory = async () => {
    try {
      setLoading(true);
      const res = await api.get("/inventory");
      setInventory(res.data);
    } catch (err) {
      console.error("Error fetching inventory:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleStartEdit = (item: InventoryItem) => {
    setEditingItem(item.id);
    setEditingStock(item.stockLevel);
  };

  const handleSaveStock = async (id: string) => {
    try {
      await api.put(`/inventory/${id}/stock`, { stockLevel: editingStock });
      setEditingItem(null);
      fetchInventory();
    } catch (err) {
      console.error("Failed to update inventory stock:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Spare Parts Inventory</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor warehouse spare parts levels, unit costs, storage centers, and trigger alerts on low stock.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground text-sm">
          Loading inventory logs...
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold">
                  <th className="p-4">Part Number</th>
                  <th className="p-4">Part Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Warehouse Location</th>
                  <th className="p-4">Unit Cost</th>
                  <th className="p-4">Reorder Threshold</th>
                  <th className="p-4">Current Stock</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {inventory.map((item) => {
                  const isLow = item.stockLevel < item.reorderLevel;
                  const isEditing = editingItem === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-secondary/20 transition-all">
                      <td className="p-4 font-bold">{item.partNumber}</td>
                      <td className="p-4 font-semibold">{item.partName}</td>
                      <td className="p-4 text-muted-foreground">{item.category}</td>
                      <td className="p-4 text-muted-foreground">{item.location}</td>
                      <td className="p-4 font-semibold">₹{item.unitCost.toLocaleString()}</td>
                      <td className="p-4 font-medium text-center">{item.reorderLevel} units</td>
                      <td className="p-4">
                        {isEditing ? (
                          <div className="flex items-center gap-2 max-w-[120px]">
                            <button
                              onClick={() => setEditingStock(prev => Math.max(0, prev - 1))}
                              className="p-1 border border-border bg-secondary hover:bg-secondary/80 rounded"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <input
                              type="number"
                              value={editingStock}
                              onChange={(e) => setEditingStock(parseInt(e.target.value) || 0)}
                              className="w-12 text-center bg-card border border-border rounded py-0.5 text-xs font-bold focus:outline-none"
                            />
                            <button
                              onClick={() => setEditingStock(prev => prev + 1)}
                              className="p-1 border border-border bg-secondary hover:bg-secondary/80 rounded"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className={`font-black ${isLow ? "text-rose-500 animate-pulse font-extrabold" : "text-foreground"}`}>
                              {item.stockLevel} units
                            </span>
                            {isLow && (
                              <span className="text-[10px] uppercase font-bold text-rose-600 bg-rose-500/10 px-2 py-0.5 rounded flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                <span>Low stock</span>
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleSaveStock(item.id)}
                              className="p-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-all"
                              title="Save Stock"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingItem(null)}
                              className="p-1.5 bg-secondary hover:bg-secondary/80 text-muted-foreground rounded-lg transition-all"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => handleStartEdit(item)}
                            className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-all"
                            title="Edit Stock Level"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
