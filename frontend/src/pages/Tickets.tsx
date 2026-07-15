import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../services/api";
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Calendar,
  IndianRupee,
  FileSpreadsheet,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
} from "lucide-react";

interface Technician {
  id: string;
  name: string;
}

interface WorkOrder {
  id: string;
  customerName: string;
  location: string;
  issueType: string;
  priority: string;
  status: string;
  assignedTechnicianId: string;
  assignedTechnician: Technician;
  createdDate: string;
  dueDate: string;
  completedDate: string | null;
  resolutionTimeHours: number | null;
  estimatedCostInr: number;
}

const Tickets: React.FC = () => {
  const [searchParams] = useSearchParams();
  const searchParamQuery = searchParams.get("search") || "";

  const [tickets, setTickets] = useState<WorkOrder[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [techFilter, setTechFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState(searchParamQuery);
  const [locationFilter, setLocationFilter] = useState("");

  // Edit ticket modal state
  const [editingTicket, setEditingTicket] = useState<WorkOrder | null>(null);
  const [newStatus, setNewStatus] = useState("");
  const [newCost, setNewCost] = useState("");
  const [newResTime, setNewResTime] = useState("");
  const [newCompletedDate, setNewCompletedDate] = useState("");

  // New ticket modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    id: "",
    customerName: "",
    location: "",
    issueType: "Maintenance Check",
    priority: "Medium",
    assignedTechnicianId: "",
    dueDate: "",
    estimatedCostInr: "",
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch technicians for assigning dropdown
      const techRes = await api.get("/technicians");
      setTechnicians(techRes.data);

      // Fetch work orders
      const queryParams = new URLSearchParams();
      if (statusFilter) queryParams.append("status", statusFilter);
      if (priorityFilter) queryParams.append("priority", priorityFilter);
      if (techFilter) queryParams.append("technicianId", techFilter);
      if (locationFilter) queryParams.append("location", locationFilter);
      if (searchQuery) queryParams.append("search", searchQuery);

      const woRes = await api.get(`/tickets?${queryParams.toString()}`);
      setTickets(woRes.data);
    } catch (err) {
      console.error("Error fetching work orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [statusFilter, priorityFilter, techFilter, locationFilter, searchQuery]);

  // Export to CSV Function
  const exportToCSV = () => {
    const headers = [
      "Work Order ID",
      "Customer Name",
      "Location",
      "Issue Type",
      "Priority",
      "Status",
      "Assigned Technician",
      "Created Date",
      "Due Date",
      "Completed Date",
      "Resolution Time (Hrs)",
      "Estimated Cost (INR)",
    ];

    const rows = tickets.map((t) => [
      t.id,
      t.customerName,
      t.location,
      t.issueType,
      t.priority,
      t.status,
      t.assignedTechnician?.name || t.assignedTechnicianId,
      new Date(t.createdDate).toISOString().split("T")[0],
      new Date(t.dueDate).toISOString().split("T")[0],
      t.completedDate ? new Date(t.completedDate).toISOString().split("T")[0] : "Pending",
      t.resolutionTimeHours ?? "N/A",
      t.estimatedCostInr,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.map((x) => `"${x}"`).join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SwiftServe_Tickets_Export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Open Edit Modal
  const handleOpenEdit = (ticket: WorkOrder) => {
    setEditingTicket(ticket);
    setNewStatus(ticket.status);
    setNewCost(ticket.estimatedCostInr.toString());
    setNewResTime(ticket.resolutionTimeHours?.toString() || "");
    setNewCompletedDate(ticket.completedDate ? ticket.completedDate.split("T")[0] : new Date().toISOString().split("T")[0]);
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket) return;

    try {
      const payload: any = {
        status: newStatus,
        estimatedCostInr: parseFloat(newCost),
      };

      if (newStatus === "Completed") {
        payload.completedDate = new Date(newCompletedDate).toISOString();
        payload.resolutionTimeHours = parseFloat(newResTime || "0");
      }

      await api.put(`/tickets/${editingTicket.id}`, payload);
      setEditingTicket(null);
      fetchData();
    } catch (err) {
      console.error("Error updating work order:", err);
    }
  };

  // Handle Create Submit
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/tickets", {
        ...createForm,
        estimatedCostInr: parseFloat(createForm.estimatedCostInr),
      });
      setIsCreateOpen(false);
      setCreateForm({
        id: "",
        customerName: "",
        location: "",
        issueType: "Maintenance Check",
        priority: "Medium",
        assignedTechnicianId: "",
        dueDate: "",
        estimatedCostInr: "",
      });
      fetchData();
    } catch (err) {
      console.error("Error creating work order:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Work Orders Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage, filter, export, and assign operations service requests.</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 border border-border hover:bg-secondary text-foreground text-sm font-semibold py-2 px-4 rounded-xl transition-all"
            title="Export CSV"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground text-sm font-semibold py-2 px-4 rounded-xl transition-all shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>New Ticket</span>
          </button>
        </div>
      </div>

      {/* Filters Pane */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search customer, issue type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 w-full bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
          />
        </div>

        <div className="flex flex-wrap gap-2 w-full md:w-auto items-center">
          <Filter className="w-4 h-4 text-muted-foreground mr-1 hidden sm:inline" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-card border border-border text-sm px-3 py-1.5 rounded-lg focus:ring-1 focus:ring-primary focus:border-primary"
          >
            <option value="">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-card border border-border text-sm px-3 py-1.5 rounded-lg focus:ring-1 focus:ring-primary"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="bg-card border border-border text-sm px-3 py-1.5 rounded-lg focus:ring-1 focus:ring-primary max-w-[150px]"
          >
            <option value="">All Technicians</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="bg-card border border-border text-sm px-3 py-1.5 rounded-lg focus:ring-1 focus:ring-primary"
          >
            <option value="">All Zones</option>
            <option value="Mumbai Central">Mumbai Central</option>
            <option value="Mumbai West">Mumbai West</option>
            <option value="Mumbai East">Mumbai East</option>
            <option value="Pune North">Pune North</option>
            <option value="Pune South">Pune South</option>
            <option value="Bangalore">Bangalore</option>
            <option value="Hyderabad">Hyderabad</option>
            <option value="Chennai">Chennai</option>
          </select>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-20 text-center text-muted-foreground text-sm">
            Fetching tickets database...
          </div>
        ) : tickets.length === 0 ? (
          <div className="py-20 text-center text-muted-foreground text-sm flex flex-col items-center justify-center p-4">
            <p className="font-semibold text-foreground">No work orders found.</p>
            <p className="text-xs text-muted-foreground mt-0.5">Try adjusting the selected filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold">
                  <th className="p-4">Ticket ID</th>
                  <th className="p-4">Customer Name</th>
                  <th className="p-4">Location</th>
                  <th className="p-4">Issue Type</th>
                  <th className="p-4">Priority</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Assigned Tech</th>
                  <th className="p-4">Cost (INR)</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tickets.map((t) => (
                  <tr key={t.id} className="hover:bg-secondary/20 transition-all">
                    <td className="p-4 font-bold">{t.id}</td>
                    <td className="p-4 font-semibold">{t.customerName}</td>
                    <td className="p-4 text-muted-foreground">{t.location}</td>
                    <td className="p-4">{t.issueType}</td>
                    <td className="p-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          t.priority === "Critical"
                            ? "bg-rose-500/10 text-rose-500"
                            : t.priority === "High"
                            ? "bg-amber-500/10 text-amber-500"
                            : t.priority === "Medium"
                            ? "bg-blue-500/10 text-blue-500"
                            : "bg-slate-500/10 text-slate-500"
                        }`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 font-medium">
                        {t.status === "Completed" ? (
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                        ) : t.status === "On Hold" ? (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Clock className="w-4 h-4 text-blue-500" />
                        )}
                        <span>{t.status}</span>
                      </div>
                    </td>
                    <td className="p-4 font-semibold">{t.assignedTechnician?.name || "Unassigned"}</td>
                    <td className="p-4 font-bold">₹{t.estimatedCostInr.toLocaleString()}</td>
                    <td className="p-4 text-muted-foreground">{new Date(t.createdDate).toLocaleDateString()}</td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleOpenEdit(t)}
                        className="p-1.5 hover:bg-secondary rounded-lg text-muted-foreground hover:text-foreground transition-all"
                        title="Update Ticket"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Ticket Overlay Modal */}
      {editingTicket && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md p-6 relative shadow-glass space-y-4">
            <button
              onClick={() => setEditingTicket(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-secondary rounded-lg text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-extrabold text-lg">Update Ticket {editingTicket.id}</h3>
            <p className="text-xs text-muted-foreground">Modify dispatch status and financial operations budget.</p>

            <form onSubmit={handleEditSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Operational Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="In Progress">In Progress</option>
                  <option value="On Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                  Estimated Cost (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">₹</span>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              {newStatus === "Completed" && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Completion Date
                    </label>
                    <input
                      type="date"
                      value={newCompletedDate}
                      onChange={(e) => setNewCompletedDate(e.target.value)}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Resolution Time (Hours)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      placeholder="e.g. 4.5"
                      value={newResTime}
                      onChange={(e) => setNewResTime(e.target.value)}
                      className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold py-2.5 rounded-xl transition-all shadow-md"
              >
                Save Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Ticket Overlay Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md p-6 relative shadow-glass space-y-4">
            <button
              onClick={() => setIsCreateOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-secondary rounded-lg text-muted-foreground"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="font-extrabold text-lg">Create Work Order</h3>
            <p className="text-xs text-muted-foreground">Register new industrial repair service request ticket.</p>

            <form onSubmit={handleCreateSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Ticket ID (e.g. WO011)
                </label>
                <input
                  type="text"
                  required
                  placeholder="WO011"
                  value={createForm.id}
                  onChange={(e) => setCreateForm({ ...createForm, id: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="ABC Manufacturing"
                  value={createForm.customerName}
                  onChange={(e) => setCreateForm({ ...createForm, customerName: e.target.value })}
                  className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Site Location / Zone
                </label>
                <select
                  required
                  value={createForm.location}
                  onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                  className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Select Zone</option>
                  <option value="Mumbai Central">Mumbai Central</option>
                  <option value="Mumbai West">Mumbai West</option>
                  <option value="Mumbai East">Mumbai East</option>
                  <option value="Pune North">Pune North</option>
                  <option value="Pune South">Pune South</option>
                  <option value="Bangalore">Bangalore</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Chennai">Chennai</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    Issue Type
                  </label>
                  <select
                    value={createForm.issueType}
                    onChange={(e) => setCreateForm({ ...createForm, issueType: e.target.value })}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1"
                  >
                    <option value="Equipment Failure">Equipment Failure</option>
                    <option value="Maintenance Check">Maintenance Check</option>
                    <option value="Installation">Installation</option>
                    <option value="Troubleshooting">Troubleshooting</option>
                    <option value="Preventive Maintenance">Preventive Maintenance</option>
                    <option value="Emergency Repair">Emergency Repair</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    Priority
                  </label>
                  <select
                    value={createForm.priority}
                    onChange={(e) => setCreateForm({ ...createForm, priority: e.target.value })}
                    className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Assign Engineer
                </label>
                <select
                  required
                  value={createForm.assignedTechnicianId}
                  onChange={(e) => setCreateForm({ ...createForm, assignedTechnicianId: e.target.value })}
                  className="w-full bg-secondary/50 border border-border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-1"
                >
                  <option value="">Select Technician</option>
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    Budget Cost (INR)
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="8500"
                    value={createForm.estimatedCostInr}
                    onChange={(e) => setCreateForm({ ...createForm, estimatedCostInr: e.target.value })}
                    className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={createForm.dueDate}
                    onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
                    className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-semibold py-2.5 rounded-xl transition-all shadow-md"
              >
                Create Work Order
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tickets;
