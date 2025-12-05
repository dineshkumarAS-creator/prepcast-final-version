import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { Trash2, Upload, FileText, RefreshCw, AlertCircle } from 'lucide-react';

/**
 * SupabaseFileUploader
 * 
 * A self-contained component to manage file uploads with Supabase Storage.
 * Enforces the folder structure: session-files/{userId}/{filename}
 * 
 * @param {string} userId - The authenticated user's ID (Required)
 * @param {function} onUploadComplete - Callback when upload finishes
 */
export const SupabaseFileUploader = ({ userId, onUploadComplete }) => {
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // 1. LIST FILES
    // Fetches files from the user's specific folder
    const fetchFiles = async () => {
        if (!userId) return;
        setLoading(true);
        setError(null);

        try {
            // We list the contents of the folder named after the userId
            const { data, error } = await supabase
                .storage
                .from('session-files')
                .list(userId + '/', {
                    limit: 100,
                    offset: 0,
                    sortBy: { column: 'created_at', order: 'desc' },
                });

            if (error) throw error;
            setFiles(data || []);
        } catch (err) {
            console.error('Error listing files:', err.message);
            setError('Failed to load files: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFiles();
    }, [userId]);

    // 2. UPLOAD FILE
    // Uploads to: session-files/{userId}/{uuid}_{filename}
    const handleUpload = async (event) => {
        try {
            setError(null);
            const file = event.target.files[0];
            if (!file) return;

            setUploading(true);

            // Sanitize filename to avoid issues with special characters
            const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '');

            // Generate a UUID for uniqueness instead of Date.now()
            const uniqueId = crypto.randomUUID();

            // Construct the full path: userId/uuid_filename
            // This matches the RLS policy: name like auth.uid() || '/%'
            const filePath = `${userId}/${uniqueId}_${cleanName}`;

            const { data, error } = await supabase
                .storage
                .from('session-files')
                .upload(filePath, file, {
                    cacheControl: '3600',
                    upsert: false
                });

            if (error) throw error;

            // Success! Refresh list
            await fetchFiles();
            if (onUploadComplete) onUploadComplete(data);

        } catch (err) {
            console.error('Error uploading:', err.message);
            setError('Upload failed: ' + err.message);
        } finally {
            setUploading(false);
            // Reset input
            event.target.value = null;
        }
    };

    // 3. DELETE FILE
    // Removes file at: session-files/{userId}/{filename}
    const handleDelete = async (fileName) => {
        if (!window.confirm('Are you sure you want to delete this file?')) return;

        try {
            setError(null);
            // Reconstruct the full path using the userId and the file name from the list
            const filePath = `${userId}/${fileName}`;

            const { error } = await supabase
                .storage
                .from('session-files')
                .remove([filePath]);

            if (error) throw error;

            // Refresh list
            await fetchFiles();
        } catch (err) {
            console.error('Error deleting:', err.message);
            setError('Delete failed: ' + err.message);
        }
    };

    if (!userId) {
        return <div className="p-4 text-red-500">Error: No User ID provided to uploader.</div>;
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 max-w-2xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-slate-800 flex items-center">
                    <FileText className="w-5 h-5 mr-2 text-blue-600" />
                    My Files
                </h3>
                <button
                    onClick={fetchFiles}
                    className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                    title="Refresh List"
                >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center text-sm">
                    <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                    {error}
                </div>
            )}

            {/* Upload Area */}
            <div className="mb-8">
                <label className={`
          flex flex-col items-center justify-center w-full h-32 
          border-2 border-dashed rounded-lg cursor-pointer 
          transition-colors duration-200
          ${uploading
                        ? 'bg-slate-50 border-slate-300'
                        : 'border-blue-300 bg-blue-50 hover:bg-blue-100'
                    }
        `}>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className={`w-8 h-8 mb-3 ${uploading ? 'text-slate-400' : 'text-blue-500'}`} />
                        <p className="text-sm text-slate-600">
                            {uploading ? 'Uploading...' : 'Click to upload or drag and drop'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">CSV, Excel, PDF (Max 50MB)</p>
                    </div>
                    <input
                        type="file"
                        className="hidden"
                        onChange={handleUpload}
                        disabled={uploading}
                    />
                </label>
            </div>

            {/* File List */}
            <div className="space-y-3">
                {files.length === 0 && !loading ? (
                    <p className="text-center text-slate-500 py-8">No files uploaded yet.</p>
                ) : (
                    files.map((file, index) => (
                        <div key={file.id || `${file.name}-${index}`} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100 group hover:border-blue-200 transition-colors">
                            <div className="flex items-center overflow-hidden">
                                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-slate-200 mr-3 flex-shrink-0">
                                    <FileText className="w-5 h-5 text-slate-500" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                                    <p className="text-xs text-slate-500">
                                        {(file.metadata?.size / 1024).toFixed(1)} KB • {new Date(file.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() => handleDelete(file.name)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                title="Delete File"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};
