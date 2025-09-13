import React, { useState } from 'react';

const ConsultationList = ({ consultations }) => {
    const [filter, setFilter] = useState('all');
    const [sortBy, setSortBy] = useState('date');

    // Filter consultations based on selected filter
    const filteredConsultations = consultations.filter(consultation => {
        if (filter === 'all') return true;
        return consultation.type.toLowerCase() === filter;
    });

    // Sort consultations
    const sortedConsultations = [...filteredConsultations].sort((a, b) => {
        if (sortBy === 'date') {
            return new Date(b.date) - new Date(a.date);
        } else if (sortBy === 'severity') {
            const severityOrder = { high: 3, medium: 2, low: 1 };
            return severityOrder[b.severity] - severityOrder[a.severity];
        }
        return 0;
    });

    // Get severity badge color
    const getSeverityColor = (severity) => {
        switch (severity) {
            case 'high': return 'bg-red-100 text-red-800';
            case 'medium': return 'bg-yellow-100 text-yellow-800';
            case 'low': return 'bg-green-100 text-green-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Get status badge color
    const getStatusColor = (status) => {
        switch (status) {
            case 'Completed': return 'bg-green-100 text-green-800';
            case 'Processing': return 'bg-blue-100 text-blue-800';
            case 'Pending': return 'bg-yellow-100 text-yellow-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Get type badge color
    const getTypeColor = (type) => {
        switch (type) {
            case 'Disease': return 'bg-red-100 text-red-800';
            case 'Pest': return 'bg-purple-100 text-purple-800';
            case 'Nutrition': return 'bg-blue-100 text-blue-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Header and Filters */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <h1 className="text-2xl font-bold text-gray-800">Consultation History</h1>

                <div className="flex flex-wrap gap-4">
                    {/* Filter by type */}
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="all">All Types</option>
                        <option value="disease">Disease</option>
                        <option value="pest">Pest</option>
                        <option value="nutrition">Nutrition</option>
                    </select>

                    {/* Sort by */}
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="date">Sort by Date</option>
                        <option value="severity">Sort by Severity</option>
                    </select>
                </div>
            </div>

            {/* Consultation List */}
            <div className="space-y-4">
                {sortedConsultations.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                        No consultations found matching your criteria.
                    </div>
                ) : (
                    sortedConsultations.map((consultation) => (
                        <div
                            key={consultation.id}
                            className="bg-gray-50 rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow duration-200"
                        >
                            {/* Header */}
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                                <h2 className="text-xl font-semibold text-gray-800">
                                    {consultation.title}
                                </h2>
                                <div className="flex flex-wrap gap-2">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(consultation.type)}`}>
                                        {consultation.type}
                                    </span>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(consultation.severity)}`}>
                                        {consultation.severity.charAt(0).toUpperCase() + consultation.severity.slice(1)}
                                    </span>
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(consultation.status)}`}>
                                        {consultation.status}
                                    </span>
                                </div>
                            </div>

                            {/* Description */}
                            <p className="text-gray-600 mb-4">
                                {consultation.description}
                            </p>

                            {/* Recommendation */}
                            {consultation.recommendation && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                                    <h3 className="font-semibold text-green-800 mb-2">Recommendation:</h3>
                                    <p className="text-green-700 whitespace-pre-line">
                                        {consultation.recommendation}
                                    </p>
                                </div>
                            )}

                            {/* Footer */}
                            <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                                <span className="text-sm text-gray-500">
                                    Consultation ID: #{consultation.id}
                                </span>
                                <span className="text-sm text-gray-500">
                                    Date: {consultation.date}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Summary */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                    Showing {sortedConsultations.length} of {consultations.length} consultations
                </p>
            </div>
        </div>
    );
};
export default ConsultationList;
