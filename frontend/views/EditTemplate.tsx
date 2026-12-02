import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from '../lib/router';
import {
  getAdminTemplate,
  getAdminTemplateCreators,
  getAdminTemplateTags,
  getCategories,
  updateTemplate,
} from '../services/api';
import TemplateForm from '../components/TemplateForm';
import Loading from '../components/Loading';
import ToastNotify, { useToast } from '../components/ToastNotify';

function EditTemplate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<any>(null);
  const [categories, setCategories] = useState([]);
  const [creators, setCreators] = useState([]);
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const { notify, showNotify, closeNotify } = useToast();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      getAdminTemplate(id),
      getCategories(),
      getAdminTemplateCreators(),
      getAdminTemplateTags(),
    ])
      .then(([tplRes, catRes, creatorRes, tagRes]) => {
        setTemplate(tplRes.data);
        setCategories(Array.isArray(catRes.data) ? catRes.data : []);
        setCreators(Array.isArray(creatorRes.data) ? creatorRes.data : []);
        setTags(Array.isArray(tagRes.data) ? tagRes.data : []);
      })
      .catch(() => showNotify('Không thể tải thông tin template.', 'error'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (data: any) => {
    try {
      await updateTemplate(id, data);
      navigate('/admin/templates', {
        state: {
          notify: {
            message: `Đã cập nhật template "${data.title}" thành công!`,
            type: 'success',
          },
        },
      });
    } catch (err: any) {
      showNotify(err?.response?.data?.message || 'Không thể cập nhật template.', 'error');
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
            <span className="text-primary font-semibold">Chỉnh sửa</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#111928] dark:text-white">
            Chỉnh sửa Template
          </h2>
        </div>

        <Link to="/admin/templates" className="na-btn-outline self-start sm:self-auto">
          ← Quay lại danh sách
        </Link>
      </div>

      <ToastNotify notify={notify} onClose={closeNotify} />

      {loading ? (
        <Loading />
      ) : template ? (
        <TemplateForm
          categories={categories}
          creators={creators}
          tags={tags}
          initialTemplate={template}
          onSubmit={handleSubmit}
          submitLabel="Cập nhật Template"
        />
      ) : (
        <div className="na-card p-8 text-center text-gray-500">
          Không tìm thấy template cần chỉnh sửa.
        </div>
      )}
    </div>
  );
}

export default EditTemplate;
