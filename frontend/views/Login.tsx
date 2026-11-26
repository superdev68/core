import { useState } from 'react';
import { useLocation, useNavigate } from '../lib/router';
import { loginUser } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';

function Login({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
          'Login failed. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container py-10">
      <div className="flex justify-center">
        <div className="w-full md:w-7/12 lg:w-5/12">
          <div className="bg-white rounded-2xl border-0 shadow-sm">
            <div className="p-6 md:p-8">
              <h1 className="text-2xl font-bold mb-2">Welcome back</h1>
              <p className="text-gray-500 mb-4">Login to continue shopping.</p>
              <ErrorMessage message={error} />
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <input
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                  <input
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                </div>
                <button
                  className="w-full py-2.5 px-4 rounded-xl font-medium bg-primary hover:bg-primary-hover text-white transition-colors disabled:opacity-60"
                  disabled={loading}
                >
                  {loading ? 'Logging in...' : 'Login'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Login;
