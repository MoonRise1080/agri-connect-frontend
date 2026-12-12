import React from "react";

export default function FeatureCard({ logo: Logo, header, subtext }) {
    return (
        <div className="w-full rounded-2xl border border-blue-300 bg-blue-200 p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="flex flex-col items-center text-center">
                {/* Logo container - fixed to properly render Lucide icons */}
                <div className="h-16 w-16 flex items-center justify-center rounded-xl bg-blue-500 mb-4">
                    {Logo ? (
                        <Logo size={32} />
                    ) : (
                        <div className="h-11 w-11 flex items-center justify-center rounded-xl bg-gradient-to-br from-gray-900 to-gray-600 text-white font-semibold">
                            {header ? header.charAt(0).toUpperCase() : "?"}
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {header}
                    </h3>
                    <p className="text-gray-600">
                        {subtext}
                    </p>
                </div>
            </div>
        </div>
    );
}
