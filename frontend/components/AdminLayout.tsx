import React, { useEffect, useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "../lib/router";

interface AdminLayoutProps {
  user: any;
  onLogout: () => void;
  children: React.ReactNode;
}

const QUICK_SEARCH_ROUTES = [
  {
    label: "Tổng quan bảng điều khiển",
    desc: "Thống kê tổng quan hệ thống",
    to: "/admin",
    category: "Chính",
  },
  {
    label: "Danh sách sản phẩm",
    desc: "Quản lý danh sách sản phẩm",
    to: "/admin/products",
    category: "Cửa hàng",
  },
  {
    label: "Thêm sản phẩm mới",
    desc: "Thêm sản phẩm mới vào cửa hàng",
    to: "/admin/products/add",
    category: "Cửa hàng",
  },
  {
    label: "Quản lý danh mục",
    desc: "Quản lý danh mục phân cấp",
    to: "/admin/categories",
    category: "Cửa hàng",
  },
  {
    label: "Quản lý thương hiệu",
    desc: "Quản lý thương hiệu & logo",
    to: "/admin/brands",
    category: "Cửa hàng",
  },
  {
    label: "Quản lý banner",
    desc: "Quản lý banner slider trang chủ",
    to: "/admin/banners",
    category: "Cửa hàng",
  },
  {
    label: "Danh sách Template",
    desc: "Quản lý kho giao diện template",
    to: "/admin/templates",
    category: "Templates",
  },
  {
    label: "Thêm Template mới",
    desc: "Đăng tải giao diện template mới",
    to: "/admin/templates/add",
    category: "Templates",
  },
  {
    label: "Tác giả Template (Creators)",
    desc: "Quản lý tác giả thiết kế template",
    to: "/admin/templates/creators",
    category: "Templates",
  },
  {
    label: "Thẻ Template (Tags)",
    desc: "Quản lý thẻ phân loại template",
    to: "/admin/templates/tags",
    category: "Templates",
  },
  {
    label: "Đơn đặt Template",
    desc: "Theo dõi và xử lý đơn đặt mua template có phí",
    to: "/admin/templates/orders",
    category: "Templates",
  },
  {
    label: "Quản lý đơn hàng",
    desc: "Theo dõi và xử lý đơn hàng",
    to: "/admin/orders",
    category: "Bán hàng",
  },
  {
    label: "Quản lý Ví & Nạp tiền",
    desc: "Xem số dư ví, lệnh nạp PayOS, đối soát và sổ cái biến động",
    to: "/admin/wallets",
    category: "Tài chính",
  },
  {
    label: "Bài viết tin tức",
    desc: "Quản lý bài viết tin tức & công nghệ",
    to: "/admin/blog",
    category: "Nội dung",
  },
  {
    label: "Danh mục bài viết",
    desc: "Chuyên mục bài viết tin tức",
    to: "/admin/blog/categories",
    category: "Nội dung",
  },
  {
    label: "Tác giả bài viết",
    desc: "Quản lý tác giả viết bài",
    to: "/admin/blog/authors",
    category: "Nội dung",
  },
  {
    label: "Bảng giá dịch vụ",
    desc: "Quản lý bảng giá, gói dịch vụ và hạng mục đi kèm",
    to: "/admin/pricing",
    category: "Pricing",
  },
  {
    label: "Liên hệ khách hàng",
    desc: "Xử lý phản hồi & liên hệ khách hàng",
    to: "/admin/contacts",
    category: "Khách hàng",
  },
  {
    label: "Người dùng đã đăng ký",
    desc: "Danh sách tài khoản người dùng",
    to: "/admin/users",
    category: "Khách hàng",
  },
  {
    label: "Trang chủ cửa hàng",
    desc: "Xem giao diện trang chủ khách hàng",
    to: "/",
    category: "Trang web",
  },
];

function AdminLayout({ user, onLogout, children }: AdminLayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    ecommerce: true,
    templates: pathname.startsWith("/admin/templates"),
    blog: pathname.startsWith("/admin/blog"),
    pricing: pathname.startsWith("/admin/pricing"),
  });

  // Header states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Sync dark mode from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("nextadmin_theme");
      const isDark = savedTheme === "dark";
      setDarkMode(isDark);
      if (isDark) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    try {
      localStorage.setItem("nextadmin_theme", nextDark ? "dark" : "light");
    } catch {
      // ignore
    }
    if (nextDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Auto expand active submenu on route change
  useEffect(() => {
    if (
      pathname.startsWith("/admin/products") ||
      pathname.startsWith("/admin/categories") ||
      pathname.startsWith("/admin/brands") ||
      pathname.startsWith("/admin/banners")
    ) {
      setOpenMenus((prev) => ({ ...prev, ecommerce: true }));
    }
    if (pathname.startsWith("/admin/templates")) {
      setOpenMenus((prev) => ({ ...prev, templates: true }));
    }
    if (pathname.startsWith("/admin/blog")) {
      setOpenMenus((prev) => ({ ...prev, blog: true }));
    }
    if (pathname.startsWith("/admin/pricing")) {
      setOpenMenus((prev) => ({ ...prev, pricing: true }));
    }
    setSidebarOpen(false);
  }, [pathname]);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleSubmenu = (key: string) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogoutClick = () => {
    setUserDropdownOpen(false);
    onLogout();
    navigate("/");
  };

  // Determine current page header title & subtitle
  const getPageMeta = () => {
    if (pathname === "/admin") {
      return {
        title: "Tổng quan",
        subtitle: "Thống kê và báo cáo tổng quan hệ thống",
      };
    }
    if (pathname === "/admin/products/add") {
      return { title: "Thêm sản phẩm", subtitle: "Tạo mới thông tin sản phẩm" };
    }
    if (pathname.startsWith("/admin/products/edit")) {
      return {
        title: "Chỉnh sửa sản phẩm",
        subtitle: "Cập nhật thông số kỹ thuật và giá bán",
      };
    }
    if (pathname.startsWith("/admin/products")) {
      return {
        title: "Sản phẩm",
        subtitle: "Quản lý kho hàng & thông số sản phẩm",
      };
    }
    if (pathname.startsWith("/admin/categories")) {
      return {
        title: "Danh mục",
        subtitle: "Quản lý danh mục sản phẩm phân cấp",
      };
    }
    if (pathname.startsWith("/admin/brands")) {
      return {
        title: "Thương hiệu",
        subtitle: "Quản lý thương hiệu đối tác và thứ tự hiển thị",
      };
    }
    if (pathname.startsWith("/admin/banners")) {
      return {
        title: "Banner",
        subtitle: "Quản lý banner slider trang chủ và thứ tự hiển thị",
      };
    }
    if (pathname.startsWith("/admin/orders/")) {
      return {
        title: "Chi tiết đơn hàng",
        subtitle: "Xem danh sách sản phẩm và trạng thái đơn hàng",
      };
    }
    if (pathname.startsWith("/admin/orders")) {
      return { title: "Đơn hàng", subtitle: "Theo dõi và xử lý đơn hàng khách hàng" };
    }
    if (pathname.startsWith("/admin/templates/orders")) {
      return {
        title: "Đơn đặt Template",
        subtitle: "Theo dõi và xử lý yêu cầu đặt mua template có phí từ khách hàng",
      };
    }
    if (pathname.startsWith("/admin/templates/creators")) {
      return {
        title: "Tác giả Template",
        subtitle: "Quản lý các nhà thiết kế / creators cho kho template",
      };
    }
    if (pathname.startsWith("/admin/templates/tags")) {
      return {
        title: "Thẻ Template",
        subtitle: "Quản lý từ khóa / thẻ phân loại template",
      };
    }
    if (pathname.startsWith("/admin/templates/add")) {
      return {
        title: "Thêm Template mới",
        subtitle: "Tạo mới giao diện mẫu cho kho template",
      };
    }
    if (pathname.startsWith("/admin/templates/edit")) {
      return {
        title: "Chỉnh sửa Template",
        subtitle: "Cập nhật thông tin và hình ảnh của template",
      };
    }
    if (pathname.startsWith("/admin/templates")) {
      return {
        title: "Kho Templates",
        subtitle: "Quản lý danh sách template giao diện hiển thị trên trang chủ",
      };
    }
    if (pathname.startsWith("/admin/blog/categories")) {
      return {
        title: "Danh mục bài viết",
        subtitle: "Phân loại và sắp xếp các chủ đề tin tức, bài viết",
      };
    }
    if (pathname.startsWith("/admin/blog/authors")) {
      return {
        title: "Tác giả",
        subtitle: "Quản lý người sáng tạo nội dung và biên tập viên",
      };
    }
    if (pathname.startsWith("/admin/blog")) {
      return {
        title: "Bài viết",
        subtitle: "Đăng tải và quản lý bài viết",
      };
    }
    if (pathname.startsWith("/admin/pricing/")) {
      return {
        title: "Chi tiết bảng giá",
        subtitle: "Quản lý các gói dịch vụ, hạng mục và ưu đãi đi kèm",
      };
    }
    if (pathname.startsWith("/admin/pricing")) {
      return {
        title: "Bảng giá",
        subtitle: "Quản lý các khối bảng giá và gói dịch vụ",
      };
    }
    if (pathname.startsWith("/admin/contacts")) {
      return { title: "Liên hệ", subtitle: "Yêu cầu tư vấn từ khách hàng" };
    }
    if (pathname.startsWith("/admin/wallets")) {
      return {
        title: "Quản lý Ví",
        subtitle: "Theo dõi số dư ví người dùng, lệnh nạp PayOS và biến động số dư",
      };
    }
    if (pathname.startsWith("/admin/users")) {
      return {
        title: "Người dùng",
        subtitle: "Tài khoản đã đăng ký và quyền hạn theo vai trò",
      };
    }
    return { title: "Trang quản trị", subtitle: "Hệ thống quản lý cửa hàng" };
  };

  const pageMeta = getPageMeta();

  const filteredSearchRoutes = QUICK_SEARCH_ROUTES.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.label.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const isExactActive = (path: string) => pathname === path;
  const isPrefixActive = (prefix: string) =>
    pathname === prefix || pathname.startsWith(prefix + "/");

  const navItemClass = (active: boolean) =>
    `group relative flex items-center gap-3 rounded-[7px] px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
      active
        ? "bg-primary/[0.08] text-primary dark:bg-primary/20 dark:text-white font-semibold"
        : "text-gray-600 dark:text-gray-400 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] hover:text-[#111928] dark:hover:text-white"
    }`;

  const subNavItemClass = (active: boolean) =>
    `group relative flex items-center gap-2.5 rounded-[7px] py-2 pl-10 pr-3.5 text-sm font-medium transition-all duration-150 ${
      active
        ? "text-primary dark:text-white font-semibold bg-primary/[0.05] dark:bg-white/[0.06]"
        : "text-gray-500 dark:text-gray-400 hover:text-[#111928] dark:hover:text-white hover:bg-gray-50 dark:hover:bg-[#1F2A37]/50"
    }`;

  return (
    <div className="flex h-screen overflow-hidden bg-[#F7F9FC] dark:bg-[#020D1A] text-[#111928] dark:text-white">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ===================================================================
          SIDEBAR (NextAdmin 290px Fixed Left Sidebar)
         =================================================================== */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-[280px] flex-col overflow-y-hidden border-r border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header / Brand Logo */}
        <div className="flex items-center justify-between gap-2 px-6 py-5.5 pt-6 pb-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
          <Link to="/admin" className="flex items-center gap-3 no-underline">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary text-white shadow-md shadow-primary/25">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-[#111928] dark:text-white">
                Next<span className="text-primary">Admin</span>
              </span>
              <span className="block text-[11px] font-medium text-gray-400 dark:text-gray-400 -mt-0.5">
                Hệ thống quản trị
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="block lg:hidden rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-dark-2"
            aria-label="Đóng thanh bên"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <div className="flex flex-col overflow-y-auto duration-300 ease-linear custom-brand-scrollbar flex-1 px-4 py-5">
          {/* Group 1: MAIN MENU */}
          <div className="mb-6">
            <h3 className="mb-3 ml-3.5 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              MENU CHÍNH
            </h3>

            <ul className="flex flex-col gap-1.5 list-none p-0 m-0">
              {/* Dashboard */}
              <li>
                <Link
                  to="/admin"
                  className={navItemClass(isExactActive("/admin"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <rect x="3" y="3" width="7" height="9" rx="1.5" />
                    <rect x="14" y="3" width="7" height="5" rx="1.5" />
                    <rect x="14" y="12" width="7" height="9" rx="1.5" />
                    <rect x="3" y="16" width="7" height="5" rx="1.5" />
                  </svg>
                  <span>Tổng quan</span>
                  <span className="ml-auto rounded-full bg-primary/10 dark:bg-primary/25 px-2 py-0.5 text-[10px] font-semibold text-primary dark:text-primary-light">
                    Pro
                  </span>
                </Link>
              </li>

              {/* E-Commerce Collapsible Menu */}
              <li>
                <button
                  type="button"
                  onClick={() => toggleSubmenu("ecommerce")}
                  className={`w-full ${navItemClass(
                    isPrefixActive("/admin/products") ||
                      isPrefixActive("/admin/categories") ||
                      isPrefixActive("/admin/brands") ||
                      isPrefixActive("/admin/banners"),
                  )}`}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                    />
                  </svg>
                  <span>Cửa hàng</span>
                  <svg
                    className={`ml-auto w-4 h-4 transition-transform duration-200 ${
                      openMenus.ecommerce ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {openMenus.ecommerce && (
                  <ul className="mt-1.5 flex flex-col gap-1 list-none p-0 m-0">
                    <li>
                      <Link
                        to="/admin/products"
                        className={subNavItemClass(
                          isExactActive("/admin/products") ||
                            pathname.startsWith("/admin/products/edit"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Sản phẩm</span>
                      </Link>
                    </li>
                    {/* <li>
                      <Link
                        to="/admin/products/add"
                        className={subNavItemClass(isExactActive('/admin/products/add'))}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Thêm sản phẩm</span>
                      </Link>
                    </li> */}
                    <li>
                      <Link
                        to="/admin/categories"
                        className={subNavItemClass(
                          isPrefixActive("/admin/categories"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Danh mục</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/brands"
                        className={subNavItemClass(
                          isPrefixActive("/admin/brands"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Thương hiệu</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/banners"
                        className={subNavItemClass(
                          isPrefixActive("/admin/banners"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Banner</span>
                      </Link>
                    </li>
                  </ul>
                )}
              </li>

              {/* Templates Collapsible Menu */}
              <li>
                <button
                  type="button"
                  onClick={() => toggleSubmenu("templates")}
                  className={`w-full ${navItemClass(isPrefixActive("/admin/templates"))}`}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z"
                    />
                  </svg>
                  <span>Templates</span>
                  <svg
                    className={`ml-auto w-4 h-4 transition-transform duration-200 ${
                      openMenus.templates ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {openMenus.templates && (
                  <ul className="mt-1.5 flex flex-col gap-1 list-none p-0 m-0">
                    <li>
                      <Link
                        to="/admin/templates"
                        className={subNavItemClass(
                          isExactActive("/admin/templates") ||
                            pathname.startsWith("/admin/templates/add") ||
                            pathname.startsWith("/admin/templates/edit"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Danh sách Template</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/templates/creators"
                        className={subNavItemClass(
                          isPrefixActive("/admin/templates/creators"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Tác giả (Creators)</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/templates/tags"
                        className={subNavItemClass(
                          isPrefixActive("/admin/templates/tags"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Thẻ (Tags)</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/templates/orders"
                        className={subNavItemClass(
                          isPrefixActive("/admin/templates/orders"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Đơn đặt Template</span>
                      </Link>
                    </li>
                  </ul>
                )}
              </li>

              {/* Orders */}
              <li>
                <Link
                  to="/admin/orders"
                  className={navItemClass(isPrefixActive("/admin/orders"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                    />
                  </svg>
                  <span>Đơn hàng</span>
                </Link>
              </li>

              {/* Wallets */}
              <li>
                <Link
                  to="/admin/wallets"
                  className={navItemClass(isPrefixActive("/admin/wallets"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                    />
                  </svg>
                  <span>Quản lý Ví</span>
                </Link>
              </li>

              {/* Blog & Content Collapsible Menu */}
              <li>
                <button
                  type="button"
                  onClick={() => toggleSubmenu("blog")}
                  className={`w-full ${navItemClass(isPrefixActive("/admin/blog"))}`}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                    />
                  </svg>
                  <span>Bài viết & Tin tức</span>
                  <svg
                    className={`ml-auto w-4 h-4 transition-transform duration-200 ${
                      openMenus.blog ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {openMenus.blog && (
                  <ul className="mt-1.5 flex flex-col gap-1 list-none p-0 m-0">
                    <li>
                      <Link
                        to="/admin/blog"
                        className={subNavItemClass(
                          isExactActive("/admin/blog"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Bài viết</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/blog/categories"
                        className={subNavItemClass(
                          isPrefixActive("/admin/blog/categories"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Danh mục</span>
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/admin/blog/authors"
                        className={subNavItemClass(
                          isPrefixActive("/admin/blog/authors"),
                        )}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                        <span>Tác giả</span>
                      </Link>
                    </li>
                  </ul>
                )}
              </li>

              {/* Pricing */}
              <li>
                <Link
                  to="/admin/pricing"
                  className={navItemClass(isPrefixActive("/admin/pricing"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                    />
                  </svg>
                  <span>Bảng giá</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Group 2: CRM & MANAGEMENT */}
          <div className="mb-6">
            <h3 className="mb-3 ml-3.5 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              KHÁCH HÀNG & TÀI KHOẢN
            </h3>

            <ul className="flex flex-col gap-1.5 list-none p-0 m-0">
              {/* Contacts */}
              <li>
                <Link
                  to="/admin/contacts"
                  className={navItemClass(isPrefixActive("/admin/contacts"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <span>Liên hệ</span>
                </Link>
              </li>

              <li>
                <Link
                  to="/admin/users"
                  className={navItemClass(isPrefixActive("/admin/users"))}
                >
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                  <span>Người dùng</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </aside>

      {/* ===================================================================
          CONTENT AREA (Header + Scrollable Main Viewport)
         =================================================================== */}
      <div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden custom-brand-scrollbar">
        {/* TOP HEADER (NextAdmin Sticky Header) */}
        <header className="sticky top-0 z-30 flex w-full border-b border-[#E6EBF1] dark:border-[#27303E] bg-white/95 dark:bg-[#122031]/95 backdrop-blur-md">
          <div className="flex flex-grow items-center justify-between px-4 py-3.5 md:px-6 2xl:px-10">
            {/* Left: Hamburger + Page Title */}
            <div className="flex items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#1F2A37] text-[#111928] dark:text-white lg:hidden hover:bg-gray-50"
                aria-label="Mở/đóng thanh bên"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>

              <div className="hidden sm:block">
                <h1 className="text-lg font-bold text-[#111928] dark:text-white leading-tight mb-0">
                  {pageMeta.title}
                </h1>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-0">
                  {pageMeta.subtitle}
                </p>
              </div>
            </div>

            {/* Right: Search Bar + Theme Toggle + Notifications + User Profile */}
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              {/* Quick Command Search Bar */}
              <div
                ref={searchRef}
                className="relative hidden md:block w-[260px] xl:w-[330px]"
              >
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m21 21-4.35-4.35"
                      />
                    </svg>
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Tìm kiếm trang, chức năng..."
                    className="w-full rounded-full border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] py-2 pl-10 pr-10 text-sm text-[#111928] dark:text-white placeholder:text-gray-400 focus:border-primary focus:bg-white dark:focus:bg-[#122031] focus:outline-none transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Quick Search Dropdown Results */}
                {searchFocused && (
                  <div className="absolute left-0 right-0 mt-2 rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-dropdown py-2 z-50 max-h-80 overflow-y-auto custom-brand-scrollbar">
                    <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                      Điều hướng nhanh
                    </div>
                    {filteredSearchRoutes.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-gray-500 text-center">
                        Không tìm thấy trang phù hợp.
                      </div>
                    ) : (
                      filteredSearchRoutes.map((item) => (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery("");
                            navigate(item.to);
                          }}
                          className="flex w-full items-center justify-between px-3.5 py-2 text-left hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors"
                        >
                          <div>
                            <div className="text-xs font-semibold text-[#111928] dark:text-white">
                              {item.label}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {item.desc}
                            </div>
                          </div>
                          <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            {item.category}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Theme Toggle (Light / Dark) */}
              <button
                type="button"
                onClick={toggleDarkMode}
                title={
                  darkMode
                    ? "Chuyển sang giao diện Sáng"
                    : "Chuyển sang giao diện Tối"
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-white transition-colors"
                aria-label="Chuyển đổi giao diện"
              >
                {darkMode ? (
                  <svg
                    className="w-5 h-5 text-amber-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                    />
                  </svg>
                )}
              </button>

              {/* Notification Bell Dropdown */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E6EBF1] dark:border-[#27303E] bg-[#F7F9FC] dark:bg-[#1F2A37] text-gray-600 dark:text-gray-300 hover:text-primary dark:hover:text-white transition-colors"
                  aria-label="Thông báo"
                >
                  <span className="absolute right-2 top-2 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#F23030]"></span>
                  </span>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.8}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2.5 w-80 rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-dropdown z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[#E6EBF1] dark:border-[#27303E] px-4 py-3">
                      <span className="text-sm font-bold text-[#111928] dark:text-white">
                        Thông báo
                      </span>
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        Thao tác nhanh
                      </span>
                    </div>
                    <div className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                      <Link
                        to="/admin/orders"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          🧾
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#111928] dark:text-white">
                            Kiểm tra đơn hàng mới
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            Xem và cập nhật trạng thái đơn hàng của khách
                          </div>
                        </div>
                      </Link>
                      <Link
                        to="/admin/contacts"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                          📬
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#111928] dark:text-white">
                            Phản hồi liên hệ khách hàng
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            Quản lý hộp thư tư vấn & hỗ trợ
                          </div>
                        </div>
                      </Link>
                      <Link
                        to="/admin/blog"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 px-4 py-3 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
                          📰
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-[#111928] dark:text-white">
                            Quản lý bài viết Blog
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            Xuất bản tin tức công nghệ & đánh giá
                          </div>
                        </div>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile Dropdown */}
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-3 rounded-full py-1 pl-1 pr-2 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37] transition-colors"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-white shadow-xs">
                    {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </div>
                  <div className="hidden text-left lg:block">
                    <span className="block text-sm font-semibold text-[#111928] dark:text-white leading-tight">
                      {user?.name || "Quản trị viên"}
                    </span>
                    <span className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                      {user?.email || "admin@simpleshop.com"}
                    </span>
                  </div>
                  <svg
                    className={`hidden lg:block w-4 h-4 text-gray-400 transition-transform duration-200 ${
                      userDropdownOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2.5 w-60 rounded-[10px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] shadow-dropdown z-50 overflow-hidden">
                    <div className="border-b border-[#E6EBF1] dark:border-[#27303E] px-4 py-3">
                      <div className="text-sm font-bold text-[#111928] dark:text-white truncate">
                        {user?.name || "Quản trị viên"}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {user?.email || "admin@simpleshop.com"}
                      </div>
                    </div>

                    <div className="p-1.5">
                      <Link
                        to="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37]"
                      >
                        <svg
                          className="w-4 h-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="7"
                            height="7"
                            rx="1"
                            strokeWidth="2"
                          />
                          <rect
                            x="14"
                            y="3"
                            width="7"
                            height="7"
                            rx="1"
                            strokeWidth="2"
                          />
                          <rect
                            x="14"
                            y="14"
                            width="7"
                            height="7"
                            rx="1"
                            strokeWidth="2"
                          />
                          <rect
                            x="3"
                            y="14"
                            width="7"
                            height="7"
                            rx="1"
                            strokeWidth="2"
                          />
                        </svg>
                        Tổng quan hệ thống
                      </Link>
                      <Link
                        to="/admin/users"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37]"
                      >
                        <svg
                          className="w-4 h-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                        Tài khoản người dùng
                      </Link>
                      <Link
                        to="/"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-[7px] px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#F7F9FC] dark:hover:bg-[#1F2A37]"
                      >
                        <svg
                          className="w-4 h-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                          />
                        </svg>
                        Quay lại cửa hàng
                      </Link>
                    </div>

                    <div className="border-t border-[#E6EBF1] dark:border-[#27303E] p-1.5">
                      <button
                        type="button"
                        onClick={handleLogoutClick}
                        className="flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2 text-xs font-semibold text-[#F23030] hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                          />
                        </svg>
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* MAIN VIEWPORT CONTENT */}
        <div className="mx-auto w-full max-w-screen-2xl p-4 md:p-6 2xl:p-10 flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}

export default AdminLayout;
