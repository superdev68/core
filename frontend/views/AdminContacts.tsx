import { useEffect, useState, useMemo, FormEvent } from "react";
import {
  getContacts,
  createContact,
  updateContactStatus,
  deleteContact,
  getContactServices,
  createContactService,
  updateContactService,
  deleteContactService,
} from "../services/api";
import Loading from "../components/Loading";
import ToastNotify, { useToast } from "../components/ToastNotify";
import Pagination from "../components/Pagination";
import ConfirmModal from "../components/ConfirmModal";

const STATUS_CONFIG = {
  CANCELLED: {
    label: "Đã hủy",
    color: "#b91c1c",
    bg: "#fee2e2",
    border: "#fca5a5",
    dotColor: "#ef4444",
    badgeClass: "status-pill status-CANCELLED",
  },
  PROCESSING: {
    label: "Đang xử lý",
    color: "#b45309",
    bg: "#fef3c7",
    border: "#fcd34d",
    dotColor: "#f59e0b",
    badgeClass: "status-pill status-PROCESSING",
  },
  RESOLVED: {
    label: "Đã giải quyết",
    color: "#15803d",
    bg: "#dcfce7",
    border: "#86efac",
    dotColor: "#10b981",
    badgeClass: "status-pill status-RESOLVED",
  },
  NEW: {
    label: "Mới nhận",
    color: "#475569",
    bg: "#f1f5f9",
    border: "#cbd5e1",
    dotColor: "#94a3b8",
    badgeClass: "status-pill status-NEW",
  },
};

const normalizeContactStatus = (status) => {
  if (!status) return "NEW";
  const s = String(status).toUpperCase().trim();
  if (s === "CANCELED") return "CANCELLED";
  if (s === "PENDING") return "PROCESSING";
  if (s === "OPEN") return "NEW";
  if (s === "DONE" || s === "COMPLETED") return "RESOLVED";
  if (STATUS_CONFIG[s]) return s;
  return "NEW";
};

const initialAddForm = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  message: "",
  serviceIds: [] as number[],
};

interface AddFormErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

const initialServiceForm = {
  code: "",
  name: "",
  sortOrder: 0,
  isActive: true,
};

