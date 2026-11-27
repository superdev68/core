import { useState } from 'react';
import { Link, useLocation, useNavigate } from '../lib/router';
import { loginUser } from '../services/api';
import { HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';

function Login({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (event) =>
    setForm({ ...form, [event.target.name]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await loginUser(form);
      onLogin(response.data);
      const destination =
        location.state?.from ||
        (response.data.role === 'ADMIN' ? '/admin' : '/');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Email hoặc mật khẩu không chính xác. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center my-8 md:my-12 px-4">
      <div className="w-full md:w-[50%] max-w-[500px] border-2 bg-palette-card border-gainsboro shadow-lg py-6 px-6 md:px-8 rounded-lg">
        <h2 className="text-lg md:text-2xl font-bold text-gray-800">Đăng nhập</h2>
        <p className="mt-4 mb-2 text-gray-700">
          Xin chào!
          <br />
          <span className="inline-block text-palette-mute text-[12px] mt-2 bg-palette-fill p-2 rounded">
            Chào mừng bạn đến với hệ thống quản trị! Hãy đăng nhập để tiếp tục.
          </span>
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mt-8">
            <div className="relative mb-8">
              <label
                className="absolute -top-[30%] left-3 bg-palette-card p-[0.3rem] whitespace-nowrap text-sm text-gray-700 select-none z-10"
                htmlFor="email"
              >
                <span className="text-rose-700 mx-1 mt-1">*</span>
                Email
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="Vui lòng nhập email"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                required
                className="w-full py-4 px-6 focus:outline-none focus:border-palette-primary border-[1px] border-gainsboro bg-palette-card outline-none rounded-lg shadow-md transition-colors text-sm md:text-base text-gray-800 placeholder:text-gray-400"
              />
            </div>

            <div className="relative mb-8">
              <label
                className="absolute -top-[30%] left-3 bg-palette-card p-[0.3rem] whitespace-nowrap text-sm text-gray-700 select-none z-10"
                htmlFor="password"
              >
                <span className="text-rose-700 mx-1 mt-1">*</span>
                Mật khẩu
              </label>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Vui lòng nhập mật khẩu"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                required
                className="w-full py-4 px-6 focus:outline-none focus:border-palette-primary pr-12 border-[1px] border-gainsboro bg-palette-card outline-none rounded-lg shadow-md transition-colors text-sm md:text-base text-gray-800 placeholder:text-gray-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 -translate-y-1/2 right-4 text-palette-mute hover:text-gray-700 p-1 focus:outline-none transition-colors"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? (
                  <HiOutlineEyeOff className="w-5 h-5" />
                ) : (
                  <HiOutlineEye className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <span className="text-rose-600 block -mt-4 mb-4 text-sm font-medium">
              {error}
            </span>
          )}

          <button
            type="submit"
            disabled={loading}
            className="bg-palette-primary hover:bg-palette-primary-hover active:scale-[0.99] w-full py-4 rounded-lg text-palette-side text-lg md:text-xl shadow-lg font-medium transition-all duration-200 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <Link
          to="/"
          className="block my-4 text-center hover:opacity-80 transition-opacity"
        >
          <span className="text-sm text-palette-mute">
            Quay lại{' '}
          </span>
          <span className="text-sm text-cyan-600 underline font-medium">
            Trang chủ cửa hàng
          </span>
        </Link>
      </div>
    </div>
  );
}

export default Login;
