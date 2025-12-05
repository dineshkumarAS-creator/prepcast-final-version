import React, { useState, useCallback, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { TrendingUp, FileSpreadsheet, Upload as UploadIcon, Database, RefreshCw, Zap, ArrowRight, RotateCcw, Target, FileText, Download, CheckCircle, LogOut } from 'lucide-react';
import StepIndicator from './StepIndicator';
import Sidebar from './Sidebar';
import { DOMAIN_INFO } from '../constants';
import { detectDomainWithGemini } from '../services/geminiService';
import { cleanData, calculateWeights } from '../services/dataProcessor';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../supabaseClient';
import { updateSession, uploadRawSessionFile, updateFileProcessingStatus, subscribeToFileProcessing } from '../services/sessionService';
import { LiveEditMode } from './LiveEditMode';
import { DataPreviewModal } from './DataPreviewModal';

const INITIAL_STATE = {
    currentStep: 0,
    rawData: [],
    processedData: [],
    columns: [],
    cleaningConfig: {
        missingValueMethod: 'mean',
        outlierMethod: 'iqr',
        outlierThreshold: 1.5,
        enableRuleValidation: true
    },
    weightConfig: {
        weightColumn: '',
        designWeights: true,
        computeMarginOfError: true
    },
    processingLogs: [],
    statistics: {},
    isProcessing: false,
    detectedDomain: 'general',
    fileName: '',
    changedCells: new Map()
};

export const PrepCastAI = ({ session, onLogout, hideHeader = false }) => {
    const [state, setState] = useState(INITIAL_STATE);
    const fileInputRef = useRef(null);
    const [previewModal, setPreviewModal] = useState({ isOpen: false, data: null, title: '' });

    // Load session data on mount
    React.useEffect(() => {
        const loadSessionData = async () => {
            if (!session) return;

            // Load metadata from session record
            setState(prev => ({
                ...prev,
                fileName: session.session_name || prev.fileName,
                cleaningConfig: session.cleaning_config || prev.cleaningConfig,
                weightConfig: session.weight_config || prev.weightConfig,
                statistics: session.statistics || prev.statistics,
                currentStep: session.current_step || prev.currentStep
            }));

            // Load raw data from storage if it exists
            if (session.raw_file_path) {
                try {
                    const { data: fileData, error } = await supabase.storage
                        .from('session-files')
                        .download(session.raw_file_path);

                    if (error) throw error;

                    const text = await fileData.text();
                    const parsed = Papa.parse(text, { header: true, dynamicTyping: true, skipEmptyLines: true });

                    if (parsed.data && parsed.data.length > 0) {
                        setState(prev => ({
                            ...prev,
                            rawData: parsed.data,
                            processedData: parsed.data,
                            columns: parsed.meta.fields || Object.keys(parsed.data[0])
                        }));
                        addLog('success', `Loaded ${parsed.data.length} records from storage`);
                    }
                } catch (error) {
                    console.error('Failed to load raw data:', error);
                    addLog('error', 'Failed to load session data from storage');
                }
            }
        };

        loadSessionData();
    }, [session?.id]); // Only re-run if session ID changes

    const [uploadedFileId, setUploadedFileId] = useState(null);

    const saveToDatabase = async (updates) => {
        if (!session?.id) return;

        // Filter out fields that don't exist in the database or are too large
        const { raw_data, processed_data, ...validUpdates } = updates;

        try {
            await updateSession(session.id, {
                ...validUpdates,
                updated_at: new Date().toISOString()
            });
            // Don't spam logs with save success
        } catch (error) {
            console.error('Error saving session:', error);
            // addLog('error', 'Failed to save session to database.');
        }
    };

    const addLog = useCallback((type, message) => {
        setState(prev => ({
            ...prev,
            processingLogs: [
                ...prev.processingLogs,
                {
                    id: crypto.randomUUID(),
                    type,
                    message,
                    timestamp: new Date().toLocaleTimeString()
                }
            ]
        }));
    }, []);

    const handleFileUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setState(prev => ({ ...prev, isProcessing: true, fileName: file.name }));
        addLog('info', `Uploading file: ${file.name}`);

        const processData = async (data, columns) => {
            // Basic validation
            if (data.length === 0 || columns.length === 0) {
                addLog('error', 'File appears to be empty or invalid.');
                setState(prev => ({ ...prev, isProcessing: false }));
                return;
            }

            addLog('success', `Loaded ${data.length} records, ${columns.length} columns.`);

            // Upload to Supabase with file data and row count
            let uploadedFile = null;
            if (session?.id) {
                try {
                    uploadedFile = await uploadRawSessionFile(session.id, session.user_id, file);
                    // Legacy support: We might still want to log row counts or store fileData elsewhere if needed, 
                    // but the new workflow focuses on the raw file path in the session.
                    addLog('success', 'File uploaded to secure storage (New Workflow).');
                } catch (error) {
                    console.error('Upload failed:', error);
                    addLog('error', 'Failed to upload file to storage, but continuing local processing.');
                }
            }

            // Domain Detection
            addLog('info', 'Analyzing data structure with Gemini AI...');

            // Timeout wrapper to prevent hanging
            const detectWithTimeout = Promise.race([
                detectDomainWithGemini(columns, data.slice(0, 5)),
                new Promise(resolve => setTimeout(() => resolve('general'), 5000))
            ]);

            const domain = await detectWithTimeout;

            if (domain === 'general') {
                addLog('info', 'Domain detection timed out or defaulted. Using General domain.');
            } else {
                addLog('success', `Domain detected: ${domain.toUpperCase()}`);
            }

            // Apply default config based on domain
            const defaultConfig = DOMAIN_INFO[domain].defaultConfig;

            setState(prev => ({
                ...prev,
                rawData: data,
                processedData: data, // Initially same
                columns,
                detectedDomain: domain,
                cleaningConfig: { ...prev.cleaningConfig, ...defaultConfig },
                currentStep: 1,
                isProcessing: false
            }));

            // Update file processing status to 'processing'
            if (uploadedFile?.id) {
                setUploadedFileId(uploadedFile.id);
                try {
                    await updateFileProcessingStatus(uploadedFile.id, 'processing');
                    addLog('info', 'File processing status updated to: processing');
                } catch (error) {
                    console.error('Failed to update processing status:', error);
                }
            }

            saveToDatabase({
                current_step: 1,
                original_record_count: data.length
            });
        };

        if (file.name.endsWith('.csv')) {
            Papa.parse(file, {
                header: true,
                dynamicTyping: true,
                skipEmptyLines: true,
                complete: (results) => {
                    processData(results.data, results.meta.fields || []);
                },
                error: (err) => {
                    addLog('error', `CSV Parse Error: ${err.message}`);
                    setState(prev => ({ ...prev, isProcessing: false }));
                }
            });
        } else {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const workbook = XLSX.read(e.target?.result, { type: 'binary' });
                    const sheetName = workbook.SheetNames[0];
                    const sheet = workbook.Sheets[sheetName];
                    const json = XLSX.utils.sheet_to_json(sheet);
                    if (json.length) {
                        processData(json, Object.keys(json[0]));
                    } else {
                        throw new Error("Empty Excel sheet");
                    }
                } catch (err) {
                    addLog('error', `Excel Parse Error: ${err.message}`);
                    setState(prev => ({ ...prev, isProcessing: false }));
                }
            };
            reader.readAsBinaryString(file);
        }
    };

    const executeCleaning = () => {
        setState(prev => ({ ...prev, isProcessing: true }));
        addLog('info', `Starting cleaning: ${state.cleaningConfig.missingValueMethod} imputation, ${state.cleaningConfig.outlierMethod} outliers.`);

        setTimeout(() => {
            const cleaned = cleanData(state.rawData, state.columns, state.cleaningConfig);
            setState(prev => ({
                ...prev,
                processedData: cleaned,
                currentStep: 3,
                isProcessing: false,
                changedCells: new Map() // Reset changes when full clean happens
            }));

            saveToDatabase({
                processed_data: cleaned,
                cleaning_config: state.cleaningConfig,
                current_step: 3,
                processed_record_count: cleaned.length
            });

            // Update file processing status to 'completed'
            if (uploadedFileId) {
                updateFileProcessingStatus(uploadedFileId, 'completed', {
                    cleaned_row_count: cleaned.length
                }).then(() => {
                    addLog('success', 'File processing completed and status updated.');
                }).catch(error => {
                    console.error('Failed to update completion status:', error);
                });
            }

            addLog('success', 'Full data cleaning completed.');
        }, 500); // UI delay for feel
    };

    const executeDeltaCleaning = () => {
        if (state.changedCells.size === 0) return;
        setState(prev => ({ ...prev, isProcessing: true }));

        const rowsToUpdate = new Set();
        state.changedCells.forEach(val => rowsToUpdate.add(val.row));

        addLog('info', `Delta cleaning ${rowsToUpdate.size} modified rows...`);

        setTimeout(() => {
            const reCleaned = cleanData(state.processedData, state.columns, state.cleaningConfig, rowsToUpdate);

            setState(prev => ({
                ...prev,
                processedData: reCleaned,
                changedCells: new Map(),
                isProcessing: false
            }));

            saveToDatabase({
                processed_data: reCleaned,
                processed_record_count: reCleaned.length
            });

            addLog('success', 'Delta cleaning completed.');
        }, 300);
    };

    const handleCellEdit = (rowIndex, col, value) => {
        const newData = [...state.processedData];
        const oldValue = newData[rowIndex][col];

        // Basic type coercion try
        let numericVal = parseFloat(value);
        newData[rowIndex] = { ...newData[rowIndex], [col]: isNaN(numericVal) ? value : numericVal };

        const cellKey = `${rowIndex}-${col}`;
        const newChangedCells = new Map(state.changedCells);
        newChangedCells.set(cellKey, { row: rowIndex, col, oldValue, newValue: value });

        setState(prev => ({
            ...prev,
            processedData: newData,
            changedCells: newChangedCells
        }));
    };

    const executeWeighting = () => {
        setState(prev => ({ ...prev, isProcessing: true }));
        addLog('info', 'Calculating weighted statistics...');

        setTimeout(() => {
            const stats = calculateWeights(state.processedData, state.columns, state.weightConfig);
            setState(prev => ({
                ...prev,
                statistics: stats,
                currentStep: 5,
                isProcessing: false
            }));

            saveToDatabase({
                statistics: stats,
                weight_config: state.weightConfig,
                current_step: 5
            });

            addLog('success', 'Statistical analysis completed.');
        }, 500);
    };

    const exportData = (data, filename) => {
        const csv = Papa.unparse(data);
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleViewRaw = () => {
        setPreviewModal({ isOpen: true, data: state.rawData, title: 'Raw Data Preview' });
    };

    const handleViewProcessed = () => {
        setPreviewModal({ isOpen: true, data: state.processedData, title: 'Cleaned Data Preview' });
    };

    const handleViewReport = () => {
        // For report, we can show the statistics in a formatted way
        // Or show the processed data with stats
        setPreviewModal({ isOpen: true, data: state.processedData, title: 'Final Report Preview' });
    };

    const handleClosePreview = () => {
        setPreviewModal({ isOpen: false, data: null, title: '' });
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        onLogout();
    };

    // --- Auto-Save ---
    useEffect(() => {
        if (!session?.id || state.isProcessing) return;

        const autoSaveInterval = setInterval(() => {
            saveToDatabase({
                current_step: state.currentStep,
                cleaning_config: state.cleaningConfig,
                weight_config: state.weightConfig,
                statistics: state.statistics,
                // Don't save heavy data (processedData) every 15s unless changed
                // We rely on specific action saves for data
            });
            // Optional: visual indicator of auto-save
        }, 15000);

        return () => clearInterval(autoSaveInterval);
    }, [session?.id, state.currentStep, state.cleaningConfig, state.weightConfig, state.statistics, state.isProcessing]);

    // --- Renders ---

    const onDrop = useCallback((e) => {
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        if (file) handleFileUpload({ target: { files: [file] } });
    }, []);

    const onDragOver = useCallback((e) => {
        e.preventDefault();
    }, []);

    const renderUploadStep = () => (
        <div className="bg-white rounded-xl shadow-lg p-10 text-center animate-fade-in">
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-16 hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
                onDrop={onDrop}
                onDragOver={onDragOver}
            >
                <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                    <FileSpreadsheet className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">Upload Survey Data</h3>
                <p className="text-slate-500 mb-6">Drag & Drop or Click to Upload (.csv, .xlsx)</p>
                {state.isProcessing && (
                    <div className="w-full max-w-md mx-auto mt-4">
                        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-600 animate-pulse w-full"></div>
                        </div>
                        <p className="text-sm text-slate-500 mt-2">Parsing and analyzing...</p>
                    </div>
                )}
                <button
                    disabled={state.isProcessing}
                    className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium shadow-md hover:bg-blue-700 transition-colors disabled:opacity-50">
                    Select File
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".csv,.xlsx,.xls" className="hidden" />
            </div>
        </div>
    );

    const renderSchemaStep = () => (
        <div className="bg-white rounded-xl shadow-lg p-8 animate-fade-in">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 flex items-center">
                    <Database className="w-6 h-6 mr-3 text-blue-600" />
                    Schema & Domain
                </h2>
                {state.detectedDomain && (
                    <div className={`px-4 py-2 rounded-full border flex items-center ${DOMAIN_INFO[state.detectedDomain].color}`}>
                        <span className="font-semibold capitalize">{state.detectedDomain} Domain</span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h3 className="font-semibold text-slate-700 mb-4">Detected Columns</h3>
                    <div className="bg-slate-50 rounded-lg p-4 max-h-96 overflow-y-auto border border-slate-200">
                        {state.columns.map(col => (
                            <div key={col} className="flex justify-between items-center py-2 border-b last:border-0 border-slate-200">
                                <span className="font-medium text-slate-700">{col}</span>
                                <span className="text-xs bg-slate-200 text-slate-600 px-2 py-1 rounded">
                                    {typeof state.rawData[0][col]}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="space-y-6">
                    <div className="bg-blue-50 p-6 rounded-xl border border-blue-100">
                        <h3 className="font-semibold text-blue-900 mb-2">Dataset Summary</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-blue-600">Total Records</p>
                                <p className="text-2xl font-bold text-blue-800">{state.rawData.length}</p>
                            </div>
                            <div>
                                <p className="text-sm text-blue-600">Columns</p>
                                <p className="text-2xl font-bold text-blue-800">{state.columns.length}</p>
                            </div>
                        </div>
                    </div>
                    <div className="bg-purple-50 p-6 rounded-xl border border-purple-100">
                        <h3 className="font-semibold text-purple-900 mb-2">AI Insight</h3>
                        <p className="text-sm text-purple-800">{DOMAIN_INFO[state.detectedDomain].description}</p>
                    </div>
                    <div className="flex justify-end pt-4">
                        <button onClick={() => setState(prev => ({ ...prev, currentStep: 2 }))}
                            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition flex items-center">
                            Configure Cleaning <ArrowRight className="ml-2 w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderCleaningStep = () => (
        <div className="bg-white rounded-xl shadow-lg p-8 animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <RefreshCw className="w-6 h-6 mr-3 text-blue-600" />
                Cleaning Configuration
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Missing Value Imputation</label>
                        <select
                            value={state.cleaningConfig.missingValueMethod}
                            onChange={(e) => setState(prev => ({ ...prev, cleaningConfig: { ...prev.cleaningConfig, missingValueMethod: e.target.value } }))}
                            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                            <option value="mean">Mean Substitution</option>
                            <option value="median">Median Substitution</option>
                            <option value="multiple">Multiple Imputation (Simulated)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Outlier Detection</label>
                        <select
                            value={state.cleaningConfig.outlierMethod}
                            onChange={(e) => setState(prev => ({ ...prev, cleaningConfig: { ...prev.cleaningConfig, outlierMethod: e.target.value } }))}
                            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                            <option value="iqr">Interquartile Range (IQR)</option>
                            <option value="zscore">Z-Score</option>
                            <option value="winsorize">Winsorization</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Threshold</label>
                        <input
                            type="number"
                            step="0.1"
                            value={state.cleaningConfig.outlierThreshold}
                            onChange={(e) => setState(prev => ({ ...prev, cleaningConfig: { ...prev.cleaningConfig, outlierThreshold: parseFloat(e.target.value) } }))}
                            className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                </div>
                <div className="bg-slate-50 p-6 rounded-xl border border-slate-200">
                    <h3 className="font-semibold text-slate-900 mb-4">Preview Configuration</h3>
                    <ul className="space-y-3 text-sm text-slate-600">
                        <li className="flex items-center"><Zap className="w-4 h-4 mr-2 text-amber-500" /> Domain: {state.detectedDomain}</li>
                        <li className="flex items-center"><Zap className="w-4 h-4 mr-2 text-amber-500" /> Method: {state.cleaningConfig.missingValueMethod}</li>
                        <li className="flex items-center"><Zap className="w-4 h-4 mr-2 text-amber-500" /> Outlier Logic: {state.cleaningConfig.outlierMethod} ({state.cleaningConfig.outlierThreshold})</li>
                    </ul>
                    <div className="mt-8 flex justify-end">
                        <button onClick={executeCleaning} disabled={state.isProcessing}
                            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition flex items-center shadow-lg shadow-green-200">
                            {state.isProcessing ? 'Processing...' : 'Start Cleaning'} <Zap className="ml-2 w-4 h-4" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderLiveEditStep = () => (
        <LiveEditMode
            data={state.processedData}
            columns={state.columns}
            isProcessing={state.isProcessing}
            changedCells={state.changedCells}
            onUpdateData={(newData, rowIndex, col, value) => {
                // If specific cell edit details are provided (from handleCellEdit in LiveEditMode)
                if (rowIndex !== undefined) {
                    handleCellEdit(rowIndex, col, value);
                } else {
                    // Bulk update (Undo/Redo)
                    setState(prev => ({
                        ...prev,
                        processedData: newData
                    }));
                }
            }}
            onNext={() => setState(prev => ({ ...prev, currentStep: 4 }))}
            onBack={() => setState(prev => ({ ...prev, currentStep: 2 }))}
            onDeltaClean={executeDeltaCleaning}
        />
    );

    const renderWeightStep = () => (
        <div className="bg-white rounded-xl shadow-lg p-8 animate-fade-in">
            <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center">
                <Target className="w-6 h-6 mr-3 text-blue-600" />
                Weights & Analysis
            </h2>
            <div className="max-w-xl mx-auto space-y-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Weight Column (Optional)</label>
                    <select
                        value={state.weightConfig.weightColumn}
                        onChange={(e) => setState(prev => ({ ...prev, weightConfig: { ...prev.weightConfig, weightColumn: e.target.value } }))}
                        className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                        <option value="">-- No Weighting (Equal Weights) --</option>
                        {state.columns.map(col => <option key={col} value={col}>{col}</option>)}
                    </select>
                </div>
                <div className="flex items-center space-x-3 bg-slate-50 p-4 rounded-lg">
                    <input
                        type="checkbox"
                        checked={state.weightConfig.computeMarginOfError}
                        onChange={(e) => setState(prev => ({ ...prev, weightConfig: { ...prev.weightConfig, computeMarginOfError: e.target.checked } }))}
                        className="w-5 h-5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <span className="text-slate-700 font-medium">Compute 95% Confidence Intervals</span>
                </div>
                <button onClick={executeWeighting} disabled={state.isProcessing}
                    className="w-full bg-blue-600 text-white px-6 py-4 rounded-lg hover:bg-blue-700 transition flex items-center justify-center font-semibold text-lg shadow-lg">
                    {state.isProcessing ? 'Calculating...' : 'Generate Statistics'} <Target className="ml-2 w-5 h-5" />
                </button>
            </div>
        </div>
    );

    const handleDownloadEverything = async () => {
        // Generate all files
        exportData(state.rawData, 'raw_data.csv');
        setTimeout(() => exportData(state.processedData, 'cleaned_data.csv'), 500);

        const reportText = JSON.stringify({ meta: { domain: state.detectedDomain, file: state.fileName }, stats: state.statistics }, null, 2);
        const blob = new Blob([reportText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'report.json'; a.click();

        addLog('success', 'All files downloaded successfully.');
    };

    const renderReportStep = () => (
        <div className="space-y-6 animate-fade-in">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="flex items-center">
                        <Database className="w-8 h-8 mr-4 opacity-80" />
                        <div>
                            <p className="text-blue-100 text-sm">Final Records</p>
                            <p className="text-3xl font-bold">{state.processedData.length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="flex items-center">
                        <CheckCircle className="w-8 h-8 mr-4 opacity-80" />
                        <div>
                            <p className="text-emerald-100 text-sm">Variables Analyzed</p>
                            <p className="text-3xl font-bold">{Object.keys(state.statistics).length}</p>
                        </div>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-violet-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
                    <div className="flex items-center">
                        <TrendingUp className="w-8 h-8 mr-4 opacity-80" />
                        <div>
                            <p className="text-violet-100 text-sm">Confidence Level</p>
                            <p className="text-3xl font-bold">95%</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Statistical Table */}
            <div className="bg-white rounded-xl shadow-lg p-8">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Weighted Statistical Estimates</h3>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Variable</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Weighted Mean</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Std Error</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Margin of Error (±)</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Sample Size</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-200">
                            {Object.entries(state.statistics).map(([col, stats]) => (
                                <tr key={col} className="hover:bg-slate-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">{col}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{stats.mean.toFixed(4)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{stats.standardError.toFixed(4)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-medium">±{stats.marginOfError.toFixed(4)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">{stats.sampleSize}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Chart */}
            <div className="bg-white rounded-xl shadow-lg p-8 h-96">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Distribution Overview</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={Object.entries(state.statistics).map(([name, stat]) => ({ name, mean: stat.mean, moe: stat.marginOfError }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="mean" fill="#4f46e5" name="Weighted Mean" />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between pt-4">
                <button onClick={() => setState(INITIAL_STATE)}
                    className="bg-slate-200 text-slate-700 px-6 py-3 rounded-lg hover:bg-slate-300 transition flex items-center">
                    <RotateCcw className="mr-2 w-4 h-4" /> Process New File
                </button>
                <button onClick={handleDownloadEverything}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition flex items-center shadow-lg">
                    <Download className="mr-2 w-4 h-4" /> Download Everything
                </button>
            </div>
        </div>
    );

    return (
        <div className={hideHeader ? "" : "min-h-screen bg-gradient-to-br from-slate-50 to-blue-50"}>
            <div className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Header */}
                {!hideHeader && (
                    <div className="flex justify-between items-center mb-10">
                        <div className="text-center flex-1">
                            <h1 className="text-4xl font-bold text-slate-900 mb-2 flex items-center justify-center">
                                <TrendingUp className="w-10 h-10 mr-3 text-blue-600" />
                                PrepCast-AI
                            </h1>
                            <p className="text-slate-500 text-lg">Survey Data Processing for Official Statistics</p>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center gap-2">
                            <LogOut className="w-4 h-4" />
                            Logout
                        </button>
                    </div>
                )}


                {state.currentStep > 0 && <StepIndicator currentStep={state.currentStep} />}

                <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                    {/* Main Content */}
                    <div className="xl:col-span-3">
                        {state.currentStep === 0 && renderUploadStep()}
                        {state.currentStep === 1 && renderSchemaStep()}
                        {state.currentStep === 2 && renderCleaningStep()}
                        {state.currentStep === 3 && renderLiveEditStep()}
                        {state.currentStep === 4 && renderWeightStep()}
                        {state.currentStep === 5 && renderReportStep()}
                    </div>

                    {/* Sidebar */}
                    <div className="xl:col-span-1">
                        <Sidebar
                            logs={state.processingLogs}
                            onUploadClick={() => setState(INITIAL_STATE)}
                            onExportRaw={() => exportData(state.rawData, 'raw_data.csv')}
                            onExportProcessed={() => exportData(state.processedData, 'processed_data.csv')}
                            onViewRaw={handleViewRaw}
                            onViewProcessed={handleViewProcessed}
                            onViewReport={handleViewReport}
                            canExport={state.rawData.length > 0}
                            canExportProcessed={state.processedData.length > 0}
                            currentStep={state.currentStep}
                        />
                    </div>
                </div>
            </div>

            {/* Data Preview Modal */}
            <DataPreviewModal
                isOpen={previewModal.isOpen}
                onClose={handleClosePreview}
                data={previewModal.data}
                title={previewModal.title}
            />
        </div>
    );
};