function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(initialAddForm);
  const [addFormErrors, setAddFormErrors] = useState<AddFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [contactToDelete, setContactToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Quản lý danh mục dịch vụ tư vấn (contact_services)
  const [consultServices, setConsultServices] = useState<any[]>([]);
  const [showServicesModal, setShowServicesModal] = useState(false);
  const [serviceForm, setServiceForm] = useState<any>(initialServiceForm);
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [savingService, setSavingService] = useState(false);

  const { notify, showNotify, closeNotify } = useToast();

  const loadConsultServices = () => {
    getContactServices(true)
      .then((res) => setConsultServices(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  };

  const loadContacts = (silent = false) => {
    if (!silent) setLoading(true);
    getContacts()
      .then((response) => {
        const list = Array.isArray(response.data) ? response.data : [];
        list.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA;
        });
        setContacts(list);
      })
      .catch(() => showNotify("Không thể tải danh sách liên hệ.", "error"))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadContacts();
    loadConsultServices();
  }, []);

  const toggleAddFormService = (serviceId: number) => {
    setAddForm((prev) => {
      const exists = prev.serviceIds.includes(serviceId);
      return {
        ...prev,
        serviceIds: exists
          ? prev.serviceIds.filter((id) => id !== serviceId)
          : [...prev.serviceIds, serviceId],
      };
    });
  };

  const handleSaveConsultService = async (e: FormEvent) => {
    e.preventDefault();
    if (!serviceForm.name.trim()) {
      showNotify("Vui lòng nhập tên dịch vụ tư vấn.", "error");
      return;
    }
    setSavingService(true);
    try {
      const payload = {
        code: serviceForm.code.trim() || null,
        name: serviceForm.name.trim(),
        sortOrder: Number(serviceForm.sortOrder) || 0,
        isActive: !!serviceForm.isActive,
      };
      if (editingServiceId) {
        await updateContactService(editingServiceId, payload);
        showNotify("Đã cập nhật dịch vụ tư vấn!", "success");
      } else {
        await createContactService(payload);
        showNotify("Đã thêm dịch vụ tư vấn mới!", "success");
      }
      setEditingServiceId(null);
      setServiceForm(initialServiceForm);
      loadConsultServices();
    } catch (err: any) {
      showNotify(err.response?.data?.message || "Không thể lưu dịch vụ.", "error");
    } finally {
      setSavingService(false);
    }
  };

  const handleDeleteConsultService = async (svc: any) => {
    try {
      await deleteContactService(svc.id);
      showNotify(`Đã xóa dịch vụ "${svc.name}"!`, "success");
      if (editingServiceId === svc.id) {
        setEditingServiceId(null);
        setServiceForm(initialServiceForm);
      }
      loadConsultServices();
    } catch (err: any) {
      showNotify(
        err.response?.data?.message || "Không thể xóa dịch vụ đang được sử dụng.",
        "error",
      );
    }
  };

  const confirmDeleteContact = async () => {
    if (!contactToDelete) return;
    setIsDeleting(true);
    try {
      await deleteContact(contactToDelete.id);
      showNotify(
        `Đã xóa liên hệ của "${contactToDelete.name}" thành công!`,
        "success",
      );
      if (selectedContact && selectedContact.id === contactToDelete.id) {
        setSelectedContact(null);
      }
      setContactToDelete(null);
      loadContacts(true);
    } catch (err) {
      showNotify(
        err.response?.data?.message || "Không thể xóa liên hệ.",
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      await updateContactStatus(id, newStatus);
      setContacts((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)),
      );
      if (selectedContact && selectedContact.id === id) {
        setSelectedContact((prev) => ({ ...prev, status: newStatus }));
      }
      showNotify(
        `Đã chuyển trạng thái sang "${STATUS_CONFIG[newStatus]?.label || newStatus}"`,
        "success",
      );
    } catch {
      showNotify("Cập nhật trạng thái thất bại. Vui lòng thử lại.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateContact = async (e: FormEvent) => {
    e.preventDefault();
    const errors: AddFormErrors = {};
    if (!addForm.name.trim()) {
      errors.name = "Vui lòng nhập họ tên khách hàng.";
    }
    if (!addForm.email.trim()) {
      errors.email = "Vui lòng nhập địa chỉ email.";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(addForm.email.trim())) {
        errors.email = "Email không hợp lệ. Vui lòng kiểm tra lại.";
      }
    }
    if (!addForm.phone.trim()) {
      errors.phone = "Vui lòng nhập số điện thoại.";
    } else {
      const phoneClean = addForm.phone.replace(/[\s.-]/g, "");
      if (!/^\d{9,12}$/.test(phoneClean)) {
        errors.phone = "Số điện thoại không hợp lệ (cần từ 9 đến 12 chữ số).";
      }
    }
    if (!addForm.message.trim()) {
      errors.message = "Vui lòng nhập nội dung liên hệ.";
    }

    if (Object.keys(errors).length > 0) {
      setAddFormErrors(errors);
      return;
    }

    setAddFormErrors({});
    setSubmitting(true);
    try {
      await createContact(addForm);
      showNotify(
        `Đã thêm liên hệ của "${addForm.name}" thành công!`,
        "success",
      );
      setAddForm(initialAddForm);
      setShowAddModal(false);
      loadContacts(true);
    } catch (err) {
      showNotify(
        err.response?.data?.message || "Không thể thêm liên hệ mới.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const counts = useMemo(() => {
    const res = {
      ALL: contacts.length,
      NEW: 0,
      PROCESSING: 0,
      RESOLVED: 0,
      CANCELLED: 0,
    };
    contacts.forEach((c) => {
      const normalized = normalizeContactStatus(c.status);
      if (res[normalized] !== undefined) {
        res[normalized]++;
      }
    });
    return res;
  }, [contacts]);

  const filtered = useMemo(() => {
    const kw = keyword.toLowerCase().trim();
    return contacts.filter((contact) => {
      const matchKeyword =
        !kw ||
        (contact.name && contact.name.toLowerCase().includes(kw)) ||
        (contact.companyName && contact.companyName.toLowerCase().includes(kw)) ||
        (contact.email && contact.email.toLowerCase().includes(kw)) ||
        (contact.phone && contact.phone.toLowerCase().includes(kw)) ||
        (contact.message && contact.message.toLowerCase().includes(kw)) ||
        (Array.isArray(contact.services) &&
          contact.services.some((s: any) => s.name?.toLowerCase().includes(kw)));
      const normalized = normalizeContactStatus(contact.status);
      const matchStatus = statusFilter === "ALL" || normalized === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [contacts, keyword, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const validCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (validCurrentPage - 1) * pageSize;
  const paginatedContacts = useMemo(() => {
    return filtered.slice(startIndex, startIndex + pageSize);
  }, [filtered, startIndex, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const pad = (n) => String(n).padStart(2, "0");
      const hours = pad(d.getHours());
      const minutes = pad(d.getMinutes());
      const day = pad(d.getDate());
      const month = pad(d.getMonth() + 1);
      const year = d.getFullYear();
      return `${hours}:${minutes} - ${day}/${month}/${year}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Tiêu đề & Nút thêm mới */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white mb-1">
            Quản lý liên hệ
          </h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-0">
            Quản lý danh sách và thông tin phản hồi từ khách hàng.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="px-4 py-2 text-sm font-semibold rounded-xl border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-800 dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37] transition-colors"
            onClick={() => {
              setEditingServiceId(null);
              setServiceForm({ ...initialServiceForm, sortOrder: consultServices.length + 1 });
              setShowServicesModal(true);
            }}
          >
            ⚙️ Dịch vụ tư vấn ({consultServices.length})
          </button>
          <button
            className="na-btn-primary"
            onClick={() => {
              setAddFormErrors({});
              setShowAddModal(true);
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Thêm liên hệ
          </button>
        </div>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {/* KPI / Quick Filter Badges */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === "ALL"
              ? "border-primary bg-blue-50 dark:bg-primary/15"
              : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md"
          }`}
          onClick={() => {
            setStatusFilter("ALL");
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">
              Tất cả liên hệ
            </span>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-gray-600 dark:bg-gray-500 text-white">
              {counts.ALL}
            </span>
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {counts.ALL}
          </div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === "NEW"
              ? "border-gray-400 bg-gray-100 dark:bg-gray-500/15 dark:border-gray-500"
              : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md"
          }`}
          onClick={() => {
            setStatusFilter("NEW");
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600 dark:text-gray-400 font-semibold">
              Mới nhận
            </span>
            <span className="status-dot bg-gray-400" />
          </div>
          <div className="text-2xl font-bold text-gray-600 dark:text-gray-400">
            {counts.NEW}
          </div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === "PROCESSING"
              ? "border-amber-500 bg-amber-50 dark:bg-amber-500/15"
              : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md"
          }`}
          onClick={() => {
            setStatusFilter("PROCESSING");
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-amber-700 dark:text-amber-400 font-semibold">
              Đang xử lý
            </span>
            <span className="status-dot bg-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
            {counts.PROCESSING}
          </div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === "RESOLVED"
              ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15"
              : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md"
          }`}
          onClick={() => {
            setStatusFilter("RESOLVED");
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              Đã giải quyết
            </span>
            <span className="status-dot bg-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {counts.RESOLVED}
          </div>
        </div>

        <div
          className={`rounded-xl shadow-sm p-4 cursor-pointer transition-all border ${
            statusFilter === "CANCELLED"
              ? "border-red-500 bg-red-50 dark:bg-red-500/15"
              : "border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] hover:shadow-md"
          }`}
          onClick={() => {
            setStatusFilter("CANCELLED");
            setCurrentPage(1);
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-red-600 dark:text-red-400 font-semibold">
              Đã hủy
            </span>
            <span className="status-dot bg-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {counts.CANCELLED}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="na-card mb-6">
        <div className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-7 lg:col-span-8">
              <div className="relative">
                <span
                  className="absolute top-1/2 -translate-y-1/2 text-gray-400 pl-3.5"
                  style={{ pointerEvents: "none" }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </span>
                <input
                  className="w-full pl-10 pr-9 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Tìm theo họ tên, email, số điện thoại hoặc nội dung..."
                />
                {keyword && (
                  <button
                    type="button"
                    className="absolute top-1/2 right-0 -translate-y-1/2 mr-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1"
                    onClick={() => {
                      setKeyword("");
                      setCurrentPage(1);
                    }}
                    title="Xóa tìm kiếm"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            <div className="md:col-span-5 lg:col-span-4 flex gap-2">
              <select
                className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="ALL">
                  Tất cả trạng thái ({contacts.length})
                </option>
                <option value="NEW">Mới nhận ({counts.NEW})</option>
                <option value="PROCESSING">
                  Đang xử lý ({counts.PROCESSING})
                </option>
                <option value="RESOLVED">
                  Đã giải quyết ({counts.RESOLVED})
                </option>
                <option value="CANCELLED">Đã hủy ({counts.CANCELLED})</option>
              </select>

              {(keyword || statusFilter !== "ALL") && (
                <button
                  type="button"
                  className="px-3 py-2 rounded-xl border border-gray-300 dark:border-[#27303E] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2A37] whitespace-nowrap text-sm font-medium transition-colors"
                  onClick={() => {
                    setKeyword("");
                    setStatusFilter("ALL");
                    setCurrentPage(1);
                  }}
                  title="Đặt lại bộ lọc"
                >
                  Đặt lại
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <div className="na-card overflow-hidden">
          <div className="overflow-x-auto custom-brand-scrollbar">
            <table className="w-full min-w-[900px] text-sm text-left align-middle">
              <thead className="bg-[#F7F9FC] dark:bg-[#1F2A37] border-b border-[#E6EBF1] dark:border-[#27303E]">
                <tr>
                  <th
                    style={{ width: "45px" }}
                    className="px-3 py-3 text-center text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap"
                  >
                    #
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap">
                    KHÁCH HÀNG
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap">
                    EMAIL
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap">
                    ĐIỆN THOẠI
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap min-w-[170px]">
                    DỊCH VỤ TƯ VẤN
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold min-w-[180px]">
                    NỘI DUNG
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap">
                    THỜI GIAN
                  </th>
                  <th className="px-3 py-3 text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap">
                    TRẠNG THÁI
                  </th>
                  <th className="py-3 pl-3 pr-5 text-right text-gray-500 dark:text-gray-400 text-xs font-bold whitespace-nowrap sticky right-0 bg-[#F7F9FC] dark:bg-[#1F2A37] z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                    THAO TÁC
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#27303E]">
                {paginatedContacts.map((contact, idx) => (
                  <tr
                    key={contact.id}
                    className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors group"
                  >
                    <td className="px-3 py-3 text-center text-gray-400 dark:text-gray-500 text-xs font-semibold whitespace-nowrap">
                      {startIndex + idx + 1}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="font-bold text-gray-900 dark:text-white">
                        {contact.name}
                      </div>
                      {contact.companyName && (
                        <div className="text-xs font-medium text-primary">
                          🏢 {contact.companyName}
                        </div>
                      )}
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        ID: #{contact.id}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <a
                        href={`mailto:${contact.email}`}
                        className="no-underline text-primary hover:underline font-medium text-xs"
                      >
                        {contact.email}
                      </a>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <a
                        href={`tel:${contact.phone}`}
                        className="no-underline text-gray-900 dark:text-gray-200 hover:underline font-medium text-xs whitespace-nowrap"
                      >
                        {contact.phone}
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      {Array.isArray(contact.services) && contact.services.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 min-w-[160px] max-w-[260px]">
                          {contact.services.map((svc: any) => (
                            <span
                              key={svc.id}
                              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-teal-200 dark:border-teal-500/30 bg-teal-50 dark:bg-teal-500/15 px-2.5 py-1 text-[11px] font-semibold leading-none text-teal-700 dark:text-teal-300"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-teal-500 dark:bg-teal-400 shrink-0" />
                              {svc.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div
                        className="truncate text-gray-500 dark:text-gray-400 text-xs cursor-pointer hover:text-gray-800 dark:hover:text-gray-200 max-w-[200px] xl:max-w-xs"
                        title={`${contact.message} (Click để xem chi tiết)`}
                        onClick={() => setSelectedContact(contact)}
                      >
                        {contact.message}
                      </div>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                        {formatDate(contact.createdAt)}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center">
                        <select
                          className={`status-select-pill status-${normalizeContactStatus(contact.status)}`}
                          value={normalizeContactStatus(contact.status)}
                          onChange={(e) =>
                            handleStatusChange(contact.id, e.target.value)
                          }
                          disabled={updatingId === contact.id}
                          title="Chọn để đổi trạng thái"
                        >
                          {Object.entries(STATUS_CONFIG).map(
                            ([key, itemConfig]) => (
                              <option key={key} value={key}>
                                {itemConfig.label}
                              </option>
                            ),
                          )}
                        </select>
                        {updatingId === contact.id && (
                          <span
                            className="inline-block w-3.5 h-3.5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin ml-2"
                            title="Đang cập nhật..."
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap sticky right-0 bg-white dark:bg-[#122031] group-hover:bg-[#F7F9FC] dark:group-hover:bg-[#182534] transition-colors z-10 shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.06)] dark:shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.3)]">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-primary text-primary hover:bg-primary hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          onClick={() => setSelectedContact(contact)}
                          title="Xem chi tiết"
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                          <span>Xem</span>
                        </button>
                        <button
                          className="px-2.5 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white dark:text-red-400 dark:border-red-500/80 dark:hover:bg-red-600 dark:hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                          onClick={() => setContactToDelete(contact)}
                          title="Xóa liên hệ"
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                          <span>Xóa</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12">
                      <div className="text-gray-500 dark:text-gray-400 py-3">
                        <div className="text-4xl mb-2">📭</div>
                        <div className="font-semibold text-gray-900 dark:text-white">
                          Không tìm thấy liên hệ nào.
                        </div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          Thử tìm kiếm với từ khóa khác hoặc điều chỉnh bộ lọc
                          trạng thái.
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filtered.length > 0 && (
            <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-4 bg-white dark:bg-[#122031]">
              <Pagination
                currentPage={validCurrentPage}
                totalItems={filtered.length}
                pageSize={pageSize}
                onPageChange={(p) => setCurrentPage(p)}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setCurrentPage(1);
                }}
                pageSizeOptions={[5, 10, 20, 50, 100]}
                itemLabel="liên hệ"
              />
            </div>
          )}
        </div>
      )}

      {/* Modal View Detail */}
      {selectedContact && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(2, 13, 26, 0.65)",
            backdropFilter: "blur(3px)",
            zIndex: 1055,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedContact(null);
          }}
        >
          <div className="w-full max-w-3xl">
            <div className="bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] rounded-2xl shadow-xl overflow-hidden">
              <div className="flex items-center justify-between bg-gray-50 dark:bg-[#1F2A37] border-b border-gray-200 dark:border-[#27303E] py-3.5 px-6">
                <div className="flex items-center gap-3">
                  <h5 className="text-lg font-bold text-gray-900 dark:text-white mb-0">
                    Chi tiết liên hệ #{selectedContact.id}
                  </h5>
                  <span
                    className={`status-pill status-${normalizeContactStatus(selectedContact.status)}`}
                  >
                    <span className="status-dot" />
                    <span>
                      {STATUS_CONFIG[
                        normalizeContactStatus(selectedContact.status)
                      ]?.label || selectedContact.status}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
                  onClick={() => setSelectedContact(null)}
                >
                  ✕
                </button>
              </div>

              <div className="p-6 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <div className="p-4 bg-gray-50 dark:bg-[#1A2634] rounded-xl h-full border border-gray-200 dark:border-[#27303E]">
                      <div className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-3 flex items-center gap-2">
                        <span>👤</span> THÔNG TIN KHÁCH HÀNG
                      </div>
                      <div className="text-xl font-bold text-gray-900 dark:text-white mb-3">
                        {selectedContact.name}
                      </div>
                      {selectedContact.companyName && (
                        <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-200 dark:border-[#27303E]">
                          <span className="text-gray-400 dark:text-gray-400 text-xs">
                            Doanh nghiệp / Brand:
                          </span>
                          <span className="text-gray-900 dark:text-white font-semibold text-xs">
                            {selectedContact.companyName}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-200 dark:border-[#27303E]">
                        <span className="text-gray-400 dark:text-gray-400 text-xs">
                          Email:
                        </span>
                        <a
                          href={`mailto:${selectedContact.email}`}
                          className="text-primary hover:underline font-medium text-xs"
                        >
                          {selectedContact.email}
                        </a>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 dark:text-gray-400 text-xs">
                          Điện thoại:
                        </span>
                        <a
                          href={`tel:${selectedContact.phone}`}
                          className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold text-xs"
                        >
                          {selectedContact.phone}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="p-4 bg-gray-50 dark:bg-[#1A2634] rounded-xl h-full border border-gray-200 dark:border-[#27303E]">
                      <div className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-3 flex items-center gap-2">
                        <span>⏱️</span> THỜI GIAN & TRẠNG THÁI
                      </div>
                      <div className="mb-3 pb-2 border-b border-gray-200 dark:border-[#27303E]">
                        <span className="text-gray-400 dark:text-gray-400 text-xs block">
                          Thời điểm gửi:
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-white text-sm">
                          {formatDate(selectedContact.createdAt)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400 text-xs block mb-2">
                          Chuyển trạng thái:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(STATUS_CONFIG).map(
                            ([key, config]) => {
                              const isActive = selectedContact.status === key;
                              const activeCls =
                                key === "CANCELLED"
                                  ? "bg-red-600 text-white shadow-sm"
                                  : key === "PROCESSING"
                                    ? "bg-amber-400 text-gray-900 shadow-sm"
                                    : key === "RESOLVED"
                                      ? "bg-emerald-600 text-white shadow-sm"
                                      : "bg-gray-600 text-white shadow-sm";
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  className={`text-xs rounded-full px-3 py-1.5 inline-flex items-center gap-1.5 font-semibold transition-colors ${
                                    isActive
                                      ? activeCls
                                      : "border border-gray-300 dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2A37]"
                                  }`}
                                  disabled={updatingId === selectedContact.id}
                                  onClick={() =>
                                    handleStatusChange(selectedContact.id, key)
                                  }
                                >
                                  <span
                                    className="rounded-full inline-block"
                                    style={{
                                      width: "7px",
                                      height: "7px",
                                      backgroundColor: isActive
                                        ? key === "PROCESSING"
                                          ? "#000"
                                          : "#fff"
                                        : config.dotColor,
                                    }}
                                  />
                                  {config.label}
                                  {isActive && <span>✓</span>}
                                </button>
                              );
                            },
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {Array.isArray(selectedContact.services) &&
                  selectedContact.services.length > 0 && (
                    <div className="mb-5">
                      <div className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-2 flex items-center gap-2">
                        <span>🎯</span> DỊCH VỤ CẦN TƯ VẤN:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedContact.services.map((svc: any) => (
                          <span
                            key={svc.id}
                            className="inline-flex items-center rounded-full bg-teal-50 dark:bg-teal-500/20 border border-teal-200 dark:border-teal-500/30 px-3 py-1 text-xs font-semibold text-teal-700 dark:text-teal-300"
                          >
                            {svc.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                <div>
                  <div className="text-gray-500 dark:text-gray-400 text-xs font-bold uppercase mb-2 flex items-center gap-2">
                    <span>💬</span> NỘI DUNG LỜI NHẮN:
                  </div>
                  <div
                    className="p-4 rounded-xl border border-gray-200 dark:border-[#27303E] bg-white dark:bg-[#1A2634] shadow-sm text-gray-900 dark:text-gray-100"
                    style={{
                      whiteSpace: "pre-wrap",
                      lineHeight: "1.6",
                      minHeight: "110px",
                      fontSize: "15px",
                    }}
                  >
                    {selectedContact.message}
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 dark:bg-[#1F2A37] border-t border-gray-200 dark:border-[#27303E] py-3.5 px-6 flex justify-between items-center">
                <div>
                  <button
                    type="button"
                    className="px-3 py-1.5 text-xs font-medium rounded-xl border border-red-500 text-red-600 hover:bg-red-600 hover:text-white dark:text-red-400 dark:border-red-500/80 dark:hover:bg-red-600 dark:hover:text-white inline-flex items-center gap-1 transition-colors"
                    onClick={() => setContactToDelete(selectedContact)}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    <span>Xóa liên hệ</span>
                  </button>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`tel:${selectedContact.phone}`}
                    className="px-3.5 py-2 text-sm font-medium rounded-xl border border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white dark:text-emerald-400 dark:border-emerald-500/80 dark:hover:bg-emerald-600 dark:hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    📞 Gọi điện
                  </a>
                  <a
                    href={`mailto:${selectedContact.email}?subject=Phản hồi liên hệ #${selectedContact.id}`}
                    className="px-3.5 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    ✉️ Gửi Email
                  </a>
                  <button
                    type="button"
                    className="px-4 py-2 text-sm font-medium rounded-xl bg-gray-600 hover:bg-gray-700 text-white transition-colors"
                    onClick={() => setSelectedContact(null)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Add Contact */}
      {showAddModal && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          tabIndex={-1}
          style={{
            backgroundColor: "rgba(2, 13, 26, 0.65)",
            backdropFilter: "blur(3px)",
            zIndex: 1055,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting)
              setShowAddModal(false);
          }}
        >
          <div className="w-full max-w-lg">
            <div className="bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] rounded-2xl shadow-xl overflow-hidden">
              <div className="flex items-center justify-between bg-gray-50 dark:bg-[#1F2A37] border-b border-gray-200 dark:border-[#27303E] py-3.5 px-6">
                <h5 className="text-lg font-bold text-gray-900 dark:text-white mb-0">
                  Thêm liên hệ mới
                </h5>
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg"
                  onClick={() => setShowAddModal(false)}
                >
                  ✕
                </button>
              </div>

              <form
                onSubmit={handleCreateContact}
                autoComplete="off"
                noValidate
              >
                <div className="p-6">
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Họ tên khách hàng <span className="text-red-600">*</span>
                    </label>
                    <input
                      className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                        addFormErrors.name
                          ? "border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30"
                          : "border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      }`}
                      value={addForm.name}
                      onChange={(e) => {
                        setAddForm({ ...addForm, name: e.target.value });
                        if (addFormErrors.name)
                          setAddFormErrors((prev) => ({ ...prev, name: "" }));
                      }}
                      placeholder="Ví dụ: Nguyễn Văn A"
                    />
                    {addFormErrors.name && (
                      <p className="text-red-500 text-xs mt-1 font-medium">
                        {addFormErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Doanh nghiệp / Brand
                    </label>
                    <input
                      className="w-full px-3 py-2 border border-gray-300 dark:border-[#27303E] rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary text-sm"
                      value={addForm.companyName}
                      onChange={(e) =>
                        setAddForm({ ...addForm, companyName: e.target.value })
                      }
                      placeholder="Nhập tên doanh nghiệp / thương hiệu"
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Email <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="email"
                      className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                        addFormErrors.email
                          ? "border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30"
                          : "border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      }`}
                      value={addForm.email}
                      onChange={(e) => {
                        setAddForm({ ...addForm, email: e.target.value });
                        if (addFormErrors.email)
                          setAddFormErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      placeholder="example@gmail.com"
                    />
                    {addFormErrors.email && (
                      <p className="text-red-500 text-xs mt-1 font-medium">
                        {addFormErrors.email}
                      </p>
                    )}
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Số điện thoại <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="tel"
                      className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                        addFormErrors.phone
                          ? "border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30"
                          : "border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      }`}
                      value={addForm.phone}
                      onChange={(e) => {
                        setAddForm({ ...addForm, phone: e.target.value });
                        if (addFormErrors.phone)
                          setAddFormErrors((prev) => ({ ...prev, phone: "" }));
                      }}
                      placeholder="0912345678"
                    />
                    {addFormErrors.phone && (
                      <p className="text-red-500 text-xs mt-1 font-medium">
                        {addFormErrors.phone}
                      </p>
                    )}
                  </div>

                  {consultServices.filter((s) => s.isActive).length > 0 && (
                    <div className="mb-4">
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                        Dịch vụ cần tư vấn
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {consultServices
                          .filter((s) => s.isActive)
                          .map((svc) => {
                            const selected = addForm.serviceIds.includes(svc.id);
                            return (
                              <button
                                key={svc.id}
                                type="button"
                                onClick={() => toggleAddFormService(svc.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                                  selected
                                    ? "bg-primary text-white border-primary"
                                    : "bg-white dark:bg-[#1F2A37] text-gray-700 dark:text-gray-300 border-gray-300 dark:border-[#27303E] hover:border-primary"
                                }`}
                              >
                                {svc.name}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  <div className="mb-2">
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1.5">
                      Nội dung liên hệ <span className="text-red-600">*</span>
                    </label>
                    <textarea
                      className={`w-full px-3 py-2 border rounded-xl bg-white dark:bg-[#122031] text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none text-sm transition-colors ${
                        addFormErrors.message
                          ? "border-red-500 focus:ring-2 focus:ring-red-200 dark:focus:ring-red-900/30"
                          : "border-gray-300 dark:border-[#27303E] focus:ring-2 focus:ring-primary/25 focus:border-primary"
                      }`}
                      rows={4}
                      value={addForm.message}
                      onChange={(e) => {
                        setAddForm({ ...addForm, message: e.target.value });
                        if (addFormErrors.message)
                          setAddFormErrors((prev) => ({
                            ...prev,
                            message: "",
                          }));
                      }}
                      placeholder="Nhập nội dung cần tư vấn hoặc ghi chú..."
                    />
                    {addFormErrors.message && (
                      <p className="text-red-500 text-xs mt-1 font-medium">
                        {addFormErrors.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-[#1F2A37] border-t border-gray-200 dark:border-[#27303E] py-3.5 px-6 flex justify-end gap-2">
                  <button
                    type="button"
                    className="px-4 py-2 text-sm font-medium rounded-xl border border-gray-300 dark:border-[#27303E] text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1F2A37] transition-colors"
                    onClick={() => setShowAddModal(false)}
                    disabled={submitting}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium rounded-xl bg-primary hover:bg-primary-hover text-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
                    disabled={submitting}
                  >
                    {submitting && (
                      <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    )}
                    <span>{submitting ? "Đang lưu..." : "+ Lưu liên hệ"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Quản lý Dịch vụ cần tư vấn */}
      {showServicesModal && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{
            backgroundColor: "rgba(2, 13, 26, 0.65)",
            backdropFilter: "blur(3px)",
            zIndex: 1055,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowServicesModal(false);
          }}
        >
          <div className="w-full max-w-2xl bg-white dark:bg-[#122031] border border-[#E6EBF1] dark:border-[#27303E] rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between bg-gray-50 dark:bg-[#1F2A37] border-b border-gray-200 dark:border-[#27303E] py-3.5 px-6">
              <h5 className="text-lg font-bold text-gray-900 dark:text-white mb-0">
                Quản lý dịch vụ cần tư vấn
              </h5>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
                onClick={() => setShowServicesModal(false)}
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[80vh] overflow-y-auto space-y-5">
              <form
                onSubmit={handleSaveConsultService}
                className="p-4 rounded-xl bg-gray-50 dark:bg-[#1A2634] border border-gray-200 dark:border-[#27303E] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                      Tên dịch vụ *
                    </label>
                    <input
                      type="text"
                      value={serviceForm.name}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, name: e.target.value })
                      }
                      placeholder="VD: Thiết kế website"
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                      Mã (code)
                    </label>
                    <input
                      type="text"
                      value={serviceForm.code}
                      onChange={(e) =>
                        setServiceForm({ ...serviceForm, code: e.target.value })
                      }
                      placeholder="Tự tạo nếu trống"
                      className="w-full px-3 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
                      Thứ tự
                    </label>
                    <input
                      type="number"
                      value={serviceForm.sortOrder}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          sortOrder: e.target.value,
                        })
                      }
                      className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-300 dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 dark:text-gray-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={serviceForm.isActive}
                      onChange={(e) =>
                        setServiceForm({
                          ...serviceForm,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    Hiển thị trên form khách hàng
                  </label>
                  <div className="flex gap-2">
                    {editingServiceId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingServiceId(null);
                          setServiceForm(initialServiceForm);
                        }}
                        className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 dark:border-[#27303E] text-gray-600 dark:text-gray-300"
                      >
                        Hủy sửa
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={savingService}
                      className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-60"
                    >
                      {savingService
                        ? "Đang lưu..."
                        : editingServiceId
                          ? "Cập nhật"
                          : "+ Thêm dịch vụ"}
                    </button>
                  </div>
                </div>
              </form>

              <div className="divide-y divide-gray-100 dark:divide-[#27303E] border border-gray-200 dark:border-[#27303E] rounded-xl overflow-hidden">
                {consultServices.map((svc) => (
                  <div
                    key={svc.id}
                    className="flex items-center justify-between px-4 py-2.5 bg-white dark:bg-[#122031] text-sm"
                  >
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <span>
                          #{svc.sortOrder} · {svc.name}
                        </span>
                        {!svc.isActive && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-500">
                            Ẩn
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-gray-400">
                        {svc.code}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingServiceId(svc.id);
                          setServiceForm({
                            code: svc.code || "",
                            name: svc.name || "",
                            sortOrder: svc.sortOrder ?? 0,
                            isActive: svc.isActive !== false,
                          });
                        }}
                        className="px-2.5 py-1 text-xs rounded-lg border border-gray-300 dark:border-[#27303E] text-primary hover:bg-primary/5"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConsultService(svc)}
                        className="px-2.5 py-1 text-xs rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))}
                {consultServices.length === 0 && (
                  <div className="p-6 text-center text-xs text-gray-400">
                    Chưa có dịch vụ nào.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(contactToDelete)}
        title="Xác nhận xóa liên hệ"
        itemName={contactToDelete?.name}
        confirmText="Xác nhận xóa"
        loading={isDeleting}
        onClose={() => setContactToDelete(null)}
        onConfirm={confirmDeleteContact}
      />
    </div>
  );
}

export default AdminContacts;
