import { useEffect, useState } from "react";
import type { AppProps } from "next/app";
import Head from "next/head";
import { useRouter } from "next/router";
import "ckeditor5/ckeditor5.css";
import "../styles/App.css";
import Navbar from "../components/Navbar";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminLayout from "../components/AdminLayout";

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("simpleshopUser")) || null;
  } catch {
    return null;
  }
}

function getStoredCart() {
  try {
    return JSON.parse(localStorage.getItem("simpleshopCart")) || [];
  } catch {
    return [];
  }
}

function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);

  // Khi mở trang từ dist/index.html (Nginx SPA fallback), đồng bộ lại Next.js router với URL thực tế trên trình duyệt
  useEffect(() => {
    if (!mounted || !router.isReady) return;
    const browserPath = window.location.pathname;
    if (
      router.pathname === "/" &&
      browserPath !== "/" &&
      browserPath !== "/index.html"
    ) {
      router.replace(
        browserPath + window.location.search + window.location.hash,
      );
    }
  }, [mounted, router.isReady]);

  useEffect(() => {
    setUser(getStoredUser());
    setCart(getStoredCart());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem("simpleshopCart", JSON.stringify(cart));
  }, [cart, mounted]);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    localStorage.setItem("simpleshopUser", JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("simpleshopUser");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const isAdminRoute =
    router.pathname === "/admin" || router.pathname.startsWith("/admin/");
  const isLoginRoute =
    router.pathname === "/login" || router.asPath.split("?")[0] === "/login";
  const page = (
    <Component
      key={router.asPath.split("?")[0]}
      {...pageProps}
      user={user}
      onLogin={handleLogin}
    />
  );

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>
          {isAdminRoute
            ? "NextAdmin — SimpleShop Admin Dashboard"
            : isLoginRoute
              ? "Đăng nhập — SimpleShop"
              : "SimpleShop - E-Commerce"}
        </title>
      </Head>
      {mounted && router.isReady ? (
        isAdminRoute ? (
          <ProtectedRoute user={user} adminOnly>
            <AdminLayout user={user} onLogout={handleLogout}>
              {page}
            </AdminLayout>
          </ProtectedRoute>
        ) : isLoginRoute ? (
          <div className="app-shell flex flex-col min-h-screen justify-center">
            {page}
          </div>
        ) : (
          <div className="app-shell flex flex-col min-h-screen">
            <Navbar user={user} cartCount={cartCount} onLogout={handleLogout} />
            <div className="flex-grow">{page}</div>
          </div>
        )
      ) : null}
    </>
  );
}

export default App;
