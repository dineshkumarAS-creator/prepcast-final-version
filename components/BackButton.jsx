import React from 'react';
import { ArrowLeft } from 'lucide-react';

export const BackButton = ({ onClick, label = "Back" }) => {
    return (
        <button
            onClick={onClick}
            className="flex items-center text-slate-500 hover:text-slate-800 transition-colors font-medium text-sm px-3 py-2 rounded-lg hover:bg-slate-100"
        >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {label}
        </button>
    );
};
