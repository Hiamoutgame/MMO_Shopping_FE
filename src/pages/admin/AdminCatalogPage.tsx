import { ProductImages } from './ProductImages';
import { uploadImages } from './uploadImages';
import { catalogApi } from '../../common/apis/catalogApi';
import { useEffect, useState } from 'react';
import { adminCatalogApi } from '../../common/apis/adminApi';
import type {
  AdminCategoryDto,
  AdminProductDto,
  AdminProductQuery,
  AdminVariantDto,
  CreateProductRequest,
  CreateVariantRequest,
  FulfillmentType,
  ProductStatus,
  UpdateProductRequest,
  UpdateVariantRequest,
  VariantStatus,
} from '../../common/models/admin';
import {
  getAdminErrorMessage,
  optionalNumber,
  optionalString,
} from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { booleanTone, orderStatusTone } from '../../common/libs/adminStatus';
import {
  CATALOG_ACTIVE_STATUS_LABELS,
  FULFILLMENT_TYPE_LABELS,
  labelOf,
  PRODUCT_STATUS_LABELS,
} from '../../common/libs/labels';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Pagination } from '../../components/Pagination/Pagination';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from '../../components/AdminForm/AdminForm';
import { ShortId } from '../../components/ShortId/ShortId';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const PRODUCT_STATUSES: ProductStatus[] = ['ACTIVE', 'INACTIVE', 'DRAFT', 'ARCHIVED'];
const VARIANT_STATUSES: VariantStatus[] = ['ACTIVE', 'INACTIVE'];
const FULFILLMENT_TYPES: FulfillmentType[] = ['AUTO', 'MANUAL', 'EXTERNAL'];
const TIKTOK_CATEGORY_SLUG = 'san-pham-tiktok';

const FIXED_CATEGORY_FALLBACKS: Array<{ slug: string; name: string }> = [
  { slug: 'san-pham-tiktok', name: 'Sản phẩm TikTok' },
  { slug: 'san-pham-buff-tuong-tac', name: 'Sản phẩm Buff tương tác' },
];

type ModalMode =
  | 'product-create'
  | 'product-edit'
  | 'product-detail'
  | 'variant-create'
  | 'variant-edit'
  | null;

interface ProductFormState {
  name: string;
  slug: string;
  description: string;
  imageUrls: string[];
  categoryIds: string[];
  primaryCategoryId: string;
  status: ProductStatus;
}

interface VariantFormState {
  sku: string;
  name: string;
  price: string;
  currency: string;
  status: VariantStatus;
  fulfillmentType: FulfillmentType;
  warrantyDays: string;
}

const emptyProductForm: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  imageUrls: [],
  categoryIds: [],
  primaryCategoryId: '',
  status: 'DRAFT',
};

const emptyVariantForm: VariantFormState = {
  sku: '',
  name: '',
  price: '',
  currency: 'VND',
  status: 'ACTIVE',
  fulfillmentType: 'AUTO',
  warrantyDays: '',
};

function productToForm(product: AdminProductDto): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    description: product.description || '',
    imageUrls: product.imageUrls ?? [],
    categoryIds: product.categories.map((category) => category.id),
    primaryCategoryId: product.primaryCategory?.id || '',
    status: product.status,
  };
}

function variantToForm(variant: AdminVariantDto): VariantFormState {
  return {
    sku: variant.sku,
    name: variant.name,
    price: variant.price,
    currency: variant.currency,
    status: variant.status,
    fulfillmentType: variant.fulfillmentType,
    warrantyDays: variant.warrantyDays === null ? '' : String(variant.warrantyDays),
  };
}

function toProductPayload(form: ProductFormState): CreateProductRequest | UpdateProductRequest {
  const categoryIds = Array.from(new Set(form.categoryIds.filter(Boolean)));
  const primaryId = form.primaryCategoryId.trim();
  return {
    name: optionalString(form.name),
    slug: optionalString(form.slug),
    description: form.description.trim(),
    imageUrls: form.imageUrls,
    categoryIds,
    primaryCategoryId: primaryId && categoryIds.includes(primaryId) ? primaryId : null,
    status: form.status,
  };
}

