import React from 'react';
import {
    Undo, Redo, Search, Filter, ArrowUpDown, Columns, Download,
    Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
    Plus, Trash2, Save, Grid, Type, PaintBucket, ChevronDown
} from 'lucide-react';

export const LiveEditToolbar = ({
    onUndo, onRedo, canUndo, canRedo,
    searchTerm, onSearchChange,
    onAddRow, onDeleteRow,
    onExport,
    onFilterClick,
    onSortClick
}) => {
    return (
        <div className="flex flex-col gap-1 bg-white border-b border-slate-300 select-none">
            {/* Top Menu Bar (Visual Only for Excel feel) */}
            <div className="flex items-center gap-4 px-4 py-1 bg-[#217346] text-white text-xs">
                <span className="font-semibold cursor-pointer hover:bg-[#1e6b41] px-2 py-0.5 rounded">File</span>
                <span className="cursor-pointer hover:bg-[#1e6b41] px-2 py-0.5 rounded">Home</span>
                <span className="cursor-pointer hover:bg-[#1e6b41] px-2 py-0.5 rounded">Insert</span>
                <span className="cursor-pointer hover:bg-[#1e6b41] px-2 py-0.5 rounded">Data</span>
                <span className="cursor-pointer hover:bg-[#1e6b41] px-2 py-0.5 rounded">View</span>
            </div>

            {/* Main Toolbar */}
            <div className="flex flex-wrap items-center gap-2 px-2 py-2 bg-slate-50">
                {/* History Group */}
                <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
                    <button onClick={onUndo} disabled={!canUndo} className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 text-slate-700" title="Undo"><Undo size={16} /></button>
                    <button onClick={onRedo} disabled={!canRedo} className="p-1.5 hover:bg-slate-200 rounded disabled:opacity-30 text-slate-700" title="Redo"><Redo size={16} /></button>
                </div>

                {/* Formatting Group (Visual) */}
                <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                            <select className="text-xs border border-slate-300 rounded px-1 py-0.5 w-24 bg-white">
                                <option>Calibri</option>
                                <option>Arial</option>
                                <option>Roboto</option>
                            </select>
                            <select className="text-xs border border-slate-300 rounded px-1 py-0.5 w-12 bg-white">
                                <option>11</option>
                                <option>12</option>
                                <option>14</option>
                            </select>
                        </div>
                        <div className="flex items-center gap-0.5">
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><Bold size={14} /></button>
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><Italic size={14} /></button>
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><Underline size={14} /></button>
                            <div className="w-px h-3 bg-slate-300 mx-1" />
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><PaintBucket size={14} /></button>
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><Type size={14} /></button>
                        </div>
                    </div>
                </div>

                {/* Alignment Group (Visual) */}
                <div className="flex items-center gap-1 pr-2 border-r border-slate-300">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-0.5">
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><AlignLeft size={14} /></button>
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><AlignCenter size={14} /></button>
                            <button className="p-1 hover:bg-slate-200 rounded text-slate-700"><AlignRight size={14} /></button>
                        </div>
                    </div>
                </div>

                {/* Data Actions */}
                <div className="flex items-center gap-2 pr-2 border-r border-slate-300">
                    <button onClick={onAddRow} className="flex flex-col items-center justify-center p-1 hover:bg-slate-200 rounded text-slate-700 min-w-[50px]">
                        <Plus size={18} className="mb-0.5" />
                        <span className="text-[10px]">Insert</span>
                    </button>
                    <button onClick={onDeleteRow} className="flex flex-col items-center justify-center p-1 hover:bg-red-50 hover:text-red-600 rounded text-slate-700 min-w-[50px]">
                        <Trash2 size={18} className="mb-0.5" />
                        <span className="text-[10px]">Delete</span>
                    </button>
                    <button onClick={onFilterClick} className="flex flex-col items-center justify-center p-1 hover:bg-slate-200 rounded text-slate-700 min-w-[50px]">
                        <Filter size={18} className="mb-0.5" />
                        <span className="text-[10px]">Filter</span>
                    </button>
                    <button onClick={onSortClick} className="flex flex-col items-center justify-center p-1 hover:bg-slate-200 rounded text-slate-700 min-w-[50px]">
                        <ArrowUpDown size={18} className="mb-0.5" />
                        <span className="text-[10px]">Sort</span>
                    </button>
                </div>

                {/* Search & Export */}
                <div className="flex-1 flex items-center justify-end gap-3">
                    <div className="relative w-64">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded bg-white focus:outline-none focus:border-[#217346] focus:ring-1 focus:ring-[#217346]"
                            placeholder="Search data..."
                        />
                    </div>
                    <button onClick={onExport} className="flex items-center gap-2 px-4 py-2 bg-[#217346] text-white text-sm font-medium rounded hover:bg-[#1e6b41] shadow-sm transition-colors">
                        <Download size={16} /> Export CSV
                    </button>
                </div>
            </div>

            {/* Formula Bar (Visual) */}
            <div className="flex items-center gap-2 px-2 py-1 bg-white border-t border-slate-200">
                <div className="text-xs font-medium text-slate-500 w-8 text-center border-r border-slate-200">fx</div>
                <div className="flex-1 h-6 bg-white border border-slate-200 rounded-sm"></div>
            </div>
        </div>
    );
};
