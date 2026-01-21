import { useState, useEffect } from 'react';
import ConsistencyHeatmap from "../components/ConsistencyHeatmap.jsx";


function CompactPredictionCard({ prediction, onMemberDeleted }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [notes, setNotes] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [isLoadingNotes, setIsLoadingNotes] = useState(false);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState(false);


  const {
    name,
    email,
    age,
    attendance,
    week1,
    week2,
    week3,
    week4,
    gender,
    retentionProbability,
    riskLevel,
    recommendations,
    predictedDaysUntilChurn,
    membershipDurationDays,
    confidence,
    predictionSource,
    riskFactors,
  } = prediction;

  // Calculate metrics

  const retentionPercentage = (retentionProbability * 100).toFixed(0);
  const hasWeeklyData = week1 !== undefined && week4 !== undefined;
  const attendanceTrend = hasWeeklyData ? week4 - week1 : 0;
  // const isMLPrediction = predictionSource && predictionSource !== 'rule_based';
  const actualModelSource = prediction.modelUsed || predictionSource;
  const isMLPrediction = actualModelSource && actualModelSource !== 'rule_based';


  // Progress bar color
  const getProgressBarColor = (retention) => {
    if (retention >= 0.70) return '#10b981';
    if (retention >= 0.40) return '#f59e0b';
    return '#ef4444';
  };

  const progressBarColor = getProgressBarColor(retentionProbability);
  const progressBarWidth = `${retentionPercentage}%`;

  // Risk emoji
  const riskEmoji = riskLevel === 'high' ? '🔴' : riskLevel === 'medium' ? '🟡' : '🟢';

  // Attendance bar color
  const getAttendanceColor = (count) => {
    if (count >= 4) return '#10b981';
    if (count >= 2) return '#f59e0b';
    return '#ef4444';
  };

  // Load notes when Actions tab is opened
  useEffect(() => {
    if (activeTab === 'actions' && isExpanded) {
      loadNotes();
      loadAlerts();
    }
  }, [activeTab, isExpanded]);

  // Load member notes
  const loadNotes = async () => {
    setIsLoadingNotes(true);
    try {
      const response = await fetch(`http://localhost:5000/get-notes/${encodeURIComponent(email)}`);
      const data = await response.json();
      if (response.ok) {
        setNotes(data.notes || []);
      }
    } catch (error) {
      console.error('Failed to load notes:', error);
    } finally {
      setIsLoadingNotes(false);
    }
  };

  // Load alert history
  const loadAlerts = async () => {
    setIsLoadingAlerts(true);
    try {
      const response = await fetch(`http://localhost:5000/get-alerts/${encodeURIComponent(email)}`);
      const data = await response.json();
      if (response.ok) {
        setAlerts(data.alerts || []);
      }
    } catch (error) {
      console.error('Failed to load alerts:', error);
    } finally {
      setIsLoadingAlerts(false);
    }
  };

  // Send alert email
  const handleSendAlert = async () => {
    if (!confirm(`Send retention alert to ${name}?\n\nThis will send an email encouraging them to return to the gym.`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/send-alert/${encodeURIComponent(email)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✅ Alert sent successfully!\n\nTo: ${name}\nSubject: ${data.alert.subject}\n\nThe alert has been logged in the system.`);
        loadAlerts(); // Refresh alert history
      } else {
        alert(`❌ Failed to send alert: ${data.error}`);
      }
    } catch (error) {
      console.error('Send alert error:', error);
      alert('❌ Failed to send alert. Please try again.');
    }
  };

  // Add note
  const handleAddNote = async () => {
    const noteText = prompt(`Add note for ${name}:`);

    if (!noteText || !noteText.trim()) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/add-note/${encodeURIComponent(email)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          note: noteText.trim(),
          staffName: 'Staff'  // In production: get from auth
        })
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✅ Note added successfully!\n\n"${noteText}"\n\nNote has been saved to member's record.`);
        loadNotes(); // Refresh notes
      } else {
        alert(`❌ Failed to add note: ${data.error}`);
      }
    } catch (error) {
      console.error('Add note error:', error);
      alert('❌ Failed to add note. Please try again.');
    }
  };

  // Delete member
  const handleDelete = async () => {
    if (!confirm(`⚠️ Delete ${name}?\n\nThis will permanently remove:\n• Member record\n• Prediction data\n• All notes and alerts\n\nThis action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:5000/delete-member/${encodeURIComponent(email)}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        alert(`✅ ${name} has been deleted successfully.`);

        // Call parent callback to refresh data
        if (onMemberDeleted) {
          onMemberDeleted(email);
        } else {
          // Fallback: reload page
          window.location.reload();
        }
      } else {
        const data = await response.json();
        alert(`❌ Delete failed: ${data.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('❌ Delete failed. Please try again.');
    }
  };

  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      marginBottom: '16px',
      border: '1px solid #e5e7eb',
      transition: 'all 0.3s ease'
    }}>
      {/* Progress Bar */}
      <div style={{
        height: '6px',
        background: '#f3f4f6',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          left: 0,
          top: 0,
          height: '100%',
          width: progressBarWidth,
          background: progressBarColor,
          transition: 'width 0.5s ease'
        }}></div>
      </div>

      {/* Card Header */}
      <div style={{ padding: '16px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '8px'
        }}>
          <div style={{ flex: 1 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '4px'
            }}>
              <span style={{ fontSize: '16px' }}>{riskEmoji}</span>
              <h3 style={{
                margin: 0,
                fontSize: '18px',
                fontWeight: '600',
                color: '#111827'
              }}>
                {name}
              </h3>
            </div>
            <p style={{
              margin: '0 0 0 32px',
              fontSize: '14px',
              color: '#6b7280'
            }}>
              {email}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
            <div style={{
              fontSize: '20px',
              fontWeight: '700',
              color: progressBarColor
            }}>
              {retentionPercentage}%
            </div>
            {isMLPrediction && (
              <span style={{
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                color: 'white',
                padding: '2px 8px',
                borderRadius: '10px',
                fontSize: '11px',
                fontWeight: '600'
              }}>
                🤖 ML ({actualModelSource === 'lightgbm' ? 'LightGBM' :
                  actualModelSource === 'random_forest' ? 'Random Forest' :
                    actualModelSource.replace('_', ' ')})
              </span>
            )}

          </div>
        </div>

        {/* Metrics Row */}
        <div style={{
          display: 'flex',
          gap: '20px',
          flexWrap: 'wrap',
          fontSize: '13px',
          color: '#6b7280',
          marginTop: '12px'
        }}>
          <span>
            <strong style={{ color: '#374151' }}>🎯</strong> {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
          </span>
          <span>
            <strong style={{ color: '#374151' }}>📊</strong> {attendance}visits/week
          </span>
          <span>
            <strong style={{ color: '#374151' }}>⏱️</strong>Member for {membershipDurationDays} days
          </span>
          {confidence !== undefined && (
            <span>
              <strong style={{ color: '#374151' }}>💪</strong>Prediction reliability: {confidence.toFixed(0)}% confident
            </span>
          )}
        </div>

        {/* Expand/Collapse Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          style={{
            width: '100%',
            marginTop: '12px',
            padding: '8px',
            background: isExpanded ? '#f3f4f6' : '#6366f1',
            color: isExpanded ? '#374151' : 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: '600',
            transition: 'all 0.2s ease'
          }}
        >
          {isExpanded ? 'Close ✕' : 'View Details ▼'}
        </button>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <>
          {/* Additional Info */}
          <div style={{
            padding: '0 16px 12px 16px',
            fontSize: '13px',
            color: '#6b7280',
            borderBottom: '1px solid #e5e7eb'
          }}>
            Age {age} · {gender || 'Other'}
          </div>

          {/* Tab Navigation */}
          <div style={{
            display: 'flex',
            borderBottom: '2px solid #f3f4f6',
            background: '#fafafa'
          }}>
            {[
              { id: 'overview', label: '📋 Overview' },
              { id: 'attendance', label: '📊 Attendance' },
              { id: 'actions', label: '💡 Actions' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  padding: '12px',
                  background: activeTab === tab.id ? 'white' : 'transparent',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? '2px solid #6366f1' : '2px solid transparent',
                  color: activeTab === tab.id ? '#6366f1' : '#6b7280',
                  fontWeight: activeTab === tab.id ? '600' : '500',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  marginBottom: '-2px'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div style={{ padding: '16px' }}>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div>
                {/* Metric Cards */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: '12px',
                  marginBottom: '16px'
                }}>
                  <div style={{
                    padding: '12px',
                    background: '#f0fdf4',
                    borderRadius: '8px',
                    border: '1px solid #bbf7d0'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#166534' }}>
                      {retentionPercentage}%
                    </div>
                    <div style={{ fontSize: '12px', color: '#16a34a', marginTop: '4px' }}>
                      Retention
                    </div>
                  </div>

                  <div style={{
                    padding: '12px',
                    background: '#eff6ff',
                    borderRadius: '8px',
                    border: '1px solid #bfdbfe'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#1e40af' }}>
                      {attendance}
                    </div>
                    <div style={{ fontSize: '12px', color: '#2563eb', marginTop: '4px' }}>
                      days/week
                    </div>
                  </div>

                  <div style={{
                    padding: '12px',
                    background: '#fef3c7',
                    borderRadius: '8px',
                    border: '1px solid #fde68a'
                  }}>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e' }}>
                      {predictedDaysUntilChurn}
                    </div>
                    <div style={{ fontSize: '12px', color: '#d97706', marginTop: '4px' }}>
                      days until dropout
                    </div>
                  </div>
                </div>

                {/* Risk Assessment */}
                <div style={{
                  padding: '12px',
                  background: '#fafafa',
                  borderRadius: '8px',
                  marginBottom: '12px'
                }}>
                  <strong style={{ fontSize: '14px', color: '#374151', display: 'block', marginBottom: '8px' }}>
                    Risk Assessment
                  </strong>
                  <div style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.6' }}>
                    • Level: <strong style={{ color: progressBarColor }}>
                      {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)}
                    </strong> ({confidence?.toFixed(0)}% confident)
                    <br />
                    • Prediction Source: {isMLPrediction ? 'ML Model' : 'Rule-based'}
                    <br />
                    • Last Updated: Just now
                  </div>
                </div>

                {/* Member Profile - NEPAL GYM VERSION */}
                <div style={{
                  padding: '12px',
                  background: '#fafafa',
                  borderRadius: '8px'
                }}>
                  <strong style={{ fontSize: '14px', color: '#374151', display: 'block', marginBottom: '8px' }}>
                    Member Profile
                  </strong>
                  <div style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.8' }}>
                    • Joined: {membershipDurationDays} days ago
                    <br />
                    • Gender: {gender || 'Other'} · Age: {age}
                    <br />
                    • Email: {email}

                    {/* ✅ NEPAL: Membership Type */}
                    {prediction.membership_type && (
                      <>
                        <br />
                        • Membership: <strong style={{
                          color: prediction.membership_type === 'annual' ? '#d97706' :
                            prediction.membership_type === 'premium' ? '#2563eb' : '#6b7280',
                          textTransform: 'capitalize'
                        }}>
                          {prediction.membership_type}
                        </strong>
                      </>
                    )}

                    {/* ✅ NEPAL: Personal Training Sessions */}
                    {prediction.personal_training_sessions !== undefined && (
                      <>
                        <br />
                        • Personal Training: <strong>{prediction.personal_training_sessions}</strong> {prediction.personal_training_sessions === 1 ? 'session' : 'sessions'}
                        {prediction.personal_training_sessions === 0 && ' (⚠️ No PT guidance)'}
                        {prediction.personal_training_sessions >= 3 && ' (✅ Regular PT)'}
                      </>
                    )}

                    {/* ✅ NEPAL: Workout Partner */}
                    {prediction.has_workout_partner !== undefined && (
                      <>
                        <br />
                        • Workout Partner: {prediction.has_workout_partner ?
                          <strong style={{ color: '#10b981' }}>✅ Yes (social support)</strong> :
                          <strong style={{ color: '#ef4444' }}>❌ None (isolated)</strong>
                        }
                      </>
                    )}

                    {/* ✅ NEPAL: Referral Source */}
                    {prediction.referral_source && (
                      <>
                        <br />
                        • Joined via: <strong style={{
                          textTransform: 'capitalize',
                          color: ['friend', 'existing_member'].includes(prediction.referral_source) ? '#10b981' : '#6b7280'
                        }}>
                          {prediction.referral_source.replace('_', ' ')}
                        </strong>
                        {['friend', 'existing_member'].includes(prediction.referral_source) && ' (social connection)'}
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ATTENDANCE TAB */}
            {activeTab === 'attendance' && (
              <div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px'
                }}>
                  <strong style={{ fontSize: '14px', color: '#374151' }}>
                    📊 Weekly Attendance Trend
                  </strong>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    color: attendanceTrend < 0 ? '#ef4444' : attendanceTrend > 0 ? '#10b981' : '#6b7280'
                  }}>
                    {attendanceTrend < 0 ? '📉' : attendanceTrend > 0 ? '📈' : '➡️'} {attendanceTrend > 0 ? '+' : ''}{attendanceTrend}
                  </span>
                </div>

                {/* Weekly Bars */}
                <div style={{
                  padding: '16px',
                  background: '#fafafa',
                  borderRadius: '8px',
                  marginBottom: '16px'
                }}>
                  {[
                    { week: 1, value: week1 },
                    { week: 2, value: week2 },
                    { week: 3, value: week3 },
                    { week: 4, value: week4 }
                  ].map(({ week, value }) => (
                    <div key={week} style={{ marginBottom: '12px' }}>
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '4px',
                        fontSize: '13px'
                      }}>
                        <span style={{ color: '#6b7280', fontWeight: '500' }}>Week {week}</span>
                        <span style={{ color: '#374151', fontWeight: '600' }}>{value} days</span>
                      </div>
                      <div style={{
                        height: '24px',
                        background: '#e5e7eb',
                        borderRadius: '4px',
                        overflow: 'hidden',
                        position: 'relative'
                      }}>
                        <div style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          height: '100%',
                          width: `${(value / 7) * 100}%`,
                          background: getAttendanceColor(value),
                          display: 'flex',
                          alignItems: 'center',
                          paddingLeft: value > 0 ? '8px' : '0',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: '600',
                          transition: 'width 0.3s ease'
                        }}>
                          {value > 0 && value}
                        </div>
                      </div>
                    </div>

                  ))}
                </div>


                <ConsistencyHeatmap member={prediction} />


                {/* Analysis */}
                <div style={{
                  padding: '12px',
                  background: '#fafafa',
                  borderRadius: '8px'
                }}>
                  <strong style={{ fontSize: '14px', color: '#374151', display: 'block', marginBottom: '8px' }}>
                    Analysis
                  </strong>
                  <div style={{ fontSize: '13px', color: '#6b7280', lineHeight: '1.6' }}>
                    • Trend: {attendanceTrend < 0 ? 'Declining' : attendanceTrend > 0 ? 'Improving' : 'Stable'}
                    {attendanceTrend !== 0 && ` (${Math.abs(attendanceTrend)} days ${attendanceTrend < 0 ? 'down' : 'up'} from Week 1)`}
                    <br />
                    • Average: {attendance} days/week
                    <br />
                    • Last week: {week4} visits
                  </div>
                  {attendanceTrend < -2 && (
                    <div style={{
                      marginTop: '12px',
                      padding: '8px 12px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '6px',
                      fontSize: '13px',
                      color: '#991b1b'
                    }}>
                      ⚠️ Alert: Attendance dropped sharply in the past month
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ACTIONS TAB */}
            {activeTab === 'actions' && (
              <div>
                {/* Risk Factors */}
                {riskFactors && riskFactors.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <strong style={{
                      fontSize: '14px',
                      color: '#374151',
                      display: 'block',
                      marginBottom: '8px'
                    }}>
                      🎯 Risk Factors ({riskFactors.length})
                    </strong>
                    <div style={{
                      padding: '12px',
                      background: riskLevel === 'high' ? '#fef2f2' : '#fef3c7',
                      border: `1px solid ${riskLevel === 'high' ? '#fecaca' : '#fde68a'}`,
                      borderRadius: '8px'
                    }}>
                      <ul style={{
                        margin: 0,
                        paddingLeft: '20px',
                        fontSize: '13px',
                        color: '#374151',
                        lineHeight: '1.8'
                      }}>
                        {riskFactors.map((factor, idx) => (
                          <li key={idx}>{factor}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {recommendations && recommendations.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <strong style={{
                      fontSize: '14px',
                      color: '#374151',
                      display: 'block',
                      marginBottom: '8px'
                    }}>
                      💡 Recommended Actions ({recommendations.length})
                    </strong>
                    <div style={{
                      padding: '12px',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '8px'
                    }}>
                      <ul style={{
                        margin: 0,
                        paddingLeft: '20px',
                        fontSize: '13px',
                        color: '#374151',
                        lineHeight: '1.8'
                      }}>
                        {recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Quick Actions Buttons */}
                <div style={{ marginBottom: '16px' }}>
                  <strong style={{
                    fontSize: '14px',
                    color: '#374151',
                    display: 'block',
                    marginBottom: '8px'
                  }}>
                    Quick Actions
                  </strong>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: '8px'
                  }}>
                    <button
                      onClick={handleSendAlert}
                      style={{
                        padding: '10px',
                        background: '#6366f1',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#4f46e5'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#6366f1'}
                    >
                      📧 Send Alert
                    </button>
                    <button
                      onClick={handleAddNote}
                      style={{
                        padding: '10px',
                        background: '#10b981',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#059669'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#10b981'}
                    >
                      📝 Add Note
                    </button>
                    <button
                      onClick={handleDelete}
                      style={{
                        padding: '10px',
                        background: '#ef4444',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'background 0.2s ease'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#dc2626'}
                      onMouseLeave={(e) => e.currentTarget.style.background = '#ef4444'}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>

                {/* Notes History */}
                <div style={{ marginBottom: '16px' }}>
                  <strong style={{
                    fontSize: '14px',
                    color: '#374151',
                    display: 'block',
                    marginBottom: '8px'
                  }}>
                    📝 Notes History ({notes.length})
                  </strong>
                  {isLoadingNotes ? (
                    <p style={{ fontSize: '13px', color: '#6b7280' }}>Loading notes...</p>
                  ) : notes.length > 0 ? (
                    <div style={{
                      maxHeight: '200px',
                      overflowY: 'auto',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}>
                      {notes.map((note, idx) => (
                        <div key={idx} style={{
                          padding: '10px',
                          borderBottom: idx < notes.length - 1 ? '1px solid #e5e7eb' : 'none',
                          fontSize: '13px'
                        }}>
                          <div style={{ color: '#374151', marginBottom: '4px' }}>
                            {note.text}
                          </div>
                          <div style={{ color: '#9ca3af', fontSize: '12px' }}>
                            By {note.addedBy} • {new Date(note.addedAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#6b7280', fontStyle: 'italic' }}>
                      No notes yet. Click "Add Note" to create one.
                    </p>
                  )}
                </div>

                {/* Alert History */}
                <div>
                  <strong style={{
                    fontSize: '14px',
                    color: '#374151',
                    display: 'block',
                    marginBottom: '8px'
                  }}>
                    📧 Alert History ({alerts.length})
                  </strong>
                  {isLoadingAlerts ? (
                    <p style={{ fontSize: '13px', color: '#6b7280' }}>Loading alerts...</p>
                  ) : alerts.length > 0 ? (
                    <div style={{
                      maxHeight: '150px',
                      overflowY: 'auto',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px'
                    }}>
                      {alerts.map((alert, idx) => (
                        <div key={idx} style={{
                          padding: '10px',
                          borderBottom: idx < alerts.length - 1 ? '1px solid #e5e7eb' : 'none',
                          fontSize: '13px'
                        }}>
                          <div style={{ color: '#374151', fontWeight: '600', marginBottom: '4px' }}>
                            {alert.subject}
                          </div>
                          <div style={{ color: '#9ca3af', fontSize: '12px' }}>
                            Sent: {new Date(alert.sentAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#6b7280', fontStyle: 'italic' }}>
                      No alerts sent yet. Click "Send Alert" to notify member.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default CompactPredictionCard;