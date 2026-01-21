import { useState, useEffect } from 'react';
import ModelInfoCard from '../components/ModelInfoCard.js';
import SearchDelete from '../components/Search&Delete.js';
import AttendanceChart from '../components/AttendanceChart.js';

function AdminTab({ predictions, onDataChange }) {
  const [currentModel, setCurrentModel] = useState(null);
  const [availableModels, setAvailableModels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [message, setMessage] = useState(null);
  const [modelRefreshTrigger, setModelRefreshTrigger] = useState(0);
  const [showQuickComparison, setShowQuickComparison] = useState(false); // ⭐ NEW STATE
  const [isRepredicting, setIsRepredicting] = useState(false);


  // Load current model info
  useEffect(() => {
    loadModelInfo();
  }, []);

  const loadModelInfo = async () => {
    try {
      const [currentRes, availableRes] = await Promise.all([
        fetch('http://localhost:5000/api/model/current'),
        fetch('http://localhost:5000/api/model/available')
      ]);

      if (currentRes.ok) {
        const data = await currentRes.json();
        setCurrentModel(data);
      }

      if (availableRes.ok) {
        const data = await availableRes.json();
        setAvailableModels(data.models || []);
      }
    } catch (error) {
      console.error('Failed to load model info:', error);
    }
  };

  const handleModelSwitch = async (modelId) => {
    if (switching || modelId === currentModel?.active_model) return;

    const confirmed = window.confirm(
      `Switch to ${availableModels.find(m => m.id === modelId)?.name}?\n\nThis will affect all future predictions.`
    );

    if (!confirmed) return;

    setSwitching(true);
    setMessage(null);

    try {
      const response = await fetch('http://localhost:5000/api/model/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: modelId })
      });

      const data = await response.json();

      if (data.success) {
        setMessage({
          type: 'success',
          text: `✅ Successfully switched to ${data.display_name}`
        });
        await loadModelInfo();

        // ⭐ ADD THIS LINE - triggers ModelInfoCard refresh
        setModelRefreshTrigger(prev => prev + 1);

        if (onDataChange) onDataChange();
      } else {
        setMessage({
          type: 'error',
          text: `❌ ${data.error || 'Failed to switch model'}`
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: `❌ Network error: ${error.message}`
      });
    } finally {
      setSwitching(false);
    }
  };
  const handleRepredictAll = async () => {
    if (!confirm(
      `Re-run predictions for all ${predictions.length} members?\n\n` +
      `This will update all predictions to use ${currentModel?.display_name}.\n\n` +
      `This may take a few seconds.`
    )) {
      return;
    }

    setIsRepredicting(true);
    setMessage(null);

    try {
      const response = await fetch('http://localhost:5000/api/repredict-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (data.success) {
        setMessage({
          type: 'success',
          text: `✅ Successfully re-predicted ${data.updated_count} members using ${data.model_used}!`
        });

        // Refresh the member list to show updated predictions
        if (onDataChange) {
          await onDataChange();
        }

        // Scroll to top to see success message
        window.scrollTo({ top: 0, behavior: 'smooth' });

      } else {
        setMessage({
          type: 'error',
          text: `❌ ${data.error || 'Failed to re-predict members'}`
        });
      }
    } catch (error) {
      setMessage({
        type: 'error',
        text: `❌ Network error: ${error.message}`
      });
    } finally {
      setIsRepredicting(false);
    }
  };
  return (
    <div>
      {/* Page Header */}
      <div style={{
        background: 'white',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <h2 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#111827' }}>
          🔧 Admin & Analytics
        </h2>
        <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>
          Manage system settings, view model performance, and access advanced tools
        </p>
      </div>

      {/* Message Banner */}
      {message && (
        <div style={{
          padding: '16px 20px',
          background: message.type === 'success' ? '#f0fdf4' : '#fef2f2',
          border: `1px solid ${message.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: '12px',
          color: message.type === 'success' ? '#166534' : '#991b1b',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '18px',
              cursor: 'pointer',
              opacity: 0.6
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* ML Model Switcher */}
      <div style={{
        background: 'white',
        padding: '24px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        marginBottom: '24px',
        border: '1px solid #e5e7eb'
      }}>
        <h3 style={{
          margin: '0 0 16px 0',
          fontSize: '18px',
          color: '#111827',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          🤖 Active ML Model
        </h3>

        {currentModel ? (
          <>
            {/* Current Model Display */}
            <div style={{
              padding: '16px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '10px',
              marginBottom: '20px',
              color: 'white'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px'
              }}>
                <div>
                  <div style={{
                    fontSize: '14px',
                    opacity: 0.9,
                    marginBottom: '4px'
                  }}>
                    Currently Active
                  </div>
                  <div style={{
                    fontSize: '24px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    ⭐ {currentModel.display_name}
                  </div>
                </div>
                <div style={{
                  textAlign: 'right'
                }}>
                  <div style={{
                    fontSize: '28px',
                    fontWeight: '700'
                  }}>
                    {(currentModel.accuracy * 100).toFixed(1)}%
                  </div>
                  <div style={{
                    fontSize: '12px',
                    opacity: 0.9
                  }}>
                    Accuracy
                  </div>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '12px',
                fontSize: '13px'
              }}>
                <div>
                  <div style={{ opacity: 0.8 }}>Precision</div>
                  <div style={{ fontWeight: '600' }}>
                    {(currentModel.precision * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div style={{ opacity: 0.8 }}>Recall</div>
                  <div style={{ fontWeight: '600' }}>
                    {(currentModel.recall * 100).toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div style={{ opacity: 0.8 }}>F1-Score</div>
                  <div style={{ fontWeight: '600' }}>
                    {currentModel.f1_score.toFixed(3)}
                  </div>
                </div>
              </div>
            </div>

            {/* Model Selection */}
            <div style={{
              marginBottom: '12px'
            }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '8px'
              }}>
                Switch to Different Model
              </label>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '12px'
              }}>
                {availableModels.map(model => {
                  const isActive = model.id === currentModel.active_model;

                  return (
                    <div
                      key={model.id}
                      onClick={() => !isActive && handleModelSwitch(model.id)}
                      style={{
                        padding: '16px',
                        background: isActive ? '#f0fdf4' : '#fafafa',
                        border: `2px solid ${isActive ? '#22c55e' : '#e5e7eb'}`,
                        borderRadius: '8px',
                        cursor: isActive ? 'default' : 'pointer',
                        transition: 'all 0.2s',
                        position: 'relative'
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = '#6366f1';
                          e.currentTarget.style.background = '#f5f3ff';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = '#e5e7eb';
                          e.currentTarget.style.background = '#fafafa';
                        }
                      }}
                    >
                      {isActive && (
                        <div style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          background: '#22c55e',
                          color: 'white',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          ACTIVE
                        </div>
                      )}

                      <div style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        color: '#111827',
                        marginBottom: '4px'
                      }}>
                        {model.name}
                      </div>

                      <div style={{
                        fontSize: '12px',
                        color: '#6b7280',
                        marginBottom: '12px'
                      }}>
                        {model.description}
                      </div>

                      <div style={{
                        display: 'flex',
                        gap: '12px',
                        fontSize: '12px',
                        color: '#374151'
                      }}>
                        <div>
                          <strong>Accuracy:</strong> {model.accuracy}%
                        </div>
                        <div>
                          <strong>F1:</strong> {model.f1_score}
                        </div>
                      </div>

                      {model.recommended && (
                        <div style={{
                          marginTop: '8px',
                          fontSize: '11px',
                          color: '#7c3aed',
                          fontWeight: '500'
                        }}>
                          ⭐ Recommended
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {switching && (
              <div style={{
                padding: '12px',
                background: '#eff6ff',
                borderRadius: '6px',
                color: '#1e40af',
                fontSize: '14px',
                textAlign: 'center'
              }}>
                🔄 Switching models...
              </div>
            )}

            {/* ⭐ UPDATED: Model Comparison with Toggle Button */}
            {availableModels.length === 2 && (
              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: '#fafafa',
                borderRadius: '8px'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: showQuickComparison ? '12px' : '0'
                }}>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#374151'
                  }}>
                    📊 Quick Comparison
                  </div>
                  <button
                    onClick={() => setShowQuickComparison(!showQuickComparison)}
                    style={{
                      background: '#3b82f6',
                      color: 'white',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#2563eb'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#3b82f6'}
                  >
                    {showQuickComparison ? 'Hide' : 'Show Details'}
                  </button>
                </div>
                {/* ⭐ RE-PREDICT BUTTON */}
                <div style={{
                  marginTop: '16px',
                  padding: '16px',
                  background: '#fef3c7',
                  borderRadius: '8px',
                  border: '1px solid #fde68a'
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '16px'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#92400e',
                        marginBottom: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}>
                        🔄 Update Predictions
                        {currentModel && (
                          <span style={{
                            fontSize: '11px',
                            background: '#f59e0b',
                            color: 'white',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            fontWeight: '600'
                          }}>
                            {currentModel.display_name}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: '#d97706' }}>
                        Re-run all {predictions.length} member predictions with the currently selected model
                      </div>
                    </div>
                    <button
                      onClick={handleRepredictAll}
                      disabled={isRepredicting || switching}
                      style={{
                        padding: '10px 20px',
                        background: isRepredicting || switching ? '#9ca3af' : '#f59e0b',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: isRepredicting || switching ? 'not-allowed' : 'pointer',
                        transition: 'background 0.2s',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                      onMouseEnter={(e) => {
                        if (!isRepredicting && !switching) {
                          e.currentTarget.style.background = '#d97706';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isRepredicting && !switching) {
                          e.currentTarget.style.background = '#f59e0b';
                        }
                      }}
                    >
                      {isRepredicting ? (
                        <>
                          <span style={{
                            display: 'inline-block',
                            width: '14px',
                            height: '14px',
                            border: '2px solid white',
                            borderTopColor: 'transparent',
                            borderRadius: '50%',
                            animation: 'spin 0.6s linear infinite'
                          }}></span>
                          Re-predicting...
                        </>
                      ) : (
                        '🔄 Re-predict All'
                      )}
                    </button>
                  </div>

                  <div style={{
                    fontSize: '11px',
                    color: '#92400e',
                    marginTop: '10px',
                    paddingTop: '10px',
                    borderTop: '1px solid #fde68a',
                    fontStyle: 'italic'
                  }}>
                    💡 Tip: Run this after switching models to ensure all members show predictions from the new model
                  </div>
                </div>

                {/* Add spinner animation */}
                <style>{`
                          @keyframes spin {
                            to { transform: rotate(360deg); }
                          }
                        `}</style>

                {/* ⭐ Conditionally render comparison details */}
                {showQuickComparison && (
                  <div>
                    <table style={{
                      width: '100%',
                      fontSize: '13px',
                      borderCollapse: 'collapse',
                      marginTop: '8px'
                    }}>
                      <thead>
                        <tr style={{ background: '#e2e8f0' }}>
                          <th style={{ padding: '8px', textAlign: 'left' }}>Model</th>
                          <th style={{ padding: '8px', textAlign: 'center' }}>Accuracy</th>
                          <th style={{ padding: '8px', textAlign: 'center' }}>F1-Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '8px', fontWeight: '600' }}>{availableModels[0].name}</td>
                          <td style={{ padding: '8px', textAlign: 'center', fontWeight: '600', color: '#22c55e' }}>
                            {availableModels[0].accuracy}%
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center' }}>
                            {availableModels[0].f1_score}
                          </td>
                        </tr>
                        <tr>
                          <td style={{ padding: '8px', fontWeight: '600' }}>{availableModels[1].name}</td>
                          <td style={{ padding: '8px', textAlign: 'center', fontWeight: '600', color: '#22c55e' }}>
                            {availableModels[1].accuracy}%
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center' }}>
                            {availableModels[1].f1_score}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    <p style={{
                      marginTop: '12px',
                      fontSize: '12px',
                      color: '#7c3aed',
                      fontWeight: '600',
                      textAlign: 'center',
                      margin: '12px 0 0 0'
                    }}>
                      📊 Accuracy Difference: {Math.abs(availableModels[0].accuracy - availableModels[1].accuracy).toFixed(2)}%
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div style={{
            padding: '20px',
            textAlign: 'center',
            color: '#6b7280'
          }}>
            Loading model information...
          </div>
        )}
      </div>

      {/* Model Info Card */}
      <ModelInfoCard refreshTrigger={modelRefreshTrigger} />

      {/* Admin Panel */}
      <SearchDelete onDataChange={onDataChange} />

      {/* Attendance Trend Chart */}
      <div style={{ marginTop: '16px' }}>
        <AttendanceChart predictions={predictions} />
      </div>

      {/* System Status */}
      <div style={{
        marginTop: '24px',
        background: 'white',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        border: '1px solid #e5e7eb'
      }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: '16px', color: '#111827' }}>
          💻 System Status
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px'
        }}>
          <div style={{
            padding: '16px',
            background: '#f0fdf4',
            borderRadius: '8px',
            border: '1px solid #bbf7d0'
          }}>
            <div style={{ fontSize: '12px', color: '#16a34a', marginBottom: '4px' }}>
              Backend
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              color: '#166534',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#22c55e',
                display: 'inline-block'
              }}></span>
              Online
            </div>
          </div>

          <div style={{
            padding: '16px',
            background: '#f0fdf4',
            borderRadius: '8px',
            border: '1px solid #bbf7d0'
          }}>
            <div style={{ fontSize: '12px', color: '#16a34a', marginBottom: '4px' }}>
              Database
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              color: '#166534',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#22c55e',
                display: 'inline-block'
              }}></span>
              Connected
            </div>
          </div>

          <div style={{
            padding: '16px',
            background: '#eff6ff',
            borderRadius: '8px',
            border: '1px solid #bfdbfe'
          }}>
            <div style={{ fontSize: '12px', color: '#2563eb', marginBottom: '4px' }}>
              ML Model
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              color: '#1e40af',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#3b82f6',
                display: 'inline-block'
              }}></span>
              {currentModel?.display_name || 'Active'}
            </div>
          </div>

          <div style={{
            padding: '16px',
            background: '#fef3c7',
            borderRadius: '8px',
            border: '1px solid #fde68a'
          }}>
            <div style={{ fontSize: '12px', color: '#d97706', marginBottom: '4px' }}>
              Version
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: '700',
              color: '#92400e'
            }}>
              v2.1
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div style={{
          marginTop: '20px',
          padding: '16px',
          background: '#fafafa',
          borderRadius: '8px',
          fontSize: '13px',
          color: '#6b7280',
          lineHeight: '1.6'
        }}>
          <strong style={{ color: '#374151', display: 'block', marginBottom: '8px' }}>
            📊 System Information
          </strong>
          <div>
            • Total Members: {predictions.length}
            <br />
            • ML Predictions: {predictions.filter(p => p.predictionSource === 'ml_model' || p.modelUsed === currentModel?.active_model).length}
            <br />
            • Rule-based Predictions: {predictions.filter(p => p.predictionSource === 'rule_based').length}
            <br />
            • Average Confidence: {predictions.length > 0
              ? (predictions.reduce((sum, p) => sum + (p.confidence || 0), 0) / predictions.length).toFixed(1)
              : 0}%
          </div>
        </div>
      </div>

      {/* Help & Documentation */}
      <div style={{
        marginTop: '24px',
        padding: '20px',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '12px',
        color: 'white'
      }}>
        <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>
          📚 Documentation & Help
        </h3>
        <p style={{ margin: '0 0 16px 0', fontSize: '14px', opacity: 0.9 }}>
          Need help understanding the system? Here are some quick resources:
        </p>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px'
        }}>
          <div style={{
            padding: '12px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '8px',
            fontSize: '13px'
          }}>
            <strong style={{ display: 'block', marginBottom: '4px' }}>
              🎯 Risk Levels
            </strong>
            High: &gt;70% dropout chance
            <br />
            Medium: 40-70% chance
            <br />
            Low: &lt;40% chance
          </div>
          <div style={{
            padding: '12px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '8px',
            fontSize: '13px'
          }}>
            <strong style={{ display: 'block', marginBottom: '4px' }}>
              📊 Attendance
            </strong>
            Tracked weekly (Week 1-4)
            <br />
            0-7 days per week
            <br />
            Average displayed
          </div>
          <div style={{
            padding: '12px',
            background: 'rgba(255,255,255,0.1)',
            borderRadius: '8px',
            fontSize: '13px'
          }}>
            <strong style={{ display: 'block', marginBottom: '4px' }}>
              🤖 ML Models
            </strong>
            {currentModel?.display_name} ({(currentModel?.accuracy * 100).toFixed(0)}% acc)
            <br />
            21 engineered features
            <br />
            Switchable in real-time
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminTab;