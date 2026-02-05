import { useState, useMemo } from 'react';
import CompactPredictionCard from '../components/PredictionCard.js';

function MembersTab({ predictions }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('any');
  const [sortBy, setSortBy] = useState('highestRisk');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredPredictions = useMemo(() => {
    let filtered = [...predictions];
    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.email.toLowerCase().includes(query)
      );
    }
    // Risk filter
    if (riskFilter !== 'any') {
      filtered = filtered.filter(p => p.riskLevel === riskFilter);
    }
    const riskScore = (level) => {
      if (level === 'high') return 3;
      if (level === 'medium') return 2;
      return 1;
    };

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'highestRisk':
          return riskScore(b.riskLevel) - riskScore(a.riskLevel);
        case 'lowestRisk':
          return riskScore(a.riskLevel) - riskScore(b.riskLevel);
        case 'highestAttendance':
          return (b.attendance || 0) - (a.attendance || 0);
        case 'lowestAttendance':
          return (a.attendance || 0) - (b.attendance || 0);
        case 'newest':
          return (a.membershipDurationDays || 0) - (b.membershipDurationDays || 0);
        case 'oldest':
          return (b.membershipDurationDays || 0) - (a.membershipDurationDays || 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [predictions, searchQuery, riskFilter, sortBy]);

  const totalPages = Math.ceil(filteredPredictions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPredictions = filteredPredictions.slice(startIndex, startIndex + itemsPerPage);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  return (

    <div>
      {/* Header Section */}
      <div style={{
        marginBottom: '24px'
      }}>
        <h2 style={{
          fontSize: '24px',
          fontWeight: '700',
          color: '#0f172a',
          margin: 0,
          marginBottom: '4px'
        }}>
          Member Directory
        </h2>
        <p style={{
          fontSize: '14px',
          color: '#64748b',
          margin: 0
        }}>
          Search, filter, and manage individual member retention profiles
        </p>
      </div>
      <div style={{
        background: 'white',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px'
        }}>
          <input
            type="text"
            placeholder="🔍 Search by name or email..."
            value={searchQuery}
            onChange={(e) => handleFilterChange(setSearchQuery)(e.target.value)}
            style={{
              padding: '10px 14px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s ease'
            }}
            onFocus={(e) => e.target.style.borderColor = '#6366f1'}
            onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
          />
          <select
            value={riskFilter}
            onChange={(e) => handleFilterChange(setRiskFilter)(e.target.value)}
            style={{
              padding: '10px 14px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'white',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="any">All Risk Levels</option>
            <option value="high">🔴 High Risk</option>
            <option value="medium">🟡 Medium Risk</option>
            <option value="low">🟢 Low Risk</option>
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => handleFilterChange(setSortBy)(e.target.value)}
            style={{
              padding: '10px 14px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              background: 'white',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="highestRisk">Highest Risk First</option>
            <option value="lowestRisk">Lowest Risk First</option>
            <option value="highestAttendance">Most Active First</option>
            <option value="lowestAttendance">Least Active First</option>
            <option value="newest">Newest Members</option>
            <option value="oldest">Longest Members</option>
          </select>
        </div>

        <div style={{
          marginTop: '12px',
          fontSize: '14px',
          color: '#6b7280',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span>
            Showing {paginatedPredictions.length} of {filteredPredictions.length} members
            {searchQuery && ` matching "${searchQuery}"`}
          </span>

          <div style={{ display: 'flex', gap: '16px', fontSize: '13px' }}>
            <span>
              🔴 {filteredPredictions.filter(p => p.riskLevel === 'high').length}
            </span>
            <span>
              🟡 {filteredPredictions.filter(p => p.riskLevel === 'medium').length}
            </span>
            <span>
              🟢 {filteredPredictions.filter(p => p.riskLevel === 'low').length}
            </span>
          </div>
        </div>
      </div>

      {paginatedPredictions.length > 0 ? (
        <div>
          {paginatedPredictions.map((prediction) => (
            <CompactPredictionCard
              key={prediction.email}
              prediction={prediction}
              onMemberDeleted={(email) => {
                window.location.reload();
              }}
            />
          ))}
        </div>
      ) : (
        <div style={{
          background: 'white',
          padding: '60px 20px',
          borderRadius: '12px',
          textAlign: 'center',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔍</div>
          <h3 style={{ margin: '0 0 8px 0', color: '#374151' }}>No members found</h3>
          <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>
            {searchQuery
              ? `No results for "${searchQuery}". Try a different search term.`
              : 'Upload a CSV file to see member predictions.'}
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '8px',
          marginTop: '24px'
        }}>
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            style={{
              padding: '8px 16px',
              background: currentPage === 1 ? '#f3f4f6' : '#6366f1',
              color: currentPage === 1 ? '#9ca3af' : 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            ← Previous
          </button>

          <div style={{ display: 'flex', gap: '4px' }}>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  style={{
                    padding: '8px 12px',
                    background: currentPage === pageNum ? '#6366f1' : 'white',
                    color: currentPage === pageNum ? 'white' : '#374151',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: currentPage === pageNum ? '600' : '500',
                    fontSize: '14px',
                    minWidth: '40px'
                  }}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            style={{
              padding: '8px 16px',
              background: currentPage === totalPages ? '#f3f4f6' : '#6366f1',
              color: currentPage === totalPages ? '#9ca3af' : 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

export default MembersTab;