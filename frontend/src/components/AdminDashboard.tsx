import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Loader2,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
  ClipboardList,
} from "lucide-react";
import { api, ApiError, resolveAssetUrl } from "../api/client";
import type {
  AdminStatsResponse,
  AdminUserInfo,
  BilingualOption,
  ComplaintAdminDetail,
  ComplaintAdminItem,
  ComplaintStatus,
} from "../types/portal";
import { formatDateTimeIST } from "../utils/format";
import { StatusBadge } from "./StatusBadge";

interface AdminDashboardProps {
  token: string;
  admin: AdminUserInfo;
  wards: BilingualOption[];
  categories: BilingualOption[];
  onLogout: () => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

const STATUS_OPTIONS: ComplaintStatus[] = ["Pending", "In Progress", "Resolved"];

export function AdminDashboard({
  token,
  admin,
  wards,
  categories,
  onLogout,
  onNotify,
}: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [items, setItems] = useState<ComplaintAdminItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [statusFilter, setStatusFilter] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [selected, setSelected] = useState<ComplaintAdminDetail | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [editStatus, setEditStatus] = useState<ComplaintStatus>("Pending");
  const [editRemark, setEditRemark] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsResp, listResp] = await Promise.all([
        api.getAdminStats(token),
        api.listAdminComplaints(token, {
          status: statusFilter || undefined,
          ward_code: wardFilter || undefined,
          category_code: categoryFilter || undefined,
          search: searchTerm.trim() || undefined,
          page: 1,
          page_size: 50,
        }),
      ]);
      setStats(statsResp);
      setItems(listResp.items);
      setTotal(listResp.total);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        onNotify("error", "Session expired. Please log in again.");
      } else {
        onNotify("error", "Failed to load complaints.");
      }
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, wardFilter, categoryFilter, searchTerm, onLogout, onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openDetail = async (id: number) => {
    setModalLoading(true);
    try {
      const detail = await api.getAdminComplaintDetail(token, id);
      setSelected(detail);
      setEditStatus(detail.status);
      setEditRemark(detail.admin_remark ?? "");
    } catch {
      onNotify("error", "Could not load complaint details.");
    } finally {
      setModalLoading(false);
    }
  };

  const handleSaveStatus = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const updated = await api.updateComplaintStatus(
        token,
        selected.id,
        editStatus,
        editRemark
      );
      setSelected(updated);
      onNotify("success", `${updated.ticket_id} updated to ${updated.status}`);
      await loadData();
    } catch (err) {
      onNotify(
        "error",
        err instanceof ApiError ? err.message : "Failed to update status."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    const confirmed = window.confirm(
      `Delete complaint ${selected.ticket_id}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api.deleteComplaint(token, selected.id);
      onNotify("success", `${selected.ticket_id} deleted.`);
      setSelected(null);
      await loadData();
    } catch (err) {
      onNotify(
        "error",
        err instanceof ApiError ? err.message : "Failed to delete complaint."
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await api.downloadCsv(token, {
        status: statusFilter || undefined,
        ward_code: wardFilter || undefined,
        category_code: categoryFilter || undefined,
        search: searchTerm.trim() || undefined,
      });
      onNotify("success", "CSV exported successfully (UTF-8 Excel ready).");
    } catch {
      onNotify("error", "CSV export failed.");
    } finally {
      setExporting(false);
    }
  };

  const statCards: {
    label: string;
    labelMr: string;
    value: number;
    filterValue: string;
    colorClass: string;
    icon: typeof ClipboardList;
  }[] = [
    {
      label: "Total",
      labelMr: "एकूण",
      value: stats?.total ?? 0,
      filterValue: "",
      colorClass: "border-orange-200 bg-white text-[#1E293B]",
      icon: ClipboardList,
    },
    {
      label: "Pending",
      labelMr: "प्रलंबित",
      value: stats?.pending ?? 0,
      filterValue: "Pending",
      colorClass: "border-amber-200 bg-amber-50/60 text-amber-800",
      icon: Clock,
    },
    {
      label: "In Progress",
      labelMr: "कार्यवाही सुरू",
      value: stats?.in_progress ?? 0,
      filterValue: "In Progress",
      colorClass: "border-blue-200 bg-blue-50/60 text-blue-800",
      icon: RefreshCw,
    },
    {
      label: "Resolved",
      labelMr: "निवारण झाले",
      value: stats?.resolved ?? 0,
      filterValue: "Resolved",
      colorClass: "border-green-200 bg-[#ECFDF3] text-[#138808]",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#1E293B]">
            Complaint Management Dashboard
          </h2>
          <p className="text-xs text-slate-500 sm:text-sm">
            Signed in as <strong>{admin.full_name}</strong> ({admin.username})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-[#ECFDF3] px-3 py-2 text-xs font-bold text-[#138808] transition hover:bg-green-100 disabled:opacity-60 sm:text-sm"
          >
            <Download className="h-4 w-4" />
            <span>{exporting ? "Exporting..." : "Export CSV"}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.filterValue;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setStatusFilter(card.filterValue)}
              className={`rounded-2xl border p-4 text-left transition hover:shadow-md ${
                card.colorClass
              } ${isSelected ? "ring-2 ring-[#FF6F00]" : ""}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase opacity-80">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 opacity-70" />
              </div>
              <p className="mt-1.5 text-2xl font-extrabold sm:text-3xl">{card.value}</p>
              <p className="text-[11px] opacity-75">{card.labelMr}</p>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="card-shadow rounded-2xl border border-orange-100 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search #ARS ID, name, mobile, description..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#FF6F00] focus:bg-white focus:ring-2 focus:ring-[#FF6F00]/20"
            />
          </div>

          <select
            value={wardFilter}
            onChange={(e) => setWardFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#FF6F00] focus:bg-white"
          >
            <option value="">All Wards / सर्व परिसर</option>
            {wards.map((w) => (
              <option key={w.code} value={w.code}>
                {w.label_mr} ({w.label_en})
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-[#FF6F00] focus:bg-white"
          >
            <option value="">All Categories / सर्व प्रकार</option>
            {categories.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label_mr} ({c.label_en})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Complaint List */}
      <div className="card-shadow overflow-hidden rounded-2xl border border-orange-100 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 text-sm">
          <span className="font-bold text-[#1E293B]">
            Complaints ({total})
          </span>
          {(statusFilter || wardFilter || categoryFilter || searchTerm) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("");
                setWardFilter("");
                setCategoryFilter("");
                setSearchTerm("");
              }}
              className="text-xs font-semibold text-[#E65100] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#FF6F00]" />
            <span>Loading complaints...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No complaints match the current filters.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Ticket ID</th>
                    <th className="px-4 py-3">Citizen</th>
                    <th className="px-4 py-3">Ward / Area</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="transition hover:bg-orange-50/40"
                    >
                      <td className="px-4 py-3 font-extrabold text-[#E65100]">
                        {item.ticket_id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1E293B]">
                          {item.full_name}
                        </p>
                        <p className="text-xs text-slate-500">{item.mobile_number}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.ward_label_mr}</p>
                        <p className="text-xs text-slate-500">{item.ward_label_en}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{item.category_label_mr}</p>
                        <p className="text-xs text-slate-500">{item.category_label_en}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={item.status} compact />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTimeIST(item.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(item.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#E65100] transition hover:bg-orange-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-slate-100 md:hidden">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void openDetail(item.id)}
                  className="block w-full p-4 text-left transition hover:bg-orange-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#E65100]">
                      {item.ticket_id}
                    </span>
                    <StatusBadge status={item.status} showMarathi={false} compact />
                  </div>
                  <p className="mt-1 font-semibold text-[#1E293B]">{item.full_name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.ward_label_mr} • {item.category_label_mr}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {item.description}
                  </p>
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Detail / Edit Modal */}
      {(selected || modalLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-6">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            {modalLoading || !selected ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#FF6F00]" />
                <span>Loading ticket details...</span>
              </div>
            ) : (
              <div>
                <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
                  <div>
                    <h3 className="text-xl font-extrabold text-[#1E293B]">
                      {selected.ticket_id}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Registered {formatDateTimeIST(selected.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100"
                    aria-label="Close modal"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-400">Citizen</p>
                      <p className="font-bold text-[#1E293B]">{selected.full_name}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400">Mobile</p>
                      <a
                        href={`tel:+91${selected.mobile_number}`}
                        className="inline-flex items-center gap-1 font-bold text-[#E65100] hover:underline"
                      >
                        <Phone className="h-3.5 w-3.5" />
                        <span>{selected.mobile_number}</span>
                      </a>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#FF6F00]" />
                      <span>
                        {selected.ward_label_mr} ({selected.ward_label_en})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Tag className="h-4 w-4 text-[#FF6F00]" />
                      <span>
                        {selected.category_label_mr} ({selected.category_label_en})
                      </span>
                    </div>
                    {selected.exact_address && (
                      <div className="sm:col-span-2">
                        <p className="text-xs font-semibold text-slate-400">
                          Exact Address / Landmark
                        </p>
                        <p className="mt-0.5 font-medium text-[#1E293B]">
                          {selected.exact_address}
                        </p>
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <p className="text-xs font-semibold text-slate-400">Description</p>
                      <p className="mt-1 text-slate-700">{selected.description}</p>
                    </div>
                  </div>

                  {selected.photo_url && (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold text-slate-400 uppercase">
                        Attached Photo
                      </p>
                      <img
                        src={resolveAssetUrl(selected.photo_url) ?? ""}
                        alt="Complaint evidence"
                        className="max-h-72 w-full rounded-xl border border-slate-200 object-cover"
                      />
                    </div>
                  )}

                  {/* Status Update Controls */}
                  <div className="rounded-xl border border-orange-200 bg-orange-50/40 p-4">
                    <h4 className="mb-3 text-sm font-bold text-[#1E293B]">
                      Update Status & Official Remark
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {STATUS_OPTIONS.map((statusOpt) => (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => setEditStatus(statusOpt)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            editStatus === statusOpt
                              ? "border-[#FF6F00] bg-[#FF6F00] text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-orange-50"
                          }`}
                        >
                          {statusOpt}
                        </button>
                      ))}
                    </div>

                    <textarea
                      value={editRemark}
                      onChange={(e) => setEditRemark(e.target.value)}
                      rows={2}
                      placeholder="Add remark for citizen / अधिकारी नोंद..."
                      className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#FF6F00] focus:ring-2 focus:ring-[#FF6F00]/20"
                    />

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDelete()}
                        disabled={deleting}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{deleting ? "Deleting..." : "Delete"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSaveStatus()}
                        disabled={saving}
                        className="saffron-gradient inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60"
                      >
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>Save Update</span>
                      </button>
                    </div>
                  </div>

                  {/* Audit Timeline */}
                  <div>
                    <h4 className="mb-2 text-xs font-bold text-slate-500 uppercase">
                      Status History
                    </h4>
                    <div className="space-y-2 border-l-2 border-orange-200 pl-3.5 text-xs">
                      {selected.history.map((h, i) => (
                        <div key={`${h.status}-${i}`} className="relative">
                          <span className="absolute top-1 -left-[19px] h-2 w-2 rounded-full bg-[#FF6F00]" />
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={h.status} showMarathi={false} compact />
                            <span className="text-slate-400">
                              {formatDateTimeIST(h.changed_at)} • {h.changed_by}
                            </span>
                          </div>
                          {h.note && <p className="mt-0.5 text-slate-600">{h.note}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
