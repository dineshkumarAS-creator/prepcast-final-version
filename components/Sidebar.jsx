import React from 'react';
import { Info, Settings, Upload, Download, Database, CheckCircle, AlertTriangle, AlertCircle, FileText, BarChart2 } from 'lucide-react';

const Sidebar = ({
    logs,
    onUploadClick,
    onExportRaw,
    onExportProcessed,
    onViewRaw,
    onViewProcessed,
    onViewReport,
    canExport,
    canExportProcessed,
    currentStep,
    files = []
}) => {
    // Progress Ring Calculation
    const totalSteps = 6;
    const progress = Math.round((currentStep / totalSteps) * 100);
    const radius = 30;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    const FileCard = ({ title, status, isEnabled, onDownload, onView, icon: Icon, colorClass, buttonColor }) => (
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col gap-3 transition-all hover:shadow-md group">
            <div className="flex justify-between items-start">
                <div>
                    <h4 className="font-semibold text-slate-900 text-sm">{title}</h4>
                    <p className={`text-xs mt-1 ${isEnabled ? 'text-slate-500' : 'text-slate-400 italic'}`}>
                        {status}
                    </p>
                </div>
                <div
                    className={`p-2 rounded-lg ${isEnabled ? colorClass + ' cursor-pointer hover:scale-110 transition-transform' : 'bg-slate-100 text-slate-300'}`}
                    onClick={isEnabled ? onView : undefined}
                    title={isEnabled ? "Click to preview" : ""}
                >
                    <Icon size={18} />
                </div>
            </div>

            {isEnabled && (
                <div className="flex gap-2">
                    <button
                        onClick={onView}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-all shadow-sm"
                    >
                        <Icon size={14} />
                        View
                    </button>
                    <button
                        onClick={onDownload}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all shadow-sm ${buttonColor}`}
                    >
                        <Download size={14} />
                        Download
                    </button>
                </div>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            {/* Progress & Status */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col items-center text-center">
                <div className="relative w-24 h-24 mb-4">
                    <svg className="transform -rotate-90 w-24 h-24">
                        <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke="#e2e8f0"
                            strokeWidth="8"
                            fill="transparent"
                        />
                        <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke="#2563eb"
                            strokeWidth="8"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-500 ease-in-out"
                        />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center flex-col">
                        <span className="text-xl font-bold text-slate-900">{progress}%</span>
                        <span className="text-xs text-slate-500">Complete</span>
                    </div>
                </div>
                <h3 className="font-semibold text-slate-900">Step {currentStep} of {totalSteps}</h3>
                <p className="text-sm text-slate-500 mt-1">
                    {currentStep === 0 ? 'Upload Data' :
                        currentStep === 1 ? 'Schema Check' :
                            currentStep === 2 ? 'Cleaning Config' :
                                currentStep === 3 ? 'Live Edit' :
                                    currentStep === 4 ? 'Weighting' : 'Reporting'}
                </p>
            </div>

            {/* Session Files */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-slate-600" />
                    Session Files
                </h3>
                <div className="space-y-4">
                    <FileCard
                        title="Raw Data File"
                        status={canExport ? "Uploaded" : "Waiting for upload..."}
                        isEnabled={canExport}
                        onDownload={onExportRaw}
                        onView={onViewRaw}
                        icon={FileText}
                        colorClass="bg-blue-100 text-blue-600"
                        buttonColor="bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                    />

                    <FileCard
                        title="Cleaned Data"
                        status={canExportProcessed ? "Ready for download" : "Pending processing..."}
                        isEnabled={canExportProcessed}
                        onDownload={onExportProcessed}
                        onView={onViewProcessed}
                        icon={Database}
                        colorClass="bg-green-100 text-green-600"
                        buttonColor="bg-green-50 text-green-600 hover:bg-green-100 border border-green-200"
                    />

                    <FileCard
                        title="Final Report"
                        status={currentStep >= 5 ? "Analysis complete" : "Pending analysis..."}
                        isEnabled={currentStep >= 5}
                        onDownload={onExportProcessed}
                        onView={onViewReport}
                        icon={BarChart2}
                        colorClass="bg-purple-100 text-purple-600"
                        buttonColor="bg-purple-50 text-purple-600 hover:bg-purple-100 border border-purple-200"
                    />
                </div>
            </div>

            {/* Logs Panel */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center">
                    <Info className="w-5 h-5 mr-2 text-blue-600" />
                    Processing Log
                </h3>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 scrollbar-hide">
                    {logs.length === 0 ? (
                        <p className="text-slate-400 text-sm italic">No logs yet...</p>
                    ) : (
                        [...logs].reverse().map(log => (
                            <div
                                key={log.id}
                                className={`p-3 rounded-lg text-sm border ${log.type === 'error' ? 'bg-red-50 border-red-100 text-red-800' :
                                    log.type === 'warning' ? 'bg-amber-50 border-amber-100 text-amber-800' :
                                        log.type === 'success' ? 'bg-green-50 border-green-100 text-green-800' :
                                            'bg-blue-50 border-blue-100 text-blue-800'
                                    }`}
                            >
                                <div className="flex items-start">
                                    {log.type === 'error' && <AlertCircle className="w-4 h-4 mr-2 mt-0.5 shrink-0" />}
                                    {log.type === 'warning' && <AlertTriangle className="w-4 h-4 mr-2 mt-0.5 shrink-0" />}
                                    {log.type === 'success' && <CheckCircle className="w-4 h-4 mr-2 mt-0.5 shrink-0" />}
                                    {log.type === 'info' && <Info className="w-4 h-4 mr-2 mt-0.5 shrink-0" />}
                                    <div>
                                        <p className="font-medium">{log.message}</p>
                                        <p className="text-xs opacity-70 mt-1">{log.timestamp}</p>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>


        </div>
    );
};

export default Sidebar;
