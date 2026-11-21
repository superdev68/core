import { useEffect, useState, useMemo } from 'react';
import { createCategory, deleteCategory, getCategories, updateCategory } from '../services/api';
import ErrorMessage from '../components/ErrorMessage';
import Loading from '../components/Loading';
import CustomSelect from '../components/CustomSelect';

const emptyForm = { name: '', description: '', parentId: '' };

function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [parentFilter, setParentFilter] = useState('');

  const loadCategories = (keyword = searchTerm, parentId = parentFilter) => {
    setLoading(true);
    const params = {};
    if (keyword) params.keyword = keyword;
    if (parentId) params.parentId = parentId;

    getCategories(params)
      .then((response) => setCategories(response.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load categories.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCategories(searchTerm, parentFilter);
  }, [parentFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadCategories(searchTerm, parentFilter);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description ? form.description.trim() : '',
        parentId: form.parentId ? form.parentId.trim() : null
      };

      if (editingId) {
        await updateCategory(editingId, payload);
      } else {
        await createCategory(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      loadCategories(searchTerm, parentFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save category.');
    }
  };

  const editCategory = (category) => {
    setEditingId(category.id);
    setForm({
      name: category.name || '',
      description: category.description || '',
      parentId: category.parentId || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const removeCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await deleteCategory(id);
      loadCategories(searchTerm, parentFilter);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete category.');
    }
  };

  // Danh sách các categories tiềm năng có thể làm cha khi thêm/sửa
  const availableParents = useMemo(() => {
    return categories.filter((c) => !editingId || c.id !== editingId);
  }, [categories, editingId]);

  const parentOptions = useMemo(() => {
    return [
      { value: '', label: '-- None (Root Category) --' },
      ...availableParents.map((cat) => ({
        value: cat.id,
        label: cat.name
      }))
    ];
  }, [availableParents]);

  const filterOptions = useMemo(() => {
    return [
      { value: '', label: 'All Categories' },
      { value: 'root', label: 'Root Categories Only' },
      ...categories
        .filter((c) => !c.parentId)
        .map((root) => ({
          value: root.id,
          label: `Sub of ${root.name}`
        }))
    ];
  }, [categories]);

  return (
    <main className="container py-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="section-title mb-1">Category Management</h1>
          <p className="text-secondary mb-0">Add, edit, hierarchical organize and delete product categories.</p>
        </div>
      </div>

      <ErrorMessage message={error} />

      <div className="row g-4 align-items-start">
        {/* Form thêm / sửa */}
        <div className="col-lg-5">
          <form onSubmit={handleSubmit} className="card border-0 shadow-sm sticky-top" style={{ top: '2rem' }}>
            <div className="card-body p-4">
              <h5 className="mb-3">{editingId ? 'Edit Category' : 'Add Category'}</h5>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Laptops, Accessories..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Parent Category</label>
                <CustomSelect
                  value={form.parentId}
                  onChange={(val) => setForm({ ...form, parentId: val })}
                  options={parentOptions}
                  placeholder="-- None (Root Category) --"
                  maxHeight="250px"
                  searchable={true}
                />
                <div className="form-text">Choose a parent category to create a subcategory.</div>
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold">Description</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Brief description about this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                ></textarea>
              </div>

              <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update Category' : 'Add Category'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Danh sách categories */}
        <div className="col-lg-7">
          {/* Filter & Search Bar */}
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body p-3">
              <form onSubmit={handleSearchSubmit} className="row g-2 align-items-center">
                <div className="col-sm-6">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Search by name or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="col-sm-4">
                  <CustomSelect
                    size="sm"
                    value={parentFilter}
                    onChange={(val) => setParentFilter(val)}
                    options={filterOptions}
                    placeholder="All Categories"
                    maxHeight="220px"
                    searchable={true}
                  />
                </div>
                <div className="col-sm-2 d-flex gap-1">
                  <button type="submit" className="btn btn-sm btn-primary w-100">
                    Filter
                  </button>
                </div>
              </form>
            </div>
          </div>

          {loading ? (
            <Loading />
          ) : categories.length === 0 ? (
            <div className="card border-0 shadow-sm p-4 text-center text-muted">
              No categories found.
            </div>
          ) : (
            <div className="table-responsive bg-white rounded-4 shadow-sm">
              <table className="table align-middle mb-0 table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Parent</th>
                    <th>Products</th>
                    <th>Description</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <div className="fw-semibold text-dark">{category.name}</div>
                        <small className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>
                          {category.id.substring(0, 8)}...
                        </small>
                      </td>
                      <td>
                        {category.parentName ? (
                          <span className="badge bg-light text-dark border">
                            📁 {category.parentName}
                          </span>
                        ) : (
                          <span className="text-muted small">Root</span>
                        )}
                      </td>
                      <td>
                        <span className="badge bg-secondary-subtle text-secondary border">
                          {category.productCount || 0} items
                        </span>
                      </td>
                      <td style={{ maxWidth: '180px' }} className="text-truncate" title={category.description}>
                        {category.description || <span className="text-muted small">—</span>}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => editCategory(category)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => removeCategory(category.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default AdminCategories;
