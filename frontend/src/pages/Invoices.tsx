import React, { useEffect, useState } from "react";
import api from "../services/api";
import { FileText, CheckCircle, Clock, AlertTriangle, IndianRupee } from "lucide-react";

interface Invoice {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  status: string;
  issuedDate: string;
  dueDate: string;
  paidDate: string | null;
}

const Invoices: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  // Financial summary aggregations
  const [totals, setTotals] = useState({
    paid: 0,
    pending: 0,
    overdue: 0,
  });

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        setLoading(true);
        const res = await api.get("/invoices");
        setInvoices(res.data);

        // Calculate totals
        const calculated = res.data.reduce(
          (acc: any, curr: Invoice) => {
            if (curr.status === "Paid") {
              acc.paid += curr.amount;
            } else if (curr.status === "Pending") {
              acc.pending += curr.amount;
            } else if (curr.status === "Overdue") {
              acc.overdue += curr.amount;
            }
            return acc;
          },
          { paid: 0, pending: 0, overdue: 0 }
        );
        setTotals(calculated);
      } catch (err) {
        console.error("Error fetching invoices:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchInvoices();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Financial Billing Ledgers</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor customer service invoices, outstanding payment values, and overdue accounts.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-card border border-border p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider">Total Invoiced Paid</span>
            <h3 className="text-2xl font-black">₹{totals.paid.toLocaleString()}</h3>
            <p className="text-[10px] text-muted-foreground">Successfully collected revenue</p>
          </div>
          <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-blue-500 uppercase tracking-wider">Total Pending Bills</span>
            <h3 className="text-2xl font-black">₹{totals.pending.toLocaleString()}</h3>
            <p className="text-[10px] text-muted-foreground">Awaiting payment terms</p>
          </div>
          <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-card border border-border p-6 rounded-2xl flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-rose-500 uppercase tracking-wider">Overdue Balance</span>
            <h3 className="text-2xl font-black">₹{totals.overdue.toLocaleString()}</h3>
            <p className="text-[10px] text-muted-foreground">Overdue by more than 30 days</p>
          </div>
          <div className="p-3 bg-rose-500/10 text-rose-500 rounded-xl">
            <AlertTriangle className="w-5 h-5 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="py-20 text-center text-muted-foreground text-sm">
          Loading billing database...
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold">
                  <th className="p-4">Invoice Number</th>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Billing Amount</th>
                  <th className="p-4">Payment Status</th>
                  <th className="p-4">Issued Date</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Settled Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-secondary/20 transition-all">
                    <td className="p-4 font-bold">{inv.invoiceNumber}</td>
                    <td className="p-4 font-semibold">{inv.customerName}</td>
                    <td className="p-4 font-extrabold text-foreground">₹{inv.amount.toLocaleString()}</td>
                    <td className="p-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1 ${
                          inv.status === "Paid"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : inv.status === "Overdue"
                            ? "bg-rose-500/10 text-rose-500"
                            : "bg-blue-500/10 text-blue-500"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">{new Date(inv.issuedDate).toLocaleDateString()}</td>
                    <td className="p-4 text-muted-foreground">{new Date(inv.dueDate).toLocaleDateString()}</td>
                    <td className="p-4 text-muted-foreground">
                      {inv.paidDate ? new Date(inv.paidDate).toLocaleDateString() : "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
