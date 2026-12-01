import React, { useState } from 'react';
import { Link } from '../../lib/router';
import { resolveImageUrl } from '../../services/api';
import { InventoryStats, ProductSalesStat } from '../../types';

interface ProductStatsCardProps {
  bestSelling: ProductSalesStat[];
  slowMoving: ProductSalesStat[];
  inventory: InventoryStats | null;
}

type ProductTab = 'best' | 'slow' | 'inventory';
type StockFilter = 'all' | 'OUT_OF_STOCK' | 'LOW_STOCK' | 'IN_STOCK';

export default function ProductStatsCard({
  bestSelling,
  slowMoving,
  inventory
}: ProductStatsCardProps) {
  const [activeTab, setActiveTab] = useState<ProductTab>('best');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const inventoryItems = (inventory?.items || []).filter((item) => {
    if (stockFilter === 'all') return true;
    return item.stockStatus === stockFilter;
  });

  const renderStockBadge = (stock: number, threshold = 5) => {
    if (stock <= 0) {
      return (
        <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold bg-[#F23030]/10 text-[#F23030]">
          Hết hàng (0)
        </span>
      );
    }
    if (stock <= threshold) {
      return (
        <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-500/10 text-amber-600">
          Sắp hết ({stock})
        </span>
      );
    }
    return (
      <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold bg-[#22AD5C]/10 text-[#22AD5C]">
        Còn {stock}
      </span>
    );
  };

  const renderSalesTable = (rows: ProductSalesStat[], emptyText: string) => (
    <div className="overflow-x-auto custom-brand-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr>
            <th className="na-table-th pl-6">Sản phẩm</th>
            <th className="na-table-th">Danh mục</th>
            <th className="na-table-th text-right">Đã bán</th>
            <th className="na-table-th text-right">Doanh thu</th>
            <th className="na-table-th">Tồn kho</th>
            <th className="na-table-th pr-6 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
          {rows.map((product) => (
            <tr
              key={product.productId}
              className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors"
            >
              <td className="py-3.5 pl-6 pr-4">
                <div className="flex items-center gap-3">
                  <img
                    src={resolveImageUrl(product.imageUrl)}
                    alt={product.name}
                    className="h-10 w-10 rounded-[8px] object-cover border border-[#E6EBF1] dark:border-[#27303E] shrink-0"
                    onError={(e: any) => {
                      e.target.onerror = null;
                      e.target.src = 'https://placehold.co/60x60?text=Mac';
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#111928] dark:text-white truncate max-w-[220px]">
                      {product.name}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {product.brandName || 'Apple'} • ₫{Number(product.price || 0).toLocaleString('vi-VN')}
                    </div>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3.5 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                {product.categoryName || 'Chưa phân loại'}
              </td>
              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                <span className="inline-flex rounded-full bg-[#5750F1]/10 px-2.5 py-0.5 text-xs font-bold text-[#5750F1]">
                  {product.soldQuantity.toLocaleString('vi-VN')}
                </span>
              </td>
              <td className="px-4 py-3.5 text-sm font-semibold text-[#22AD5C] text-right whitespace-nowrap">
                ₫{Math.round(Number(product.revenue) || 0).toLocaleString('vi-VN')}
              </td>
              <td className="px-4 py-3.5 whitespace-nowrap">
                {renderStockBadge(product.stock)}
              </td>
              <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                <Link
                  to={`/admin/products/edit/${product.productId}`}
                  className="inline-flex items-center rounded-[6px] border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1 text-xs font-medium text-[#111928] dark:text-gray-200 hover:border-primary hover:text-primary transition-colors no-underline"
                >
                  Sửa
                </Link>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="py-8 text-center text-sm text-gray-400">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="col-span-12 xl:col-span-8 na-card overflow-hidden">
      {/* Header + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5 border-b border-[#E6EBF1] dark:border-[#27303E]">
        <div>
          <h3 className="text-lg font-bold text-[#111928] dark:text-white mb-0.5">
            Thống kê sản phẩm
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-0">
            Theo dõi sản phẩm bán chạy, không bán chạy và tình trạng tồn kho
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-[7px] bg-[#F7F9FC] dark:bg-[#1F2A37] p-1 border border-[#E6EBF1] dark:border-[#27303E]">
            <button
              type="button"
              onClick={() => setActiveTab('best')}
              className={`rounded-[5px] px-3 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'best'
                  ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-[#111928] dark:hover:text-white'
              }`}
            >
              Bán chạy ({bestSelling.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('slow')}
              className={`rounded-[5px] px-3 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'slow'
                  ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-[#111928] dark:hover:text-white'
              }`}
            >
              Không bán chạy ({slowMoving.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`rounded-[5px] px-3 py-1 text-xs font-semibold transition-colors ${
                activeTab === 'inventory'
                  ? 'bg-white dark:bg-[#122031] text-[#111928] dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-[#111928] dark:hover:text-white'
              }`}
            >
              Tồn kho ({inventory?.totalProducts || 0})
            </button>
          </div>

          <Link
            to="/admin/products"
            className="text-xs font-semibold text-primary hover:underline ml-1"
          >
            Tất cả →
          </Link>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'best' &&
        renderSalesTable(bestSelling, 'Chưa có sản phẩm nào phát sinh đơn hàng.')}

      {activeTab === 'slow' &&
        renderSalesTable(slowMoving, 'Chưa có dữ liệu sản phẩm không bán chạy.')}

      {activeTab === 'inventory' && (
        <div>
          {/* Inventory Summary Strip + Filter */}
          <div className="px-6 py-4 bg-[#F7F9FC]/70 dark:bg-[#1F2A37]/40 border-b border-[#E6EBF1] dark:border-[#27303E] space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-3">
                <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Tổng tồn kho
                </div>
                <div className="text-base font-bold text-[#111928] dark:text-white mt-0.5">
                  {(inventory?.totalStockQuantity || 0).toLocaleString('vi-VN')} sp
                </div>
                <div className="text-[11px] text-primary font-medium truncate">
                  ₫{Math.round(Number(inventory?.totalInventoryValue) || 0).toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-3">
                <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Còn hàng (&gt;{inventory?.lowStockThreshold ?? 5})
                </div>
                <div className="text-base font-bold text-[#22AD5C] mt-0.5">
                  {(inventory?.inStockCount || 0).toLocaleString('vi-VN')} mẫu
                </div>
              </div>
              <div className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-3">
                <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Sắp hết (1–{inventory?.lowStockThreshold ?? 5})
                </div>
                <div className="text-base font-bold text-amber-500 mt-0.5">
                  {(inventory?.lowStockCount || 0).toLocaleString('vi-VN')} mẫu
                </div>
              </div>
              <div className="rounded-[8px] border border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] p-3">
                <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  Hết hàng (0)
                </div>
                <div className="text-base font-bold text-[#F23030] mt-0.5">
                  {(inventory?.outOfStockCount || 0).toLocaleString('vi-VN')} mẫu
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'all', label: 'Tất cả' },
                { key: 'OUT_OF_STOCK', label: 'Hết hàng' },
                { key: 'LOW_STOCK', label: 'Sắp hết' },
                { key: 'IN_STOCK', label: 'Còn hàng' }
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStockFilter(f.key as StockFilter)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                    stockFilter === f.key
                      ? 'border-primary bg-primary text-white'
                      : 'border-[#E6EBF1] dark:border-[#27303E] bg-white dark:bg-[#122031] text-gray-600 dark:text-gray-300 hover:border-primary/50'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Inventory Table */}
          <div className="overflow-x-auto custom-brand-scrollbar max-h-[420px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="na-table-th pl-6">Sản phẩm</th>
                  <th className="na-table-th">Danh mục</th>
                  <th className="na-table-th text-right">Đơn giá</th>
                  <th className="na-table-th">Tồn kho</th>
                  <th className="na-table-th text-right">Giá trị tồn</th>
                  <th className="na-table-th pr-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF1] dark:divide-[#27303E]">
                {inventoryItems.slice(0, 20).map((item) => (
                  <tr
                    key={item.productId}
                    className="hover:bg-[#F7F9FC] dark:hover:bg-[#182534] transition-colors"
                  >
                    <td className="py-3 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(item.imageUrl)}
                          alt={item.name}
                          className="h-10 w-10 rounded-[8px] object-cover border border-[#E6EBF1] dark:border-[#27303E] shrink-0"
                          onError={(e: any) => {
                            e.target.onerror = null;
                            e.target.src = 'https://placehold.co/60x60?text=Mac';
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#111928] dark:text-white truncate max-w-[220px]">
                            {item.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {item.brandName || 'Apple'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                      {item.categoryName || 'Chưa phân loại'}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-[#111928] dark:text-gray-200 text-right whitespace-nowrap">
                      ₫{Math.round(Number(item.price) || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {renderStockBadge(item.stock, inventory?.lowStockThreshold ?? 5)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-primary text-right whitespace-nowrap">
                      ₫{Math.round(Number(item.stockValue) || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 pl-4 pr-6 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/products/edit/${item.productId}`}
                        className="inline-flex items-center rounded-[6px] border border-[#E6EBF1] dark:border-[#27303E] px-2.5 py-1 text-xs font-medium text-[#111928] dark:text-gray-200 hover:border-primary hover:text-primary transition-colors no-underline"
                      >
                        Nhập kho
                      </Link>
                    </td>
                  </tr>
                ))}
                {inventoryItems.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-gray-400">
                      Không có sản phẩm nào phù hợp bộ lọc tồn kho.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