function toCreateVariantPayload(form: VariantFormState): CreateVariantRequest {
  return {
    sku: form.sku.trim(),
    name: form.name.trim(),
    price: form.price.trim(),
    currency: optionalString(form.currency),
    status: form.status,
    fulfillmentType: form.fulfillmentType,
    warrantyDays: optionalNumber(form.warrantyDays) ?? null,
  };
}

function toUpdateVariantPayload(form: VariantFormState): UpdateVariantRequest {
  return {
    name: optionalString(form.name),
    price: optionalString(form.price),
    status: form.status,
    fulfillmentType: form.fulfillmentType,
    warrantyDays: optionalNumber(form.warrantyDays) ?? null,
  };
}

export default function AdminCatalogPage() {
  const [products, setProducts] = useState<AdminProductDto[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<AdminCategoryDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<AdminProductDto | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<AdminVariantDto | null>(null);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm);
  const [variantForm, setVariantForm] = useState<VariantFormState>(emptyVariantForm);
  const [photos, setPhotos] = useState<(File | string)[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<AdminProductDto | null>(null);
  const [deletingVariant, setDeletingVariant] = useState<AdminVariantDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void adminCatalogApi
      .categories({ page: 1, pageSize: 100 })
      .then((res) => {
        if (!cancelled) setCategoryOptions(res.items);
      })
      .catch(() => {
        if (!cancelled) setCategoryOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    const query: AdminProductQuery = { page, pageSize: PAGE_SIZE };
    if (appliedSearch) query.search = appliedSearch;
    if (statusFilter) query.status = statusFilter as ProductStatus;
    if (categoryFilter) query.categoryId = categoryFilter;

    adminCatalogApi
      .products(query)
      .then((res) => {
        if (!cancelled) {
          // Ẩn sản phẩm nội bộ buff-* để chỉ quản lý Sản phẩm TikTok tại đây.
          setProducts(res.items.filter((item) => !item.slug.startsWith('buff-')));
          setTotalPages(res.totalPages);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách sản phẩm.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appliedSearch, categoryFilter, page, reloadKey, setError, setLoading, statusFilter]);

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setAppliedSearch(search.trim());
    reload();
  };

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openCreateProduct = () => {
    const tiktokCat = categoryOptions.find((category) => category.slug === TIKTOK_CATEGORY_SLUG);
    setPhotos(null);
    setSelectedProduct(null);
    setModalError(null);
    setProductForm({
      ...emptyProductForm,
      categoryIds: tiktokCat ? [tiktokCat.id] : [],
      primaryCategoryId: tiktokCat?.id ?? '',
    });
    setModalMode('product-create');
  };

  const openProduct = async (product: AdminProductDto, mode: 'product-detail' | 'product-edit') => {
    setPhotos(null);
    setModalMode(mode);
    setModalError(null);
    setSelectedProduct(product);
    setProductForm(productToForm(product));
    try {
      const res = await adminCatalogApi.product(product.id);
      setSelectedProduct(res.product);
      setProductForm(productToForm(res.product));
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể tải chi tiết sản phẩm.'));
    }
  };

  const saveProduct = async () => {
    setSaving(true);
    setModalError(null);
    try {
      const payload = toProductPayload(productForm);
      if (photos) payload.imageUrls = await uploadImages(photos);
      if (modalMode === 'product-create') {
        await adminCatalogApi.createProduct(payload as CreateProductRequest);
      } else if (modalMode === 'product-edit' && selectedProduct) {
        await adminCatalogApi.updateProduct(selectedProduct.id, payload);
      }
      catalogApi.clearCache();
      setModalMode(null);
      reload();
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể lưu sản phẩm.'));
    } finally {
      setSaving(false);
    }
  };

  const openVariantCreate = (product: AdminProductDto) => {
    setSelectedProduct(product);
    setSelectedVariant(null);
    setModalError(null);
    setVariantForm(emptyVariantForm);
    setModalMode('variant-create');
  };

  const openVariantEdit = (product: AdminProductDto, variant: AdminVariantDto) => {
    setSelectedProduct(product);
    setSelectedVariant(variant);
    setModalError(null);
    setVariantForm(variantToForm(variant));
    setModalMode('variant-edit');
  };

  const saveVariant = async () => {
    if (!selectedProduct) return;
    setSaving(true);
    setModalError(null);
    try {
      if (modalMode === 'variant-create') {
        await adminCatalogApi.createVariant(selectedProduct.id, toCreateVariantPayload(variantForm));
      } else if (modalMode === 'variant-edit' && selectedVariant) {
        await adminCatalogApi.updateVariant(selectedVariant.id, toUpdateVariantPayload(variantForm));
      }
      const res = await adminCatalogApi.product(selectedProduct.id);
      setSelectedProduct(res.product);
      setProducts((current) =>
        current.map((product) => (product.id === res.product.id ? res.product : product)),
      );
      setModalMode('product-detail');
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể lưu phân loại.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      if (deletingVariant && selectedProduct) {
        await adminCatalogApi.deleteVariant(deletingVariant.id);
        const res = await adminCatalogApi.product(selectedProduct.id);
        setSelectedProduct(res.product);
        setProducts((current) =>
          current.map((product) => (product.id === res.product.id ? res.product : product)),
        );
      } else if (deletingProduct) {
        await adminCatalogApi.deleteProduct(deletingProduct.id);
        reload();
      }
      setDeletingProduct(null);
      setDeletingVariant(null);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa mục đã chọn.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const categorySelectOptions = [
    { label: 'Không có', value: '' },
    ...categoryOptions.map((category) => ({
      label: category.name,
      value: category.id,
    })),
  ];

  const primaryCategorySelectOptions = [
    { label: 'Không có', value: '' },
    ...categoryOptions
      .filter((category) => productForm.categoryIds.includes(category.id))
      .map((category) => ({
        label: category.name,
        value: category.id,
      })),
  ];

  const toggleProductCategory = (categoryId: string) => {
    setProductForm((current) => {
      const exists = current.categoryIds.includes(categoryId);
      const nextIds = exists
        ? current.categoryIds.filter((id) => id !== categoryId)
        : [...current.categoryIds, categoryId];
      const nextPrimary =
        current.primaryCategoryId && nextIds.includes(current.primaryCategoryId)
          ? current.primaryCategoryId
          : '';
      return {
        ...current,
        categoryIds: nextIds,
        primaryCategoryId: nextPrimary,
      };
    });
  };

  const isProductModal =
    modalMode === 'product-create' || modalMode === 'product-edit' || modalMode === 'product-detail';
  const isVariantModal = modalMode === 'variant-create' || modalMode === 'variant-edit';

  const fixedCategoryBadges =
    categoryOptions.length > 0
      ? categoryOptions.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))
      : FIXED_CATEGORY_FALLBACKS.map((c) => ({ id: c.slug, name: c.name, slug: c.slug }));

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Sản phẩm TikTok</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý sản phẩm TikTok và các phân loại bán. Dịch vụ Buff tương tác được quản lý riêng ở mục Buff tương tác.
          </p>
        </div>
        <Button size="sm" onClick={openCreateProduct}>
          Tạo sản phẩm
        </Button>
      </header>

      <section className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#0B1020] px-4 py-3 text-xs">
        <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
          Danh mục cố định:
        </span>
        {fixedCategoryBadges.map((cat) => (
          <span
            key={cat.id}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#07080D] px-2.5 py-1 text-[#DCE4F8]"
          >
            <span className="font-semibold">{cat.name}</span>
            <span className="font-mono text-[10px] text-[#566079]">({cat.slug})</span>
          </span>
        ))}
      </section>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-4">
        <AdminField
          label="Tìm kiếm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          placeholder="tên, đường dẫn, SKU"
        />
        <AdminSelectField
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...PRODUCT_STATUSES.map((status) => ({
              label: labelOf(PRODUCT_STATUS_LABELS, status),
              value: status,
            })),
          ]}
        />
        <AdminSelectField
          label="Danh mục"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          options={[{ label: 'Tất cả danh mục', value: '' }, ...categorySelectOptions.slice(1)]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : products.length === 0 ? (
        <AdminEmpty title="Chưa có sản phẩm" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[900px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Tên</th>
                <th className="px-4 py-3 font-semibold">Đường dẫn (slug)</th>
                <th className="px-4 py-3 font-semibold">Danh mục</th>
                <th className="px-4 py-3 font-semibold">Phân loại</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Cập nhật lúc</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                    <ShortId value={product.id} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-[#DCE4F8]">{product.name}</div>
                    <div className="text-[11px] text-[#566079]">
                      {product.variants.length
                        ? formatCurrency(product.variants[0].price)
                        : 'Chưa có giá'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">{product.slug}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {product.primaryCategory?.name || product.categories[0]?.name || '-'}
                  </td>
                  <td className="px-4 py-3 text-[#DCE4F8]">{product.variants.length}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={orderStatusTone(product.status)} label={labelOf(PRODUCT_STATUS_LABELS, product.status)} />
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(product.updatedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button type="button" onClick={() => void openProduct(product, 'product-detail')} className="text-[12px] font-bold text-[#0EA5FF] hover:underline">
                        Xem
                      </button>
                      <button type="button" onClick={() => void openProduct(product, 'product-edit')} className="text-[12px] font-bold text-[#35FFB1] hover:underline">
                        Sửa
                      </button>
                      <button type="button" onClick={() => setDeletingProduct(product)} className="text-[12px] font-bold text-[#FF5C5C] hover:underline">
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={changePage} />

      <AdminModal
        open={isProductModal}
        title={modalMode === 'product-create' ? 'Tạo sản phẩm' : modalMode === 'product-edit' ? 'Sửa sản phẩm' : 'Chi tiết sản phẩm'}
        onClose={() => {
          setModalMode(null);
          setModalError(null);
        }}
        footer={
          modalMode === 'product-detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveProduct()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {modalError && (
          <p role="alert" className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">
            {modalError}
          </p>
        )}

        {modalMode === 'product-detail' && selectedProduct ? (
          <div className="flex flex-col gap-5">
            <AdminDetailGrid
              items={[
                { label: 'ID', value: <ShortId value={selectedProduct.id} /> },
                { label: 'Tên', value: selectedProduct.name },
                { label: 'Đường dẫn (slug)', value: selectedProduct.slug },
                { label: 'Trạng thái', value: labelOf(PRODUCT_STATUS_LABELS, selectedProduct.status) },
                { label: 'Danh mục chính', value: selectedProduct.primaryCategory?.name },
                { label: 'Cập nhật lúc', value: formatDateTime(selectedProduct.updatedAt) },
              ]}
            />
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14px] font-bold text-white">Phân loại</h3>
                <Button size="sm" onClick={() => openVariantCreate(selectedProduct)}>
                  Tạo phân loại
                </Button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full min-w-[700px] text-left text-[12px]">
                  <thead className="bg-[#07080D] text-[10px] uppercase text-[#566079]">
                    <tr>
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Tên</th>
                      <th className="px-3 py-2">Giá</th>
                      <th className="px-3 py-2">Cách giao hàng</th>
                      <th className="px-3 py-2">Trạng thái</th>
                      <th className="px-3 py-2 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {selectedProduct.variants.map((variant) => (
                      <tr key={variant.id}>
                        <td className="px-3 py-2 text-[#94A3B8]">
                          <ShortId value={variant.id} />
                        </td>
                        <td className="px-3 py-2 font-mono text-[#94A3B8]">{variant.sku}</td>
                        <td className="px-3 py-2 text-[#DCE4F8]">{variant.name}</td>
                        <td className="px-3 py-2 font-mono text-[#DCE4F8]">{formatCurrency(variant.price)}</td>
                        <td className="px-3 py-2 text-[#94A3B8]">{labelOf(FULFILLMENT_TYPE_LABELS, variant.fulfillmentType)}</td>
                        <td className="px-3 py-2">
                          <StatusBadge tone={booleanTone(variant.status === 'ACTIVE')} label={labelOf(CATALOG_ACTIVE_STATUS_LABELS, variant.status)} />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex justify-end gap-3">
                            <button type="button" onClick={() => openVariantEdit(selectedProduct, variant)} className="font-bold text-[#35FFB1] hover:underline">
                              Sửa
                            </button>
                            <button type="button" onClick={() => setDeletingVariant(variant)} className="font-bold text-[#FF5C5C] hover:underline">
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AdminField label="Tên" value={productForm.name} onChange={(e) => setProductForm((current) => ({ ...current, name: e.target.value }))} />
            <AdminField label="Đường dẫn (slug)" value={productForm.slug} onChange={(e) => setProductForm((current) => ({ ...current, slug: e.target.value }))} />
            <AdminSelectField label="Trạng thái" value={productForm.status} onChange={(e) => setProductForm((current) => ({ ...current, status: e.target.value as ProductStatus }))} options={PRODUCT_STATUSES.map((status) => ({ label: labelOf(PRODUCT_STATUS_LABELS, status), value: status }))} />
            <AdminSelectField label="Danh mục chính" value={productForm.primaryCategoryId} onChange={(e) => setProductForm((current) => ({ ...current, primaryCategoryId: e.target.value }))} options={primaryCategorySelectOptions} />
            <AdminTextAreaField className="md:col-span-2" label="Mô tả" value={productForm.description} onChange={(e) => setProductForm((current) => ({ ...current, description: e.target.value }))} />
            <ProductImages original={productForm.imageUrls} draft={photos} onChange={setPhotos} disabled={saving} />
            <div className="flex flex-col gap-2 md:col-span-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Danh mục áp dụng
              </span>
              {categoryOptions.length === 0 ? (
                <p className="rounded-xl border border-white/10 bg-[#070B14] px-3 py-2.5 text-xs text-[#94A3B8]">
                  Chưa tải được danh mục cố định từ máy chủ; hệ thống sẽ tự gắn Sản phẩm TikTok nếu không chọn.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-[#070B14] p-3 sm:grid-cols-2">
                  {categoryOptions.map((category) => {
                    const checked = productForm.categoryIds.includes(category.id);
                    return (
                      <label
                        key={category.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/5 px-2.5 py-2 text-xs text-[#E2E8F0] transition-colors hover:bg-white/5"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProductCategory(category.id)}
                          className="h-4 w-4 accent-sky-400"
                        />
                        <span className="truncate font-medium">{category.name}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={isVariantModal}
        title={modalMode === 'variant-create' ? 'Tạo phân loại' : 'Sửa phân loại'}
        onClose={() => {
          setModalMode('product-detail');
          setModalError(null);
        }}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setModalMode('product-detail')} disabled={saving}>
              Hủy
            </Button>
            <Button size="sm" onClick={() => void saveVariant()} disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </>
        }
      >
        {modalError && (
          <p role="alert" className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">
            {modalError}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {modalMode === 'variant-create' && (
            <AdminField label="SKU" value={variantForm.sku} onChange={(e) => setVariantForm((current) => ({ ...current, sku: e.target.value }))} />
          )}
          <AdminField label="Tên" value={variantForm.name} onChange={(e) => setVariantForm((current) => ({ ...current, name: e.target.value }))} />
          <AdminField label="Giá" value={variantForm.price} onChange={(e) => setVariantForm((current) => ({ ...current, price: e.target.value }))} />
          <AdminField label="Tiền tệ" value={variantForm.currency} onChange={(e) => setVariantForm((current) => ({ ...current, currency: e.target.value }))} disabled={modalMode === 'variant-edit'} />
          <AdminSelectField label="Trạng thái" value={variantForm.status} onChange={(e) => setVariantForm((current) => ({ ...current, status: e.target.value as VariantStatus }))} options={VARIANT_STATUSES.map((status) => ({ label: labelOf(CATALOG_ACTIVE_STATUS_LABELS, status), value: status }))} />
          <AdminSelectField label="Cách giao hàng" value={variantForm.fulfillmentType} onChange={(e) => setVariantForm((current) => ({ ...current, fulfillmentType: e.target.value as FulfillmentType }))} options={FULFILLMENT_TYPES.map((type) => ({ label: labelOf(FULFILLMENT_TYPE_LABELS, type), value: type }))} />
          <AdminField label="Số ngày bảo hành" value={variantForm.warrantyDays} onChange={(e) => setVariantForm((current) => ({ ...current, warrantyDays: e.target.value }))} />
        </div>
      </AdminModal>

      <ConfirmDialog
        open={deletingProduct !== null || deletingVariant !== null}
        title="Xóa mục đã chọn"
        description={`Xác nhận xóa ${deletingProduct?.name || deletingVariant?.name || 'mục này'}?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeletingProduct(null);
          setDeletingVariant(null);
        }}
      />
    </div>
  );
}
