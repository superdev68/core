import { useState } from "react";
import { Link, NavLink, useNavigate } from "../lib/router";

function Navbar({ user, onLogout, cartCount }) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = () => {
    onLogout();
    setIsOpen(false);
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `block px-3 py-2 rounded-lg text-sm transition-colors ${
      isActive
        ? "text-white font-semibold bg-white/15"
        : "text-white/80 hover:text-white hover:bg-white/10"
    }`;

  return (
    <nav className="bg-primary text-white sticky top-0 z-50 shadow-sm">
      <div className="container">
        <div className="flex flex-wrap items-center justify-between py-3">
          <Link
            className="text-xl font-bold text-white flex items-center"
            to="/"
          >
            <span className="mr-2">🛍️</span>SimpleShop
          </Link>

          <button
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 border border-white/20 focus:outline-none"
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            aria-controls="mainNavbar"
            aria-expanded={isOpen}
            aria-label="Toggle navigation"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {isOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>

          <div
            className={`${
              isOpen ? "block" : "hidden"
            } w-full lg:flex lg:w-auto lg:items-center lg:justify-between lg:flex-1 lg:ml-6 mt-3 lg:mt-0`}
            id="mainNavbar"
          >
            <ul className="flex flex-col lg:flex-row lg:items-center gap-1 mb-3 lg:mb-0">
              <li>
                <NavLink
                  to="/products"
                  className={linkClass}
                  onClick={() => setIsOpen(false)}
                >
                  Products
                </NavLink>
              </li>
              <li>
                <NavLink
                  to="/categories"
                  className={linkClass}
                  onClick={() => setIsOpen(false)}
                >
                  Categories
                </NavLink>
              </li>
              {user?.role === "ADMIN" && (
                <>
                  <li>
                    <NavLink
                      to="/admin"
                      end
                      className={linkClass}
                      onClick={() => setIsOpen(false)}
                    >
                      Admin
                    </NavLink>
                  </li>
                </>
              )}
            </ul>

            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <span className="text-white text-sm mr-1">
                    Hi, {user.name}
                  </span>
                  {user.role === "USER" && (
                    <Link
                      className="px-3 py-1.5 text-sm font-medium rounded-xl border border-white text-white hover:bg-white hover:text-gray-900 transition-colors"
                      to="/orders"
                      onClick={() => setIsOpen(false)}
                    >
                      My Orders
                    </Link>
                  )}
                  <button
                    className="px-3 py-1.5 text-sm font-medium rounded-xl bg-white text-gray-900 hover:bg-gray-100 transition-colors"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  className="px-3 py-1.5 text-sm font-medium rounded-xl border border-white text-white hover:bg-white hover:text-gray-900 transition-colors"
                  to="/login"
                  onClick={() => setIsOpen(false)}
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
