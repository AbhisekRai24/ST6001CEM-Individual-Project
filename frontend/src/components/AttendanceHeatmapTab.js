import { useState } from 'react';

function AttendanceHeatmapTab({ predictions = [] }) {
  console.log('First member in predictions:', predictions[0]);

  const [selectedMember, setSelectedMember] = useState(null);
  const [hoveredWeek, setHoveredWeek] = useState(null);
  const [filterRisk, setFilterRisk] = useState('all');
  const [sortBy, setSortBy] = useState('name');

  // Set initial selected member when predictions load
  if (!selectedMember && predictions.length > 0) {
    setSelectedMember(predictions[0]);
  }

  if (!predictions || predictions.length === 0) {
    return (
      <div style={{
        background: 'white',
        padding: '48px',
        borderRadius: '12px',
        textAlign: 'center',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '600', color: '#111827' }}>
          No Data Available
        </h3>
        <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
          Upload member data to see attendance visualizations
        </p>
      </div>
    );
  }

  // Filter predictions
  const filteredPredictions = predictions.filter(member => {
    if (filterRisk === 'all') return true;
    return member.riskLevel === filterRisk;
  });

  // Sort predictions
  const sortedPredictions = [...filteredPredictions].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'attendance') return b.attendance - a.attendance;
    if (sortBy === 'risk') {
      const riskOrder = { high: 3, medium: 2, low: 1 };
      return riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
    }
    return 0;
  });

  const generateWeeklyData = (member) => {
    const weeks = [];

    // Use only the 4 weeks available in the data
    for (let i = 1; i <= 4; i++) {
      const weekKey = `week${i}`;
      weeks.push({
        weekNumber: i,
        attendance: member[weekKey] || 0,
        label: i === 4 ? `Week ${i}` : `Week ${i}`,
        isHistorical: false
      });
    }

    return weeks;
  };
  const weeklyData = selectedMember ? generateWeeklyData(selectedMember) : [];

  // Enhanced color scale with better contrast
  const getHeatmapColor = (days) => {
    if (days === 0) return '#fee2e2'; // Light red - no attendance
    if (days === 1) return '#fca5a5'; // Red
    if (days === 2) return '#fb923c'; // Orange
    if (days === 3) return '#fbbf24'; // Amber/Yellow
    if (days === 4) return '#a3e635'; // Lime green
    if (days === 5) return '#4ade80'; // Green
    if (days === 6) return '#22c55e'; // Strong green
    return '#16a34a'; // Dark green (7 days)
  };

  const getHeatmapBorder = (days) => {
    if (days === 0) return '#ef4444';
    if (days <= 2) return '#f97316';
    if (days <= 4) return '#eab308';
    return '#16a34a';
  };

  const getAttendanceEmoji = (days) => {
    if (days === 0) return '😴';
    if (days === 1) return '🏃';
    if (days === 2) return '🏃‍♂️';
    if (days === 3) return '💪';
    if (days === 4) return '🏋️';
    if (days === 5) return '🏋️‍♂️';
    if (days === 6) return '💯';
    return '🔥';
  };

  const getAttendanceLabel = (days) => {
    if (days === 0) return 'Absent';
    if (days <= 2) return 'Low';
    if (days <= 4) return 'Moderate';
    if (days <= 5) return 'Good';
    return 'Excellent';
  };

  // Calculate statistics
  const totalAttendance = weeklyData.reduce((sum, w) => sum + w.attendance, 0);
  const avgAttendance = (totalAttendance / weeklyData.length).toFixed(1);
  const currentWeekData = weeklyData.slice(-4);
  const trend = currentWeekData.length >= 2 ?
    currentWeekData[currentWeekData.length - 1].attendance - currentWeekData[0].attendance : 0;
  const bestWeek = Math.max(...weeklyData.map(w => w.attendance));
  const worstWeek = Math.min(...weeklyData.map(w => w.attendance));

  console.log('Full selected member object:', selectedMember);

  // ADD THIS CONSOLE.LOG HERE (right after statistics, before return)
  console.log('Selected member data:', {
    name: selectedMember?.name,
    week5: selectedMember?.week5,
    week6: selectedMember?.week6,
    week7: selectedMember?.week7,
    week8: selectedMember?.week8
  });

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
          Attendance Heatmaps
        </h2>
        <p style={{
          fontSize: '14px',
          color: '#64748b',
          margin: 0
        }}>
          Visualize weekly attendance patterns and identify engagement trends
        </p>
      </div>

      {/* Main Content */}
      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>

        {/* Member Selector with Filters */}
        <div style={{
          flex: '0 0 320px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          height: 'fit-content',
          position: 'sticky',
          top: '24px'
        }}>
          {/* Filters Card */}
          <div style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #e5e7eb'
          }}>
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: '16px',
              fontWeight: '600',
              color: '#111827'
            }}>
              🔍 Filters & Sort
            </h3>


            {/* Risk Level Filter */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: '#374151',
                marginBottom: '8px'
              }}>
                Risk Level
              </label>
              <select
                value={filterRisk}
                onChange={(e) => setFilterRisk(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  background: 'white'
                }}
              >
                <option value="all">All Levels ({predictions.length})</option>
                <option value="high">🔴 High Risk ({predictions.filter(p => p.riskLevel === 'high').length})</option>
                <option value="medium">🟡 Medium Risk ({predictions.filter(p => p.riskLevel === 'medium').length})</option>
                <option value="low">🟢 Low Risk ({predictions.filter(p => p.riskLevel === 'low').length})</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: '600',
                color: '#374151',
                marginBottom: '8px'
              }}>
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '14px',
                  cursor: 'pointer',
                  background: 'white'
                }}
              >
                <option value="name">📝 Name (A-Z)</option>
                <option value="attendance">📊 Attendance (High to Low)</option>
                <option value="risk">⚠️ Risk Level (High to Low)</option>
              </select>
            </div>

            {/* Filter Results */}
            <div style={{
              marginTop: '16px',
              padding: '12px',
              background: '#f9fafb',
              borderRadius: '8px',
              fontSize: '13px',
              color: '#6b7280',
              textAlign: 'center'
            }}>
              Showing <strong style={{ color: '#111827' }}>{sortedPredictions.length}</strong> members
            </div>
          </div>

          {/* Member List */}
          <div style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #e5e7eb'
          }}>
            <h3 style={{
              margin: '0 0 16px 0',
              fontSize: '16px',
              fontWeight: '600',
              color: '#111827'
            }}>
              👥 Select Member
            </h3>

            <div style={{
              maxHeight: '400px',
              overflowY: 'auto'
            }}>
              {sortedPredictions.map((member) => (
                <button
                  key={member.email}
                  onClick={() => setSelectedMember(member)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    marginBottom: '8px',
                    background: selectedMember?.email === member.email ? '#eff6ff' : 'white',
                    border: selectedMember?.email === member.email ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    if (selectedMember?.email !== member.email) {
                      e.currentTarget.style.background = '#f9fafb';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedMember?.email !== member.email) {
                      e.currentTarget.style.background = 'white';
                    }
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '4px'
                  }}>
                    <span style={{ fontSize: '16px' }}>
                      {member.riskLevel === 'high' ? '🔴' : member.riskLevel === 'medium' ? '🟡' : '🟢'}
                    </span>
                    <span style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#111827',
                      flex: 1
                    }}>
                      {member.name}
                    </span>
                    <span style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#6366f1',
                      background: '#eff6ff',
                      padding: '2px 8px',
                      borderRadius: '4px'
                    }}>
                      {member.attendance}/wk
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #e5e7eb'
          }}>
            <h3 style={{
              margin: '0 0 12px 0',
              fontSize: '14px',
              fontWeight: '600',
              color: '#111827'
            }}>
              📊 Attendance Scale
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
              {[
                { days: '7 days', emoji: '🔥', color: '#16a34a', label: 'Perfect Week!' },
                { days: '5-6 days', emoji: '🏋️‍♂️', color: '#22c55e', label: 'Excellent' },
                { days: '3-4 days', emoji: '💪', color: '#fbbf24', label: 'Moderate' },
                { days: '1-2 days', emoji: '🏃‍♂️', color: '#fb923c', label: 'Low' },
                { days: '0 days', emoji: '😴', color: '#fee2e2', label: 'Absent' }
              ].map((item, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '18px' }}>{item.emoji}</span>
                  <div style={{
                    width: '40px',
                    height: '24px',
                    background: item.color,
                    borderRadius: '4px',
                    border: '2px solid #e5e7eb'
                  }}></div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', color: '#111827' }}>{item.days}</div>
                    <div style={{ fontSize: '11px', color: '#6b7280' }}>{item.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Heatmap Visualization */}
        <div style={{ flex: '1', minWidth: '600px' }}>
          {selectedMember && (
            <>
              {/* Member Info Card */}
              <div style={{
                background: 'white',
                padding: '24px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid #e5e7eb',
                marginBottom: '24px'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '20px'
                }}>
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      marginBottom: '8px'
                    }}>
                      <span style={{ fontSize: '28px' }}>
                        {selectedMember.riskLevel === 'high' ? '🔴' :
                          selectedMember.riskLevel === 'medium' ? '🟡' : '🟢'}
                      </span>
                      <h2 style={{
                        margin: 0,
                        fontSize: '26px',
                        fontWeight: '700',
                        color: '#111827'
                      }}>
                        {selectedMember.name}
                      </h2>
                    </div>
                    <p style={{
                      margin: '0 0 0 40px',
                      fontSize: '14px',
                      color: '#6b7280'
                    }}>
                      {selectedMember.email}
                    </p>
                  </div>

                  <div style={{
                    padding: '10px 20px',
                    background: selectedMember.riskLevel === 'high' ? '#fef2f2' :
                      selectedMember.riskLevel === 'medium' ? '#fef3c7' : '#f0fdf4',
                    border: `2px solid ${selectedMember.riskLevel === 'high' ? '#fecaca' :
                      selectedMember.riskLevel === 'medium' ? '#fde68a' : '#bbf7d0'}`,
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: '700',
                    color: selectedMember.riskLevel === 'high' ? '#991b1b' :
                      selectedMember.riskLevel === 'medium' ? '#92400e' : '#166534'
                  }}>
                    {selectedMember.riskLevel.toUpperCase()} RISK
                  </div>
                </div>

                {/* Enhanced Stats */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '16px'
                }}>
                  <div style={{
                    padding: '16px',
                    background: '#eff6ff',
                    borderRadius: '10px',
                    border: '2px solid #bfdbfe',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', color: '#1e40af', marginBottom: '4px' }}>
                      {avgAttendance}
                    </div>
                    <div style={{ fontSize: '13px', color: '#3b82f6', fontWeight: '600' }}>Avg Days/Week</div>
                  </div>

                  <div style={{
                    padding: '16px',
                    background: trend < 0 ? '#fef2f2' : trend > 0 ? '#f0fdf4' : '#f9fafb',
                    borderRadius: '10px',
                    border: `2px solid ${trend < 0 ? '#fecaca' : trend > 0 ? '#bbf7d0' : '#e5e7eb'}`,
                    textAlign: 'center'
                  }}>
                    <div style={{
                      fontSize: '32px',
                      fontWeight: '700',
                      color: trend < 0 ? '#ef4444' : trend > 0 ? '#10b981' : '#6b7280',
                      marginBottom: '4px'
                    }}>
                      {trend > 0 ? '+' : ''}{trend}
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', fontWeight: '600' }}>
                      {trend < 0 ? '📉 Declining' : trend > 0 ? '📈 Improving' : '➡️ Stable'}
                    </div>
                  </div>

                  <div style={{
                    padding: '16px',
                    background: '#fef3c7',
                    borderRadius: '10px',
                    border: '2px solid #fde68a',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', color: '#92400e', marginBottom: '4px' }}>
                      {bestWeek}
                    </div>
                    <div style={{ fontSize: '13px', color: '#d97706', fontWeight: '600' }}>Best Week</div>
                  </div>

                  <div style={{
                    padding: '16px',
                    background: '#f0fdfa',
                    borderRadius: '10px',
                    border: '2px solid #99f6e4',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontSize: '32px', fontWeight: '700', color: '#0f766e', marginBottom: '4px' }}>
                      {totalAttendance}
                    </div>
                    <div style={{ fontSize: '13px', color: '#14b8a6', fontWeight: '600' }}>Total Visits</div>
                  </div>
                </div>
              </div>

              {/* Heatmap Calendar - LARGER & CLEARER */}
              <div style={{
                background: 'white',
                padding: '32px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                border: '1px solid #e5e7eb'
              }}>
                <h3 style={{
                  margin: '0 0 24px 0',
                  fontSize: '20px',
                  fontWeight: '700',
                  color: '#111827'
                }}>
                  📅 4-Week Attendance Heatmap
                </h3>

                {/* Heatmap Grid - BIGGER SQUARES */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                  gap: '16px',
                  marginBottom: '32px'
                }}>
                  {weeklyData.map((week) => (
                    <div
                      key={week.weekNumber}
                      onMouseEnter={() => setHoveredWeek(week)}
                      onMouseLeave={() => setHoveredWeek(null)}
                      style={{
                        position: 'relative',
                        padding: '20px',
                        background: getHeatmapColor(week.attendance),
                        border: `3px solid ${getHeatmapBorder(week.attendance)}`,
                        borderRadius: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        transform: hoveredWeek?.weekNumber === week.weekNumber ? 'scale(1.08)' : 'scale(1)',
                        boxShadow: hoveredWeek?.weekNumber === week.weekNumber ?
                          '0 12px 24px rgba(0,0,0,0.2)' : '0 4px 6px rgba(0,0,0,0.1)'
                      }}
                    >
                      {/* Emoji */}
                      <div style={{
                        fontSize: '48px',
                        textAlign: 'center',
                        marginBottom: '8px'
                      }}>
                        {getAttendanceEmoji(week.attendance)}
                      </div>

                      {/* Days Count */}
                      <div style={{
                        fontSize: '28px',
                        fontWeight: '900',
                        textAlign: 'center',
                        color: '#111827',
                        marginBottom: '4px',
                        textShadow: '0 1px 2px rgba(0,0,0,0.1)'
                      }}>
                        {week.attendance}
                      </div>

                      {/* Label */}
                      <div style={{
                        fontSize: '11px',
                        textAlign: 'center',
                        color: '#374151',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}>
                        {week.label}
                      </div>

                      {/* Status Label */}
                      <div style={{
                        fontSize: '10px',
                        textAlign: 'center',
                        color: '#6b7280',
                        fontWeight: '600',
                        marginTop: '4px'
                      }}>
                        {getAttendanceLabel(week.attendance)}
                      </div>

                      {/* Actual Data Badge */}
                      {false && !week.isHistorical && (<div style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        background: '#6366f1',
                        color: 'white',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        fontSize: '9px',
                        fontWeight: '700',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                      }}>
                        ACTUAL
                      </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Hover Tooltip - Enhanced */}
                {hoveredWeek && (
                  <div style={{
                    padding: '20px',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    borderRadius: '12px',
                    marginBottom: '24px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                  }}>
                    <div style={{
                      fontSize: '18px',
                      fontWeight: '700',
                      marginBottom: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px'
                    }}>
                      <span style={{ fontSize: '32px' }}>{getAttendanceEmoji(hoveredWeek.attendance)}</span>
                      <span>{hoveredWeek.label} Details</span>
                    </div>
                    <div style={{ fontSize: '14px', lineHeight: '1.8' }}>
                      • <strong>Attendance:</strong> {hoveredWeek.attendance} days ({getAttendanceLabel(hoveredWeek.attendance)})
                      <br />
                      • <strong>Performance:</strong> {hoveredWeek.attendance === 0 ? 'No gym visits this week' :
                        hoveredWeek.attendance <= 2 ? 'Below target - needs improvement' :
                          hoveredWeek.attendance <= 4 ? 'Meeting minimum requirements' :
                            'Exceeding expectations! 🎉'}
                    </div>
                  </div>
                )}

                {/* Weekly Breakdown - Enhanced */}
                <div style={{
                  padding: '20px',
                  background: '#f9fafb',
                  borderRadius: '12px',
                  border: '1px solid #e5e7eb'
                }}>
                  <h4 style={{
                    margin: '0 0 16px 0',
                    fontSize: '16px',
                    fontWeight: '700',
                    color: '#111827'
                  }}>
                    📈 Weekly Breakdown
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                      { label: 'Week 1', value: selectedMember.week1 || 0 },
                      { label: 'Week 2', value: selectedMember.week2 || 0 },
                      { label: 'Week 3', value: selectedMember.week3 || 0 },
                      { label: 'Week 4', value: selectedMember.week4 || 0 }
                    ].map((item, idx) => (
                      <div key={idx} style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '14px',
                        background: 'white',
                        borderRadius: '8px',
                        border: '2px solid #e5e7eb'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '24px' }}>{getAttendanceEmoji(item.value)}</span>
                          <span style={{ fontSize: '14px', fontWeight: '600', color: '#374151' }}>
                            {item.label}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div style={{
                            width: '150px',
                            height: '12px',
                            background: '#e5e7eb',
                            borderRadius: '6px',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${(item.value / 7) * 100}%`,
                              height: '100%',
                              background: getHeatmapColor(item.value),
                              transition: 'width 0.3s ease'
                            }}></div>
                          </div>
                          <span style={{
                            fontSize: '18px',
                            fontWeight: '700',
                            color: '#111827',
                            minWidth: '60px'
                          }}>
                            {item.value} days
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AttendanceHeatmapTab;