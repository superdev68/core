import React, { useCallback, useEffect, useState } from "react";
import { Link } from "../lib/router";
import { toast } from "react-toastify";
import {
  getAdminWalletSummary,
  getAdminWallets,
  adjustAdminWalletBalance,
  getAdminWalletTopups,
  syncAdminWalletTopup,
  getAdminWalletTransactions,
} from "../services/api";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";

type TabKey = "wallets" | "topups" | "transactions";

const formatVnd = (value?: number | null) => {
  const safe = typeof value === "number" && !Number.isNaN(value) ? value : 0;
  return `${Math.round(safe).toLocaleString("vi-VN")}đ`;
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const TOPUP_STATUS_META: Record<string, { label: string; className: string }> = {
  pending: {
    label: "Chờ thanh toán",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  },
  paid: {
    label: "Đã thanh toán",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  },
  cancelled: {
    label: "Đã hủy",
    className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
  },
  expired: {
    label: "Hết hạn",
    className: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  },
};

const TX_TYPE_META: Record<string, { label: string; className: string }> = {
  topup: {
    label: "Nạp tiền",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  },
  purchase: {
    label: "Thanh toán",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  },
  refund: {
    label: "Hoàn tiền",
    className: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  },
  withdraw: {
    label: "Rút tiền",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  },
  withdraw_refund: {
    label: "Hoàn rút tiền",
    className: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
  },
  adjust: {
    label: "Điều chỉnh",
    className: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  },
};

function AdminWallets() {
  const [activeTab, setActiveTab] = useState<TabKey>("wallets");
  const [error, setError] = useState("");

  // Summary KPIs
  const [summary, setSummary] = useState({
    totalWallets: 0,
    totalBalance: 0,
    paidTopupsCount: 0,
    totalTopupPaidVnd: 0,
    pendingTopupsCount: 0,
  });

  // Tab 1: Wallets
  const [wallets, setWallets] = useState<any[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [walletKeyword, setWalletKeyword] = useState("");
  const [walletPage, setWalletPage] = useState(0);
  const [walletTotalPages, setWalletTotalPages] = useState(0);

  // Adjust Modal
  const [adjustTarget, setAdjustTarget] = useState<any>(null);
  const [adjustMode, setAdjustMode] = useState<"add" | "subtract">("add");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustDescription, setAdjustDescription] = useState("");
  const [adjustSubmitting, setAdjustSubmitting] = useState(false);

  // Tab 2: Topups
  const [topups, setTopups] = useState<any[]>([]);
  const [topupLoading, setTopupLoading] = useState(false);
  const [topupKeyword, setTopupKeyword] = useState("");
  const [topupStatus, setTopupStatus] = useState("");
  const [topupPage, setTopupPage] = useState(0);
  const [topupTotalPages, setTopupTotalPages] = useState(0);
  const [syncingId, setSyncingId] = useState<number | null>(null);

  // Tab 3: Transactions
  const [transactions, setTransactions] = useState<any[]>([]);
  const [txLoading, setTxLoading] = useState(false);
  const [txKeyword, setTxKeyword] = useState("");
  const [txType, setTxType] = useState("");
  const [txUserId, setTxUserId] = useState<number | null>(null);
  const [txPage, setTxPage] = useState(0);
  const [txTotalPages, setTxTotalPages] = useState(0);

  const loadSummary = useCallback(async () => {
    try {
      const res = await getAdminWalletSummary();
      if (res.data) setSummary(res.data);
    } catch (err) {
      console.error("Failed to load wallet summary:", err);
    }
  }, []);

  const loadWallets = useCallback(async () => {
    setWalletLoading(true);
    setError("");
    try {
      const res = await getAdminWallets({
        keyword: walletKeyword.trim() || undefined,
        page: walletPage,
        size: 10,
      });
      setWallets(res.data?.content || []);
      setWalletTotalPages(res.data?.totalPages || 0);
    } catch {
      setError("Không thể tải danh sách ví người dùng.");
    } finally {
      setWalletLoading(false);
    }
  }, [walletKeyword, walletPage]);

  const loadTopups = useCallback(async () => {
    setTopupLoading(true);
    setError("");
    try {
      const res = await getAdminWalletTopups({
        keyword: topupKeyword.trim() || undefined,
        status: topupStatus || undefined,
        page: topupPage,
        size: 10,
      });
      setTopups(res.data?.content || []);
      setTopupTotalPages(res.data?.totalPages || 0);
    } catch {
      setError("Không thể tải danh sách lệnh nạp tiền.");
    } finally {
      setTopupLoading(false);
    }
  }, [topupKeyword, topupStatus, topupPage]);

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    setError("");
    try {
      const res = await getAdminWalletTransactions({
        keyword: txKeyword.trim() || undefined,
        type: txType || undefined,
        userId: txUserId || undefined,
        page: txPage,
        size: 15,
      });
      setTransactions(res.data?.content || []);
      setTxTotalPages(res.data?.totalPages || 0);
    } catch {
      setError("Không thể tải lịch sử biến động số dư.");
    } finally {
      setTxLoading(false);
    }
  }, [txKeyword, txType, txUserId, txPage]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (activeTab === "wallets") loadWallets();
  }, [activeTab, loadWallets]);

  useEffect(() => {
    if (activeTab === "topups") loadTopups();
  }, [activeTab, loadTopups]);

  useEffect(() => {
    if (activeTab === "transactions") loadTransactions();
  }, [activeTab, loadTransactions]);

  const handleOpenAdjust = (wallet: any) => {
    setAdjustTarget(wallet);
    setAdjustMode("add");
    setAdjustAmount("");
    setAdjustDescription("");
  };

  const handleSubmitAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const raw = Math.floor(Number(adjustAmount));
    if (!raw || raw <= 0) {
      toast.error("Vui lòng nhập số tiền lớn hơn 0.");
      return;
    }
    if (!adjustDescription.trim()) {
      toast.error("Vui lòng nhập lý do điều chỉnh số dư.");
      return;
    }

    const signedAmount = adjustMode === "add" ? raw : -raw;
    setAdjustSubmitting(true);
    try {
      await adjustAdminWalletBalance(adjustTarget.userId, {
        amount: signedAmount,
        description: adjustDescription.trim(),
      });
      toast.success(
        `Đã ${adjustMode === "add" ? "cộng" : "trừ"} ${formatVnd(raw)} cho ${
          adjustTarget.userName || adjustTarget.userEmail
        }.`
      );
      setAdjustTarget(null);
      await Promise.all([loadSummary(), loadWallets()]);
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Không thể điều chỉnh số dư ví."
      );
    } finally {
      setAdjustSubmitting(false);
    }
  };

  const handleSyncTopup = async (topup: any) => {
    setSyncingId(topup.id);
    try {
      const res = await syncAdminWalletTopup(topup.id);
      if (res.data?.status === "paid") {
        toast.success(`Lệnh ${topup.code} đã đối soát thành công và cộng tiền vào ví!`);
      } else {
        toast.info(
          `Trạng thái hiện tại trên PayOS của ${topup.code}: ${
            TOPUP_STATUS_META[res.data?.status]?.label || res.data?.status
          }`
        );
      }
      await Promise.all([loadSummary(), loadTopups()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Không thể đối soát với PayOS.");
    } finally {
      setSyncingId(null);
    }
  };

  const handleViewUserHistory = (wallet: any) => {
    setTxUserId(wallet.userId);
    setTxKeyword("");
    setTxType("");
    setTxPage(0);
    setActiveTab("transactions");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">
              Trang quản trị
            </Link>
            <span>/</span>
            <span className="text-primary font-semibold">Quản lý Ví</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">
            Quản lý Ví &amp; Nạp tiền
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            loadSummary();
            if (activeTab === "wallets") loadWallets();
            if (activeTab === "topups") loadTopups();
            if (activeTab === "transactions") loadTransactions();
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] px-4 py-2 text-sm font-medium text-[#111928] dark:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
        >
          Làm mới dữ liệu
        </button>
      </div>

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="na-card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Tổng số dư toàn hệ thống
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-primary">
            {formatVnd(summary.totalBalance)}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Trên {summary.totalWallets} tài khoản
          </p>
        </div>

        <div className="na-card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Tổng tiền nạp thành công
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatVnd(summary.totalTopupPaidVnd)}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {summary.paidTopupsCount} lệnh đã thanh toán
          </p>
        </div>

        <div className="na-card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Lệnh nạp chờ thanh toán
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
            {summary.pendingTopupsCount}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Có thể bấm đối soát PayOS trực tiếp
          </p>
        </div>

        <div className="na-card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Tổng số ví người dùng
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#111928] dark:text-white">
            {summary.totalWallets}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Tự động khởi tạo khi đăng ký
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* Main Card with 3 Tabs */}
      <div className="na-card overflow-hidden">
        {/* Tabs Header */}
        <div className="flex flex-wrap border-b border-[#E6EBF1] dark:border-[#27303E] px-5 pt-3 gap-2">
          {[
            { key: "wallets" as TabKey, label: "Ví người dùng" },
            {
              key: "topups" as TabKey,
              label: `Lệnh nạp PayOS${
                summary.pendingTopupsCount > 0
                  ? ` (${summary.pendingTopupsCount} chờ)`
                  : ""
              }`,
            },
            { key: "transactions" as TabKey, label: "Biến động số dư (Sổ cái)" },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
                  active
                    ? "border-primary text-primary"
                    : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: WALLETS */}
        {activeTab === "wallets" && (
          <>
            <div className="p-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
              <input
                className="na-input py-2 max-w-md"
                value={walletKeyword}
                onChange={(e) => {
                  setWalletKeyword(e.target.value);
                  setWalletPage(0);
                }}
                placeholder="Tìm theo ID, họ tên hoặc email khách hàng..."
              />
            </div>

            {walletLoading ? (
              <Loading />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F7F9FC] dark:bg-[#1A2636] text-xs uppercase text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-3.5">User ID</th>
                      <th className="px-5 py-3.5">Khách hàng</th>
                      <th className="px-5 py-3.5 text-right">Số dư khả dụng</th>
                      <th className="px-5 py-3.5">Cập nhật gần nhất</th>
                      <th className="px-5 py-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                    {wallets.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-10 text-center text-gray-400">
                          Không có dữ liệu ví.
                        </td>
                      </tr>
                    ) : (
                      wallets.map((w) => (
                        <tr
                          key={w.userId}
                          className="hover:bg-[#F7F9FC] dark:hover:bg-[#1A2636]/60"
                        >
                          <td className="px-5 py-3.5 font-mono text-gray-500">
                            #{w.userId}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="font-semibold text-[#111928] dark:text-white">
                              {w.userName || "—"}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {w.userEmail}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold tabular-nums text-primary">
                            {formatVnd(w.balance)}
                          </td>
                          <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">
                            {formatDateTime(w.modifiedDate)}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenAdjust(w)}
                                className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
                              >
                                Cộng / Trừ tiền
                              </button>
                              <button
                                type="button"
                                onClick={() => handleViewUserHistory(w)}
                                className="rounded-lg border border-[#E6EBF1] dark:border-[#27303E] px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1F2A37]"
                              >
                                Sổ cái
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {walletTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E6EBF1] dark:border-[#27303E] px-5 py-3 text-xs text-gray-500">
                <span>
                  Trang {walletPage + 1} / {walletTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={walletPage <= 0}
                    onClick={() => setWalletPage((p) => Math.max(0, p - 1))}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={walletPage + 1 >= walletTotalPages}
                    onClick={() => setWalletPage((p) => p + 1)}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: TOPUPS */}
        {activeTab === "topups" && (
          <>
            <div className="p-5 border-b border-[#E6EBF1] dark:border-[#27303E] grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-8">
                <input
                  className="na-input py-2"
                  value={topupKeyword}
                  onChange={(e) => {
                    setTopupKeyword(e.target.value);
                    setTopupPage(0);
                  }}
                  placeholder="Tìm theo mã lệnh (NAP...), orderCode, mã tham chiếu NH hoặc email..."
                />
              </div>
              <div className="md:col-span-4">
                <select
                  className="na-select py-2"
                  value={topupStatus}
                  onChange={(e) => {
                    setTopupStatus(e.target.value);
                    setTopupPage(0);
                  }}
                >
                  <option value="">Tất cả trạng thái</option>
                  <option value="pending">Chờ thanh toán</option>
                  <option value="paid">Đã thanh toán</option>
                  <option value="cancelled">Đã hủy</option>
                  <option value="expired">Hết hạn</option>
                </select>
              </div>
            </div>

            {topupLoading ? (
              <Loading />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F7F9FC] dark:bg-[#1A2636] text-xs uppercase text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-3.5">Mã lệnh</th>
                      <th className="px-5 py-3.5">Khách hàng</th>
                      <th className="px-5 py-3.5 text-right">Yêu cầu</th>
                      <th className="px-5 py-3.5 text-right">Đã nhận</th>
                      <th className="px-5 py-3.5">Trạng thái</th>
                      <th className="px-5 py-3.5">Thời gian</th>
                      <th className="px-5 py-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                    {topups.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-gray-400">
                          Chưa có lệnh nạp nào.
                        </td>
                      </tr>
                    ) : (
                      topups.map((t) => {
                        const meta =
                          TOPUP_STATUS_META[t.status] || TOPUP_STATUS_META.pending;
                        return (
                          <tr
                            key={t.id}
                            className="hover:bg-[#F7F9FC] dark:hover:bg-[#1A2636]/60"
                          >
                            <td className="px-5 py-3.5">
                              <div className="font-mono font-semibold text-[#111928] dark:text-white">
                                {t.code}
                              </div>
                              <div className="text-[11px] font-mono text-gray-400">
                                #{t.orderCode}
                              </div>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="font-medium text-[#111928] dark:text-white">
                                {t.userName}
                              </div>
                              <div className="text-xs text-gray-500">{t.userEmail}</div>
                            </td>
                            <td className="px-5 py-3.5 text-right font-semibold tabular-nums">
                              {formatVnd(t.amountVnd)}
                            </td>
                            <td className="px-5 py-3.5 text-right tabular-nums text-emerald-600 font-semibold">
                              {t.receivedAmountVnd != null
                                ? formatVnd(t.receivedAmountVnd)
                                : "—"}
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
                              >
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                              <div>Tạo: {formatDateTime(t.createdDate)}</div>
                              {t.paidDate && (
                                <div className="text-emerald-600">
                                  Trả: {formatDateTime(t.paidDate)}
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              {t.status !== "paid" ? (
                                <button
                                  type="button"
                                  disabled={syncingId === t.id}
                                  onClick={() => handleSyncTopup(t)}
                                  className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 disabled:opacity-50"
                                >
                                  {syncingId === t.id
                                    ? "Đang đối soát..."
                                    : "Đối soát PayOS"}
                                </button>
                              ) : (
                                <span className="font-mono text-xs text-gray-400">
                                  {t.payosReference || "Đã khớp"}
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {topupTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E6EBF1] dark:border-[#27303E] px-5 py-3 text-xs text-gray-500">
                <span>
                  Trang {topupPage + 1} / {topupTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={topupPage <= 0}
                    onClick={() => setTopupPage((p) => Math.max(0, p - 1))}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={topupPage + 1 >= topupTotalPages}
                    onClick={() => setTopupPage((p) => p + 1)}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 3: TRANSACTIONS */}
        {activeTab === "transactions" && (
          <>
            <div className="p-5 border-b border-[#E6EBF1] dark:border-[#27303E] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-6">
                <input
                  className="na-input py-2"
                  value={txKeyword}
                  onChange={(e) => {
                    setTxKeyword(e.target.value);
                    setTxPage(0);
                  }}
                  placeholder="Tìm theo chứng từ, nội dung, tên hoặc email..."
                />
              </div>
              <div className="md:col-span-3">
                <select
                  className="na-select py-2"
                  value={txType}
                  onChange={(e) => {
                    setTxType(e.target.value);
                    setTxPage(0);
                  }}
                >
                  <option value="">Tất cả loại giao dịch</option>
                  <option value="topup">Nạp tiền</option>
                  <option value="purchase">Thanh toán</option>
                  <option value="refund">Hoàn tiền</option>
                  <option value="withdraw">Rút tiền</option>
                  <option value="withdraw_refund">Hoàn rút tiền</option>
                  <option value="adjust">Điều chỉnh</option>
                </select>
              </div>
              <div className="md:col-span-3 flex items-center justify-end">
                {txUserId && (
                  <button
                    type="button"
                    onClick={() => {
                      setTxUserId(null);
                      setTxPage(0);
                    }}
                    className="rounded-lg bg-gray-100 dark:bg-gray-800 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-200"
                  >
                    Đang lọc User #{txUserId} ✕
                  </button>
                )}
              </div>
            </div>

            {txLoading ? (
              <Loading />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F7F9FC] dark:bg-[#1A2636] text-xs uppercase text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="px-5 py-3.5">Thời gian</th>
                      <th className="px-5 py-3.5">Khách hàng</th>
                      <th className="px-5 py-3.5">Loại</th>
                      <th className="px-5 py-3.5">Nội dung</th>
                      <th className="px-5 py-3.5">Chứng từ</th>
                      <th className="px-5 py-3.5 text-right">Số tiền</th>
                      <th className="px-5 py-3.5 text-right">Số dư sau GD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                    {transactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-5 py-10 text-center text-gray-400">
                          Chưa có giao dịch nào.
                        </td>
                      </tr>
                    ) : (
                      transactions.map((tx) => {
                        const meta = TX_TYPE_META[tx.type] || TX_TYPE_META.adjust;
                        const positive = tx.amount >= 0;
                        return (
                          <tr
                            key={tx.id}
                            className="hover:bg-[#F7F9FC] dark:hover:bg-[#1A2636]/60"
                          >
                            <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                              {formatDateTime(tx.createdDate)}
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="font-medium text-[#111928] dark:text-white">
                                {tx.userName}
                              </div>
                              <div className="text-xs text-gray-500">{tx.userEmail}</div>
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
                              >
                                {meta.label}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-gray-700 dark:text-gray-200">
                              {tx.description || "—"}
                            </td>
                            <td className="px-5 py-3.5 font-mono text-xs text-gray-500">
                              {tx.refCode || "—"}
                            </td>
                            <td
                              className={`px-5 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${
                                positive ? "text-emerald-600" : "text-rose-600"
                              }`}
                            >
                              {positive ? "+" : ""}
                              {formatVnd(tx.amount)}
                            </td>
                            <td className="px-5 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap">
                              {formatVnd(tx.balanceAfter)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {txTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#E6EBF1] dark:border-[#27303E] px-5 py-3 text-xs text-gray-500">
                <span>
                  Trang {txPage + 1} / {txTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={txPage <= 0}
                    onClick={() => setTxPage((p) => Math.max(0, p - 1))}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={txPage + 1 >= txTotalPages}
                    onClick={() => setTxPage((p) => p + 1)}
                    className="rounded border px-3 py-1 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal Cộng / Trừ số dư */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!adjustSubmitting) setAdjustTarget(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white dark:bg-[#122031] p-6 shadow-2xl border border-[#E6EBF1] dark:border-[#27303E]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#111928] dark:text-white">
              Điều chỉnh số dư ví
            </h3>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Khách hàng: <strong>{adjustTarget.userName}</strong> ({adjustTarget.userEmail}) —
              Số dư hiện tại:{" "}
              <strong className="text-primary">{formatVnd(adjustTarget.balance)}</strong>
            </p>

            <form onSubmit={handleSubmitAdjust} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustMode("add")}
                  className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${
                    adjustMode === "add"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  + Cộng tiền
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustMode("subtract")}
                  className={`rounded-lg border py-2 text-sm font-semibold transition-colors ${
                    adjustMode === "subtract"
                      ? "border-rose-500 bg-rose-50 text-rose-700"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  - Trừ tiền
                </button>
              </div>

              <div>
                <label className="na-label text-xs">Số tiền (VND)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="VD: 50000"
                  className="na-input mt-1"
                />
              </div>

              <div>
                <label className="na-label text-xs">Lý do điều chỉnh (ghi sổ cái)</label>
                <input
                  type="text"
                  required
                  value={adjustDescription}
                  onChange={(e) => setAdjustDescription(e.target.value)}
                  placeholder="VD: Cộng tiền hoàn đơn / Điều chỉnh thủ công"
                  className="na-input mt-1"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={adjustSubmitting}
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={adjustSubmitting}
                  className="na-btn-primary px-4 py-2 text-sm"
                >
                  {adjustSubmitting ? "Đang xử lý..." : "Xác nhận"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminWallets;
