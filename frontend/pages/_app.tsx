import { useEffect, useState } from 'react';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import { useRouter } from 'next/router';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'ckeditor5/ckeditor5.css';
import '../styles/App.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProtectedRoute from '../components/ProtectedRoute';

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('simpleshopUser')) || null;
  } catch {
    return null;
  }
}

function getStoredCart() {
  try {
    return JSON.parse(localStorage.getItem('simpleshopCart')) || [];
  } catch {
    return [];
  }
}

function App({ Component, pageProps }: AppProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [cart, setCart] = useState<any[]>([]);

  // App gốc (main) là SPA đọc localStorage ngay khi khởi tạo -> đọc sau khi mount
  useEffect(() => {
    setUser(getStoredUser());
    setCart(getStoredCart());
    setMounted(true);
    import('bootstrap/dist/js/bootstrap.bundle.min.js' as any);
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem('simpleshopCart', JSON.stringify(cart));
  }, [cart, mounted]);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    localStorage.setItem('simpleshopUser', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('simpleshopUser');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const isAdminRoute = router.pathname === '/admin' || router.pathname.startsWith('/admin/');
  const page = <Component key={router.asPath.split('?')[0]} {...pageProps} user={user} onLogin={handleLogin} />;

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>SimpleShop - E-Commerce</title>
      </Head>
      {mounted && router.isReady ? (
        <div className="app-shell d-flex flex-column min-vh-100">
          <Navbar user={user} cartCount={cartCount} onLogout={handleLogout} />

          <div className="flex-grow-1">
            {isAdminRoute ? (
              <ProtectedRoute user={user} adminOnly>
                {page}
              </ProtectedRoute>
            ) : (
              page
            )}
          </div>

          <Footer />
        </div>
      ) : null}
    </>
  );
}

export default App;
