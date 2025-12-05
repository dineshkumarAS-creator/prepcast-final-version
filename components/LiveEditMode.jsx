import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
    FileSpreadsheet,
    Zap,
    ArrowRight,
    AlertCircle,
    Check,
    ChevronDown,
    ChevronUp,
    MoreVertical
} from 'lucide-react';
import { LiveEditToolbar } from './LiveEditToolbar';
import { BackButton } from './BackButton';

export const LiveEditMode = ({
    data,
    columns,
    onUpdateData,
    onNext,
    onBack,
    isProcessing,
    changedCells,
    onDeltaClean
}) => {
    // --- State ---
    // History is the source of truth. localData is derived or transient.
    // We initialize history with [data].
    const [history, setHistory] = useState([data]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const [localData, setLocalData] = useState(data);

    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
    const [selectedRow, setSelectedRow] = useState(null); // Track object reference, not index

    // Sync local data if parent data changes (e.g. after delta clean or new file)
    // But only if it's different from current history head (to avoid loop)
    useEffect(() => {
        if (data !== history[0]) {
            setHistory([data]);
            setHistoryIndex(0);
            setLocalData(data);
        }
    }, [data]);

    // --- History Management (Undo/Redo) ---
    const updateStateWithHistory = useCallback((newData) => {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newData);
        // Limit history size
        if (newHistory.length > 50) newHistory.shift();

        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
        setLocalData(newData);
        onUpdateData(newData); // Notify parent
    }, [history, historyIndex, onUpdateData]);

    const handleUndo = () => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setHistoryIndex(newIndex);
            setLocalData(history[newIndex]);
            onUpdateData(history[newIndex]);
        }
    };

    const handleRedo = () => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setHistoryIndex(newIndex);
            setLocalData(history[newIndex]);
            onUpdateData(history[newIndex]);
        }
    };

    // --- Cell Editing ---
    const handleCellEdit = (realIndex, col, value) => {
        const newData = [...localData];
        const row = { ...newData[realIndex] };

        let numericVal = parseFloat(value);
        row[col] = isNaN(numericVal) ? value : numericVal;

        newData[realIndex] = row;
        setLocalData(newData);
        // We do NOT push to history on every keystroke.
        // We notify parent for "dirty" tracking but maybe debounce this?
        // For now, we update parent immediately so "Re-Clean" button works.
        onUpdateData(newData, realIndex, col, value);
    };

    const handleCellBlur = () => {
        // Commit to history if changed from current history state
        if (JSON.stringify(localData) !== JSON.stringify(history[historyIndex])) {
            updateStateWithHistory(localData);
        }
    };

    // --- Row Operations ---
    const handleAddRow = () => {
        const newRow = {};
        columns.forEach(col => newRow[col] = '');
        const newData = [newRow, ...localData];
        updateStateWithHistory(newData);
    };

    const handleDeleteRow = () => {
        if (!selectedRow) return;
        const newData = localData.filter(r => r !== selectedRow);
        updateStateWithHistory(newData);
        setSelectedRow(null);
    };

    // --- Sorting & Filtering ---
    const processedData = useMemo(() => {
        let result = [...localData];

        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            result = result.filter(row =>
                columns.some(col => String(row[col]).toLowerCase().includes(lowerTerm))
            );
        }

        if (sortConfig.key) {
            result.sort((a, b) => {
                const aVal = a[sortConfig.key];
                const bVal = b[sortConfig.key];

                if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }
        return result;
    }, [localData, searchTerm, sortConfig, columns]);

    const handleSort = (key) => {
        setSortConfig(current => ({
            key,
            direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    // --- Render ---
    return (
        <div className="bg-white rounded-xl shadow-lg flex flex-col h-[800px] animate-fade-in border border-slate-300 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-4">
                    <BackButton onClick={onBack} />
                    <div>
                        <h2 className="text-xl font-bold text-slate-800 flex items-center">
                            <FileSpreadsheet className="w-5 h-5 mr-2 text-[#217346]" />
                            Live Edit Mode
                        </h2>
                    </div>
                </div>

                <div className="flex gap-3">
                    {changedCells.size > 0 && (
                        <div className="flex items-center gap-3 animate-in fade-in slide-in-from-right-4">
                            <div className="px-3 py-1.5 bg-amber-50 text-amber-700 rounded border border-amber-200 text-xs font-medium flex items-center">
                                <Zap className="w-3 h-3 mr-2" />
                                {changedCells.size} edits
                            </div>
                            <button
                                onClick={onDeltaClean}
                                disabled={isProcessing}
                                className="bg-amber-500 text-white px-3 py-1.5 rounded hover:bg-amber-600 text-xs flex items-center transition shadow-sm"
                            >
                                {isProcessing ? 'Processing...' : 'Re-Clean Deltas'}
                            </button>
                        </div>
                    )}
                    <button
                        onClick={onNext}
                        className="bg-[#217346] text-white px-4 py-1.5 rounded hover:bg-[#1e6b41] text-xs font-medium flex items-center transition shadow-sm"
                    >
                        Next Step <ArrowRight className="ml-2 w-3 h-3" />
                    </button>
                </div>
            </div>

            {/* Toolbar */}
            <LiveEditToolbar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onSortClick={() => { }} // Sort is handled by headers
                onFilterClick={() => { }}
                onColumnsClick={() => { }}
                onExport={() => { }}
                canUndo={historyIndex > 0}
                canRedo={historyIndex < history.length - 1}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onAddRow={handleAddRow}
                onDeleteRow={handleDeleteRow}
            />

            {/* Table Container */}
            <div className="flex-1 overflow-auto relative bg-slate-100">
                <table className="min-w-full border-collapse table-fixed">
                    <thead className="bg-slate-50 sticky top-0 z-20 shadow-sm">
                        <tr>
                            {/* Row Number Header */}
                            <th className="w-10 bg-slate-100 border-r border-b border-slate-300 sticky left-0 z-30"></th>

                            {columns.map((col, colIdx) => (
                                <th
                                    key={`${col}-${colIdx}`}
                                    className="px-2 py-1 text-center text-xs font-semibold text-slate-600 border-r border-b border-slate-300 min-w-[120px] bg-slate-50 select-none relative group hover:bg-slate-100 cursor-pointer"
                                    onClick={() => handleSort(col)}
                                >
                                    <div className="flex items-center justify-center">
                                        {col}
                                        {sortConfig.key === col && (
                                            <span className="ml-1 text-[#217346]">
                                                {sortConfig.direction === 'asc' ? '↑' : '↓'}
                                            </span>
                                        )}
                                    </div>
                                    {/* Resize Handle (Visual) */}
                                    <div className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400"></div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white">
                        {processedData.slice(0, 100).map((row, visualIdx) => {
                            // Find the real index in localData to ensure edits target the correct row
                            // even when sorted or filtered.
                            const realIndex = localData.indexOf(row);
                            const isSelected = row === selectedRow;

                            return (
                                <tr
                                    key={visualIdx}
                                    className={`group ${isSelected ? 'bg-blue-50' : ''}`}
                                    onClick={() => setSelectedRow(row)}
                                >
                                    {/* Row Number */}
                                    <td className={`text-center text-xs text-slate-500 border-r border-b border-slate-300 bg-slate-50 sticky left-0 select-none cursor-pointer hover:bg-slate-200 ${isSelected ? 'bg-blue-100 text-blue-700 font-bold border-r-blue-300' : ''}`}>
                                        {visualIdx + 1}
                                    </td>

                                    {columns.map((col, colIdx) => {
                                        // Use realIndex for key to be safe, or visualIdx if stable
                                        // Using visualIdx + col is fine for rendering
                                        const cellKey = `${realIndex}-${col}`;
                                        const isDirty = changedCells.has(cellKey);
                                        return (
                                            <td
                                                key={`${col}-${colIdx}`}
                                                className={`p-0 border-r border-b border-slate-200 relative ${isDirty ? 'bg-amber-50' : ''} ${isSelected ? 'border-b-blue-100' : ''}`}
                                            >
                                                <input
                                                    className={`w-full h-full px-2 py-1 text-sm bg-transparent outline-none border-2 border-transparent focus:border-[#217346] focus:z-10 relative ${isDirty ? 'text-amber-700 font-medium' : 'text-slate-800'}`}
                                                    value={row[col] ?? ''}
                                                    onChange={(e) => handleCellEdit(realIndex, col, e.target.value)}
                                                    onBlur={handleCellBlur}
                                                />
                                                {isDirty && (
                                                    <div className="absolute top-0 right-0 w-0 h-0 border-t-[6px] border-r-[6px] border-t-amber-500 border-r-transparent transform rotate-0"></div>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                {processedData.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                        <p>No records found</p>
                    </div>
                )}

                <div className="p-2 text-xs text-slate-500 bg-slate-50 border-t border-slate-300 sticky bottom-0 z-10 flex justify-between">
                    <span>Ready</span>
                    <span>Count: {processedData.length}</span>
                </div>
            </div>
        </div>
    );
};
