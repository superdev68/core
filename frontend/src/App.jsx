import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import Categories from './pages/Categories';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import AdminProducts from './pages/AdminProducts';
import AddProduct from './pages/AddProduct';
import EditProduct from './pages/EditProduct';
import AdminCategories from './pages/AdminCategories';
import AdminOrders from './pages/AdminOrders';
import AdminOrderDetails from './pages/AdminOrderDetails';
import AdminUsers from './pages/AdminUsers';
import AdminContacts from './pages/AdminContacts';
import AdminBrands from './pages/AdminBrands';
import AdminBlogPosts from './pages/AdminBlogPosts';
import AdminBlogCategories from './pages/AdminBlogCategories';
import AdminBlogAuthors from './pages/AdminBlogAuthors';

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

function App() {
  const [user, setUser] = useState(getStoredUser);
  const [cart, setCart] = useState(getStoredCart);

  useEffect(() => {
    localStorage.setItem('simpleshopCart', JSON.stringify(cart));
  }, [cart]);

  const handleLogin = (loggedInUser) => {
    setUser(loggedInUser);
    localStorage.setItem('simpleshopUser', JSON.stringify(loggedInUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('simpleshopUser');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="app-shell d-flex flex-column min-vh-100">
      <Navbar user={user} cartCount={cartCount} onLogout={handleLogout} />

      <div className="flex-grow-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/login" element={<Login onLogin={handleLogin} />} />

          <Route element={<ProtectedRoute user={user} adminOnly />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/products/add" element={<AddProduct />} />
            <Route path="/admin/products/edit/:id" element={<EditProduct />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/contacts" element={<AdminContacts />} />
            <Route path="/admin/brands" element={<AdminBrands />} />
            <Route path="/admin/blog" element={<AdminBlogPosts />} />
            <Route path="/admin/blog/categories" element={<AdminBlogCategories />} />
            <Route path="/admin/blog/authors" element={<AdminBlogAuthors />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>

      <Footer />
    </div>
  );
}

export default App;
