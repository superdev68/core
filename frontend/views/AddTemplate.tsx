import { useEffect, useState } from 'react';
import { Link, useNavigate } from '../lib/router';
import {
  createTemplate,
  getAdminTemplateCreators,
  getAdminTemplateTags,
  getCategories,
} from '../services/api';
import TemplateForm from '../components/TemplateForm';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';

function AddTemplate() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [creators, setCreators] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    Promise.all([getCategories(), getAdminTemplateCreators(), getAdminTemplateTags()])
      .then(([catRes, creatorRes, tagRes]) => {
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setCreators(Array.isArray(creatorRes.data) ? creatorRes.data : []);
        setTags(Array.isArray(tagRes.data) ? tagRes.data : []);
      })
      .catch(() => showNotify('Không thể tải dữ liệu danh mục / tác giả / thẻ.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (data: any) => {
    try {
      await createTemplate(data);
      navigate('/admin/templates', {
        state: {
          notify: {
            message: `Đã thêm template "${data.title}" thành công!`,
            type: 'success',
          },
        },
      });
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Không thể tạo template.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
            <Link to="/admin" className="hover:text-primary">Tổng quan</Link>
            <span>/</span>
            <Link to="/admin/templates" className="hover:text-primary">Templates</Link>
            <span>/</span>
            <span className="text-primary font-semibold">Thêm mới</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">Thêm Template mới</h2>
        </div>

        <Link to="/admin/templates" className="na-btn-outline self-start sm:self-auto">
          ← Quay lại danh sách
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : (
        <TemplateForm
          categories={categories}
          creators={creators}
          tags={tags}
          onSubmit={handleSubmit}
          submitLabel="Tạo Template"
        />
      )}
    </div>
  );
}

export default AddTemplate;
