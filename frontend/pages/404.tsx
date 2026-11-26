import { Navigate } from '../lib/router';

// Giống route "*" của main: mọi đường dẫn không tồn tại -> về trang chủ
export default function NotFound() {
  return <Navigate to="/" replace />;
}
