import { useState } from 'react';

function SearchDelete({ onDataChange }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showConfirmDelete, setShowConfirmDelete] = useState(false);
    const [deleteType, setDeleteType] = useState(''); // 'all' or 'high-risk'

    // Search members
    const handleSearch = async () => {
        if (!searchQuery.trim()) {
            alert('Please enter a search term');
            return;
        }

        setIsSearching(true);
        try {
            const response = await fetch(
                `http://localhost:5000/search?q=${encodeURIComponent(searchQuery)}`
            );
            const data = await response.json();
            setSearchResults(data.results || []);
        } catch (error) {
            console.error('Search failed:', error);
            alert('Search failed. Please try again.');
        } finally {
            setIsSearching(false);
        }
    };

    // Delete single member
    const handleDeleteMember = async (email) => {
        if (!confirm(`Delete member ${email}?`)) return;

        try {
            const response = await fetch(
                `http://localhost:5000/delete-member/${encodeURIComponent(email)}`,
                { method: 'DELETE' }
            );
            
            if (response.ok) {
                alert('Member deleted successfully');
                setSearchResults(searchResults.filter(r => r.email !== email));
                if (onDataChange) onDataChange();
            } else {
                alert('Delete failed');
            }
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Delete failed. Please try again.');
        }
    };

    // Clear all data
    const handleClearAll = async () => {
        try {
            const response = await fetch('http://localhost:5000/clear-all', {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (response.ok) {
                alert(`Deleted ${data.members_deleted} members and ${data.predictions_deleted} predictions`);
                setSearchResults([]);
                setShowConfirmDelete(false);
                if (onDataChange) onDataChange();
            } else {
                alert('Delete failed: ' + data.error);
            }
        } catch (error) {
            console.error('Clear all failed:', error);
            alert('Delete failed. Please try again.');
        }
    };

    // Delete high-risk members
    const handleDeleteHighRisk = async () => {
        try {
            const response = await fetch('http://localhost:5000/delete-high-risk', {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (response.ok) {
                alert(`Deleted ${data.members_deleted} high-risk members`);
                setSearchResults([]);
                setShowConfirmDelete(false);
                if (onDataChange) onDataChange();
            } else {
                alert('Delete failed: ' + data.error);
            }
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Delete failed. Please try again.');
        }
    };

    // Export to CSV
    const handleExport = async () => {
        try {
            window.open('http://localhost:5000/export-predictions', '_blank');
        } catch (error) {
            console.error('Export failed:', error);
            alert('Export failed. Please try again.');
        }
    };

    return (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
            <h3>🔧 Admin Panel</h3>

            {/* Search Section */}
            <div style={{
                padding: '16px',
                background: '#f8fafc',
                borderRadius: '8px',
                marginBottom: '16px'
            }}>
                <strong style={{ display: 'block', marginBottom: '8px' }}>
                    🔍 Search Members
                </strong>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                        style={{
                            flex: 1,
                            padding: '8px 12px',
                            border: '1px solid #e2e8f0',
                            borderRadius: '6px',
                            fontSize: '14px'
                        }}
                    />
                    <button
                        onClick={handleSearch}
                        disabled={isSearching}
                        style={{
                            padding: '8px 16px',
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '600',
                            minWidth: '100px'
                        }}
                    >
                        {isSearching ? 'Searching...' : 'Search'}
                    </button>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                    <div style={{ marginTop: '16px' }}>
                        <p style={{ margin: '0 0 8px 0', color: '#64748b', fontSize: '14px' }}>
                            Found {searchResults.length} result(s)
                        </p>
                        <div style={{
                            maxHeight: '300px',
                            overflowY: 'auto',
                            border: '1px solid #e2e8f0',
                            borderRadius: '6px'
                        }}>
                            {searchResults.map((result) => (
                                <div key={result.email} style={{
                                    padding: '12px',
                                    borderBottom: '1px solid #e2e8f0',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div>
                                        <strong>{result.name}</strong>
                                        <p style={{
                                            margin: '4px 0 0 0',
                                            fontSize: '13px',
                                            color: '#64748b'
                                        }}>
                                            {result.email} • Risk: <span style={{
                                                color: result.riskLevel === 'high' ? '#ef4444' :
                                                       result.riskLevel === 'medium' ? '#f59e0b' : '#22c55e',
                                                fontWeight: '600'
                                            }}>{result.riskLevel}</span>
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => handleDeleteMember(result.email)}
                                        style={{
                                            padding: '6px 12px',
                                            background: '#ef4444',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            fontWeight: '600'
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Bulk Actions Section */}
            <div style={{
                padding: '16px',
                background: '#fef3c7',
                border: '1px solid #fde68a',
                borderRadius: '8px',
                marginBottom: '16px'
            }}>
                <strong style={{ display: 'block', marginBottom: '12px', color: '#92400e' }}>
                    ⚠️ Bulk Actions
                </strong>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '8px'
                }}>
                    <button
                        onClick={() => {
                            setDeleteType('all');
                            setShowConfirmDelete(true);
                        }}
                        style={{
                            padding: '10px 16px',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600'
                        }}
                    >
                        🗑️ Clear All Data
                    </button>
                    <button
                        onClick={() => {
                            setDeleteType('high-risk');
                            setShowConfirmDelete(true);
                        }}
                        style={{
                            padding: '10px 16px',
                            background: '#f59e0b',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600'
                        }}
                    >
                        ⚡ Delete High-Risk
                    </button>
                    <button
                        onClick={handleExport}
                        style={{
                            padding: '10px 16px',
                            background: '#22c55e',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '14px',
                            fontWeight: '600'
                        }}
                    >
                        📥 Export CSV
                    </button>
                </div>
            </div>

            {/* Confirmation Modal */}
            {showConfirmDelete && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div style={{
                        background: 'white',
                        padding: '24px',
                        borderRadius: '12px',
                        maxWidth: '400px',
                        width: '90%'
                    }}>
                        <h3 style={{ margin: '0 0 12px 0', color: '#ef4444' }}>
                            ⚠️ Confirm Delete
                        </h3>
                        <p style={{ margin: '0 0 20px 0', color: '#64748b' }}>
                            {deleteType === 'all' 
                                ? 'This will delete ALL members and predictions. This action cannot be undone!'
                                : 'This will delete all high-risk members. This action cannot be undone!'}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowConfirmDelete(false)}
                                style={{
                                    padding: '8px 16px',
                                    background: '#e2e8f0',
                                    color: '#334155',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '600'
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    if (deleteType === 'all') {
                                        handleClearAll();
                                    } else {
                                        handleDeleteHighRisk();
                                    }
                                }}
                                style={{
                                    padding: '8px 16px',
                                    background: '#ef4444',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    cursor: 'pointer',
                                    fontWeight: '600'
                                }}
                            >
                                Yes, Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Info Section */}
            <div style={{
                padding: '12px',
                background: '#eff6ff',
                border: '1px solid #dbeafe',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#1e40af'
            }}>
                <strong>💡 Tips:</strong>
                <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
                    <li>Use search to find specific members quickly</li>
                    <li>Export CSV for reports and analysis</li>
                    <li>Clear all data when testing new uploads</li>
                </ul>
            </div>
        </div>
    );
}

export default SearchDelete;