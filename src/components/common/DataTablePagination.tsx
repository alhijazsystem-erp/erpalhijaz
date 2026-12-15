'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface DataTablePaginationProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange?: (newPageSize: number) => void;
  pageSizeOptions?: number[];
  itemName?: string;
  className?: string;
}

export const DataTablePagination: React.FC<DataTablePaginationProps> = ({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  itemName = 'entri',
  className = '',
}) => {
  // Hitung total halaman
  const isAll = pageSize >= 999999;
  const effectivePageSize = isAll ? Math.max(1, totalItems) : pageSize;
  const totalPages = isAll ? 1 : Math.max(1, Math.ceil(totalItems / effectivePageSize));

  // Hitung rentang item yang sedang ditampilkan
  const startItem = totalItems === 0 ? 0 : isAll ? 1 : (currentPage - 1) * effectivePageSize + 1;
  const endItem = isAll ? totalItems : Math.min(totalItems, currentPage * effectivePageSize);

  // Buat array nomor halaman dengan ellipsis cerdas (seperti < 1 2 3 4 5 ... 29 >)
  const getPageNumbers = (): (number | string)[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [];
    if (currentPage <= 4) {
      for (let i = 1; i <= 5; i++) pages.push(i);
      pages.push('...');
      pages.push(totalPages);
    } else if (currentPage >= totalPages - 3) {
      pages.push(1);
      pages.push('...');
      for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      pages.push('...');
      pages.push(currentPage - 1);
      pages.push(currentPage);
      pages.push(currentPage + 1);
      pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div
      className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 select-none ${className}`}
    >
      {/* 1. Kontrol Jumlah Baris Dropdown */}
      <div className="flex items-center gap-2">
        <span className="font-medium text-slate-500">Jumlah Baris:</span>
        <select
          value={isAll ? 'ALL' : pageSize}
          onChange={(e) => {
            const val = e.target.value;
            const newSize = val === 'ALL' ? 999999 : Number(val);
            if (onPageSizeChange) onPageSizeChange(newSize);
            onPageChange(1);
          }}
          className="bg-white border border-slate-300 rounded-lg px-2 py-1 font-bold text-slate-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-orange-500 cursor-pointer"
        >
          {pageSizeOptions.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
          <option value="ALL">Semua</option>
        </select>
      </div>

      {/* 2. Navigasi Halaman Nomor & Prev/Next */}
      <div className="flex items-center gap-1">
        {/* Tombol Sebelumnya */}
        <button
          type="button"
          disabled={currentPage <= 1 || isAll}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Halaman Sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Angka Halaman */}
        <div className="flex items-center gap-1">
          {getPageNumbers().map((pageItem, idx) => {
            if (pageItem === '...') {
              return (
                <span key={`dots-${idx}`} className="px-1.5 py-0.5 text-slate-400 font-bold">
                  ...
                </span>
              );
            }

            const pageNum = Number(pageItem);
            const isActive = pageNum === currentPage;

            return (
              <button
                key={`page-${pageNum}`}
                type="button"
                onClick={() => onPageChange(pageNum)}
                className={`min-w-[28px] h-7 px-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-orange-50 border border-orange-300 text-orange-700 font-bold shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {pageNum}
              </button>
            );
          })}
        </div>

        {/* Tombol Selanjutnya */}
        <button
          type="button"
          disabled={currentPage >= totalPages || isAll}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Halaman Selanjutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* 3. Keterangan Menampilkan X hingga Y dari Z Entri */}
      <div className="text-slate-500 font-medium text-[11px] sm:text-xs">
        Menampilkan <b className="text-slate-800">{startItem}</b> hingga{' '}
        <b className="text-slate-800">{endItem}</b> dari{' '}
        <b className="text-slate-900">{totalItems}</b> {itemName}
      </div>
    </div>
  );
};
