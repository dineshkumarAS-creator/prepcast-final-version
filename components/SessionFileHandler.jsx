import React, { useState, useEffect } from 'react';
import { Upload, Download, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { uploadRawSessionFile, getSessionDownloadUrls } from '../services/sessionService';

export const SessionFileHandler = ({ session, user, onUpdate }) => {
    const [uploading, setUploading] = useState(false);
    const [downloadUrls, setDownloadUrls] = useState({});
    const [loadingUrls, setLoadingUrls] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (session) {
            loadDownloadUrls();
        }
    }, [session]);

    const loadDownloadUrls = async () => {
        setLoadingUrls(true);
        try {
            const urls = await getSessionDownloadUrls(session);
            setDownloadUrls(urls);
        } catch (err) {
            console.error("Failed to load download URLs:", err);
        } finally {
            setLoadingUrls(false);
        }
    };

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        setUploading(true);
        setError(null);

        try {
            const updatedSession = await uploadRawSessionFile(session.id, user.id, file);
            if (onUpdate) onUpdate(updatedSession);

            // Refresh URLs
            loadDownloadUrls();
        } catch (err) {
            console.error("Upload failed:", err);
            setError(err.message);
        } finally {
            setUploading(false);
        }
    };

    if (!session) return null;

    return (
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Session Files
            </h3>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center text-sm">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    {error}
                </div>
            )}

            <div className="space-y-4">
                {/* 1. RAW FILE */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                        <p className="font-medium text-slate-900">Raw Data File</p>
                        <p className="text-xs text-slate-500">
                            {session.raw_file_path ? 'Uploaded' : 'Not uploaded yet'}
                        </p>
                    </div>

                    <div>
                        {session.raw_file_path ? (
                            <a
                                href={downloadUrls.raw}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors ${!downloadUrls.raw ? 'opacity-50 cursor-wait' : ''}`}
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </a>
                        ) : (
                            <label className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer transition-colors ${uploading ? 'opacity-70 cursor-wait' : ''}`}>
                                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                                {uploading ? 'Uploading...' : 'Upload Raw File'}
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={handleFileUpload}
                                    disabled={uploading}
                                />
                            </label>
                        )}
                    </div>
                </div>

                {/* 2. CLEANED FILE */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                        <p className="font-medium text-slate-900">Cleaned Data</p>
                        <p className="text-xs text-slate-500">
                            {session.cleaned_file_path ? 'Ready' : 'Pending processing'}
                        </p>
                    </div>

                    <div>
                        {session.cleaned_file_path ? (
                            <a
                                href={downloadUrls.cleaned}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </a>
                        ) : (
                            <span className="text-xs text-slate-400 italic">Processing...</span>
                        )}
                    </div>
                </div>

                {/* 3. REPORT FILE */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                        <p className="font-medium text-slate-900">Final Report</p>
                        <p className="text-xs text-slate-500">
                            {session.report_file_path ? 'Ready' : 'Pending analysis'}
                        </p>
                    </div>

                    <div>
                        {session.report_file_path ? (
                            <a
                                href={downloadUrls.report}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-purple-600 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </a>
                        ) : (
                            <span className="text-xs text-slate-400 italic">Pending...</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
