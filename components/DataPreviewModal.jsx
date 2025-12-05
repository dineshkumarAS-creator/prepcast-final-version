import React from 'react';
import { X } from 'lucide-react';

export const DataPreviewModal = ({ isOpen, onClose, data, title }) => {
    if (!isOpen || !data || data.length === 0) return null;

    const columns = Object.keys(data[0]);
    const previewData = data.slice(0, 100); // Show first 100 rows

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-slate-200">
                    <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-slate-600" />
                    </button>
                </div>

                {/* Stats */}
                <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex gap-6 text-sm">
                    <span className="text-slate-600">
                        <strong className="text-slate-900">{data.length}</strong> rows
                    </span>
                    <span className="text-slate-600">
                        <strong className="text-slate-900">{columns.length}</strong> columns
                    </span>
                    <span className="text-slate-600">
                        Showing first <strong className="text-slate-900">{previewData.length}</strong> rows
                    </span>
                </div>

                {/* Table */}
                <div className="flex-1 overflow-auto p-6">
                    <table className="min-w-full border-collapse">
                        <thead className="bg-slate-100 sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-2 text-left text-xs font-semibold text-slate-600 border border-slate-300">
                                    #
                                </th>
                                {columns.map((col, idx) => (
                                    <th
                                        key={`${col}-${idx}`}
                                        className="px-4 py-2 text-left text-xs font-semibold text-slate-600 border border-slate-300 min-w-[120px]"
                                    >
                                        {col}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {previewData.map((row, rowIdx) => (
                                <tr key={rowIdx} className="hover:bg-slate-50">
                                    <td className="px-4 py-2 text-xs text-slate-500 border border-slate-200 bg-slate-50">
                                        {rowIdx + 1}
                                    </td>
                                    {columns.map((col, colIdx) => (
                                        <td
                                            key={`${col}-${colIdx}`}
                                            className="px-4 py-2 text-sm text-slate-800 border border-slate-200"
                                        >
                                            {row[col] ?? ''}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-slate-200 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
