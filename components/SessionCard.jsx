import React from 'react';
import { Play, Share2, Trash2, Pin, FileText, CheckCircle, BarChart2 } from 'lucide-react';

export const SessionCard = ({ session, onOpen, onDelete, onShare, onPin, formatTimeAgo }) => {
    const getSessionTypeBadge = (type) => {
        const badges = {
            survey: 'bg-blue-100 text-blue-700',
            dynamic: 'bg-purple-100 text-purple-700',
            batch: 'bg-green-100 text-green-700'
        };
        return badges[type] || badges.survey;
    };

    // Calculate progress percentage
    const progress = Math.round((session.current_step / (session.total_steps || 6)) * 100);
    const radius = 18;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
        <div className={`bg-white rounded-lg border transition-all p-6 relative group ${session.is_pinned ? 'border-blue-300 shadow-md' : 'border-slate-200 hover:shadow-lg'}`}>
            {/* Pin Button */}
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onPin(session);
                }}
                className={`absolute top-4 right-4 p-1.5 rounded-full transition-colors ${session.is_pinned ? 'bg-blue-100 text-blue-600' : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'}`}
                title={session.is_pinned ? "Unpin session" : "Pin session"}
            >
                <Pin className={`w-4 h-4 ${session.is_pinned ? 'fill-current' : ''}`} />
            </button>

            {/* Header */}
            <div className="flex items-start justify-between mb-4 pr-8">
                <div>
                    <h3 className="text-lg font-semibold text-slate-900 mb-1 truncate max-w-[200px]" title={session.session_name}>
                        {session.session_name}
                    </h3>
                    <span className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${getSessionTypeBadge(session.session_type)}`}>
                        {session.session_type}
                    </span>
                </div>
            </div>

            {/* Description */}
            <p className="text-sm text-slate-600 mb-6 line-clamp-2 h-10">
                {session.description || 'No description provided.'}
            </p>

            {/* Progress & Status */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                    {/* Progress Ring */}
                    <div className="relative w-12 h-12 flex items-center justify-center">
                        <svg className="transform -rotate-90 w-12 h-12">
                            <circle
                                cx="24"
                                cy="24"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="transparent"
                                className="text-slate-100"
                            />
                            <circle
                                cx="24"
                                cy="24"
                                r={radius}
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="transparent"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                className="text-blue-600 transition-all duration-500 ease-in-out"
                            />
                        </svg>
                        <span className="absolute text-xs font-semibold text-slate-700">{progress}%</span>
                    </div>
                    <div className="text-xs text-slate-500">
                        <p>Step {session.current_step} of {session.total_steps || 6}</p>
                        <p>{session.processed_record_count || 0} records</p>
                    </div>
                </div>
            </div>

            {/* File Status Badges */}
            <div className="flex gap-2 mb-6">
                <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium ${session.raw_file_path ? 'bg-slate-100 text-slate-700' : 'bg-slate-50 text-slate-300'}`}>
                    <FileText className="w-3 h-3" /> Raw
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium ${session.cleaned_file_path || session.processed_data ? 'bg-blue-50 text-blue-700' : 'bg-slate-50 text-slate-300'}`}>
                    <CheckCircle className="w-3 h-3" /> Cleaned
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium ${session.report_file_path || session.statistics ? 'bg-green-50 text-green-700' : 'bg-slate-50 text-slate-300'}`}>
                    <BarChart2 className="w-3 h-3" /> Report
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="text-xs text-slate-400">
                    {formatTimeAgo(session.last_accessed || session.updated_at)}
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={onOpen}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Open session"
                    >
                        <Play className="w-4 h-4 fill-current" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onShare && onShare();
                        }}
                        className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                        title="Share session"
                    >
                        <Share2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete();
                        }}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete session"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};
