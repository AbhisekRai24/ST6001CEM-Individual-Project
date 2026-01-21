import { useState, useEffect } from 'react';

function ModelInfoCard({ refreshTrigger }) {
    const [modelInfo, setModelInfo] = useState(null);
    const [activeModel, setActiveModel] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showComparison, setShowComparison] = useState(false);

    const loadModelInfo = () => {
        setLoading(true);
        // Fetch both model info AND active model status
        Promise.all([
            fetch('http://localhost:5000/model-info').then(res => res.json()),
            fetch('http://localhost:5000/api/model/current').then(res => res.json())
        ])
            .then(([modelData, activeModelData]) => {
                setModelInfo(modelData);
                setActiveModel(activeModelData.active_model);
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to load model info:', err);
                setLoading(false);
            });
    };

    useEffect(() => {
        loadModelInfo();
    }, [refreshTrigger]);

    if (loading) {
        return (
            <div style={{
                background: 'white',
                padding: '20px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                marginBottom: '24px',
                border: '1px solid #e5e7eb',
                textAlign: 'center'
            }}>
                <div style={{
                    display: 'inline-block',
                    width: '24px',
                    height: '24px',
                    border: '3px solid #e5e7eb',
                    borderTopColor: '#6366f1',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                }}></div>
                <p style={{ marginTop: '12px', color: '#6b7280', fontSize: '14px' }}>
                    Loading model info...
                </p>
                <style>{`
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        );
    }

    if (!modelInfo) return null;

    // Determine which metrics to show based on active model
    const activeMetrics = activeModel === 'lightgbm'
        ? modelInfo.performance?.lightgbm || {}
        : modelInfo.performance?.random_forest || {};

    const inactiveMetrics = activeModel === 'lightgbm'
        ? modelInfo.performance?.random_forest || {}
        : modelInfo.performance?.lightgbm || {};

    const activeModelName = activeModel === 'lightgbm' ? 'LightGBM' : 'Random Forest';
    const inactiveModelName = activeModel === 'lightgbm' ? 'Random Forest' : 'LightGBM';

    const hasComparison = Object.keys(activeMetrics).length > 0 && Object.keys(inactiveMetrics).length > 0;

    return (
        <div style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            marginBottom: '24px',
            border: '1px solid #e5e7eb'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: '#111827' }}>
                    🤖 ML Model Information
                </h3>
                <span style={{
                    background: modelInfo.status === 'active' ? '#22c55e' : '#facc15',
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: '600'
                }}>
                    {modelInfo.status === 'active' ? '✅ Active' : '⚠️ Fallback'}
                </span>
                {activeModel && (
                    <span style={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '16px',
                        fontSize: '12px',
                        fontWeight: '600'
                    }}>
                        {activeModelName}
                    </span>
                )}
            </div>

            {modelInfo.status === 'active' ? (
                <>
                    {/* Model Overview */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px',
                        marginBottom: '16px'
                    }}>
                        <div style={{
                            padding: '12px',
                            background: '#eff6ff',
                            borderRadius: '8px',
                            border: '1px solid #dbeafe'
                        }}>
                            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Active Model</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: '600', color: '#1e40af' }}>
                                {activeModelName}
                            </p>
                        </div>

                        <div style={{
                            padding: '12px',
                            background: '#f0fdf4',
                            borderRadius: '8px',
                            border: '1px solid #bbf7d0'
                        }}>
                            <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Features</p>
                            <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: '600', color: '#166534' }}>
                                {modelInfo.total_features}
                            </p>
                        </div>

                        {activeMetrics.accuracy && (
                            <div style={{
                                padding: '12px',
                                background: '#fef3c7',
                                borderRadius: '8px',
                                border: '1px solid #fde68a'
                            }}>
                                <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Accuracy</p>
                                <p style={{ margin: '4px 0 0 0', fontSize: '16px', fontWeight: '600', color: '#92400e' }}>
                                    {(activeMetrics.accuracy * 100).toFixed(1)}%
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Performance Metrics */}
                    {activeMetrics.accuracy && (
                        <div style={{
                            marginBottom: '16px',
                            padding: '14px',
                            background: '#f8fafc',
                            borderRadius: '8px',
                            border: '1px solid #e2e8f0'
                        }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '12px'
                            }}>
                                <strong style={{ fontSize: '14px' }}>📊 {activeModelName} Performance</strong>
                                {hasComparison && (
                                    <button
                                        onClick={() => setShowComparison(!showComparison)}
                                        style={{
                                            background: '#3b82f6',
                                            color: 'white',
                                            border: 'none',
                                            padding: '6px 12px',
                                            borderRadius: '6px',
                                            fontSize: '12px',
                                            cursor: 'pointer',
                                            fontWeight: '600'
                                        }}
                                    >
                                        {showComparison ? 'Hide' : 'Compare Models'}
                                    </button>
                                )}
                            </div>

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                                gap: '12px'
                            }}>
                                <div>
                                    <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Precision</p>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: '700', color: '#059669' }}>
                                        {(activeMetrics.precision * 100).toFixed(1)}%
                                    </p>
                                </div>
                                <div>
                                    <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>Recall</p>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: '700', color: '#dc2626' }}>
                                        {(activeMetrics.recall * 100).toFixed(1)}%
                                    </p>
                                </div>
                                <div>
                                    <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>F1-Score</p>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: '700', color: '#7c3aed' }}>
                                        {activeMetrics.f1_score?.toFixed(3)}
                                    </p>
                                </div>
                                <div>
                                    <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>AUC-ROC</p>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: '700', color: '#2563eb' }}>
                                        {activeMetrics.auc_roc?.toFixed(3)}
                                    </p>
                                </div>
                            </div>

                            {/* Model Comparison Table */}
                            {showComparison && hasComparison && (
                                <div style={{ marginTop: '16px' }}>
                                    <table style={{
                                        width: '100%',
                                        fontSize: '13px',
                                        borderCollapse: 'collapse'
                                    }}>
                                        <thead>
                                            <tr style={{ background: '#e2e8f0' }}>
                                                <th style={{ padding: '8px', textAlign: 'left' }}>Metric</th>
                                                <th style={{ padding: '8px', textAlign: 'center' }}>{activeModelName}</th>
                                                <th style={{ padding: '8px', textAlign: 'center' }}>{inactiveModelName}</th>
                                                <th style={{ padding: '8px', textAlign: 'center' }}>Difference</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                                                <td style={{ padding: '8px' }}>Accuracy</td>
                                                <td style={{ padding: '8px', textAlign: 'center', fontWeight: '600', color: '#22c55e' }}>
                                                    {(activeMetrics.accuracy * 100).toFixed(1)}%
                                                </td>
                                                <td style={{ padding: '8px', textAlign: 'center' }}>
                                                    {(inactiveMetrics.accuracy * 100).toFixed(1)}%
                                                </td>
                                                <td style={{
                                                    padding: '8px',
                                                    textAlign: 'center',
                                                    fontWeight: '600',
                                                    color: activeMetrics.accuracy > inactiveMetrics.accuracy ? '#22c55e' : '#ef4444'
                                                }}>
                                                    {activeMetrics.accuracy > inactiveMetrics.accuracy ? '+' : ''}
                                                    {((activeMetrics.accuracy - inactiveMetrics.accuracy) * 100).toFixed(1)}%
                                                </td>
                                            </tr>
                                            <tr style={{ borderBottom: '1px solid #e2e8f0' }}>
                                                <td style={{ padding: '8px' }}>F1-Score</td>
                                                <td style={{ padding: '8px', textAlign: 'center', fontWeight: '600', color: '#22c55e' }}>
                                                    {activeMetrics.f1_score?.toFixed(3)}
                                                </td>
                                                <td style={{ padding: '8px', textAlign: 'center' }}>
                                                    {inactiveMetrics.f1_score?.toFixed(3)}
                                                </td>
                                                <td style={{
                                                    padding: '8px',
                                                    textAlign: 'center',
                                                    fontWeight: '600',
                                                    color: activeMetrics.f1_score > inactiveMetrics.f1_score ? '#22c55e' : '#ef4444'
                                                }}>
                                                    {activeMetrics.f1_score > inactiveMetrics.f1_score ? '+' : ''}
                                                    {((activeMetrics.f1_score - inactiveMetrics.f1_score) * 100).toFixed(1)}%
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style={{ padding: '8px' }}>AUC-ROC</td>
                                                <td style={{ padding: '8px', textAlign: 'center', fontWeight: '600', color: '#22c55e' }}>
                                                    {activeMetrics.auc_roc?.toFixed(3)}
                                                </td>
                                                <td style={{ padding: '8px', textAlign: 'center' }}>
                                                    {inactiveMetrics.auc_roc?.toFixed(3)}
                                                </td>
                                                <td style={{
                                                    padding: '8px',
                                                    textAlign: 'center',
                                                    fontWeight: '600',
                                                    color: activeMetrics.auc_roc > inactiveMetrics.auc_roc ? '#22c55e' : '#ef4444'
                                                }}>
                                                    {activeMetrics.auc_roc > inactiveMetrics.auc_roc ? '+' : ''}
                                                    {((activeMetrics.auc_roc - inactiveMetrics.auc_roc) * 100).toFixed(1)}%
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    <p style={{
                                        marginTop: '12px',
                                        fontSize: '12px',
                                        color: activeMetrics.accuracy > inactiveMetrics.accuracy ? '#059669' : '#dc2626',
                                        fontWeight: '600',
                                        textAlign: 'center'
                                    }}>
                                        {activeMetrics.accuracy > inactiveMetrics.accuracy ? '✅' : '⚠️'} {activeModelName} {activeMetrics.accuracy > inactiveMetrics.accuracy ? 'outperformed' : 'underperformed'} {inactiveModelName} by{' '}
                                        {Math.abs((activeMetrics.accuracy - inactiveMetrics.accuracy) / inactiveMetrics.accuracy * 100).toFixed(1)}%
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Feature Importance - ⭐ FIXED: Normalize relative to max */}
                    <details style={{ marginTop: '12px' }}>
                        <summary style={{
                            cursor: 'pointer',
                            fontWeight: '600',
                            marginBottom: '8px',
                            padding: '8px',
                            background: '#f1f5f9',
                            borderRadius: '6px'
                        }}>
                            🔍 Top 10 Most Important Features (Click to expand)
                        </summary>
                        <div style={{
                            background: '#f8fafc',
                            padding: '12px',
                            borderRadius: '6px',
                            marginTop: '8px'
                        }}>
                            {(() => {
                                const features = modelInfo.feature_importance?.slice(0, 10) || [];
                                // ⭐ Find max importance to normalize relative to it
                                const maxImportance = Math.max(...features.map(f => f.importance));

                                return features.map((item, idx) => {
                                    // ⭐ Normalize to 0-100% range relative to max
                                    const normalizedPct = (item.importance / maxImportance) * 100;

                                    return (
                                        <div key={idx} style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '8px 0',
                                            borderBottom: idx < 9 ? '1px solid #e2e8f0' : 'none'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{
                                                    background: '#3b82f6',
                                                    color: 'white',
                                                    width: '24px',
                                                    height: '24px',
                                                    borderRadius: '50%',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '12px',
                                                    fontWeight: '600'
                                                }}>
                                                    {idx + 1}
                                                </span>
                                                <span style={{ fontSize: '14px' }}>{item.feature}</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{
                                                    width: '100px',
                                                    height: '8px',
                                                    background: '#e2e8f0',
                                                    borderRadius: '4px',
                                                    overflow: 'hidden'
                                                }}>
                                                    <div style={{
                                                        width: `${normalizedPct}%`,
                                                        height: '100%',
                                                        background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                                                        transition: 'width 0.3s ease'
                                                    }}></div>
                                                </div>
                                                <span style={{
                                                    fontWeight: '600',
                                                    color: '#3b82f6',
                                                    minWidth: '45px',
                                                    textAlign: 'right'
                                                }}>
                                                    {normalizedPct.toFixed(1)}%
                                                </span>
                                            </div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    </details>

                    {/* Model Parameters */}
                    <div style={{
                        marginTop: '16px',
                        padding: '12px',
                        background: '#eff6ff',
                        borderRadius: '6px',
                        fontSize: '13px'
                    }}>
                        <strong>⚙️ Model Configuration:</strong>
                        <ul style={{ marginTop: '8px', paddingLeft: '20px', marginBottom: 0 }}>
                            {activeModel === 'lightgbm' ? (
                                <>
                                    <li>Boosting Type: GBDT</li>
                                    <li>Learning Rate: {modelInfo.model_parameters?.learning_rate || 0.05}</li>
                                    <li>Number of Estimators: {modelInfo.model_parameters?.n_estimators || 100}</li>
                                    <li>Max Depth: {modelInfo.model_parameters?.max_depth || 6}</li>
                                    <li>Num Leaves: {modelInfo.model_parameters?.num_leaves || 31}</li>
                                </>
                            ) : (
                                <>
                                    <li>Estimators (Trees): {modelInfo.model_parameters?.n_estimators || 100}</li>
                                    <li>Max Depth: {modelInfo.model_parameters?.max_depth || 12}</li>
                                    <li>Min Samples Split: {modelInfo.model_parameters?.min_samples_split || 5}</li>
                                    <li>Min Samples Leaf: {modelInfo.model_parameters?.min_samples_leaf || 2}</li>
                                    <li>Class Balance: Optimized (balanced weights)</li>
                                </>
                            )}
                        </ul>
                    </div>
                </>
            ) : (
                <div style={{
                    padding: '16px',
                    background: '#fef3c7',
                    borderRadius: '8px',
                    border: '1px solid #fde68a'
                }}>
                    <p style={{ margin: 0, color: '#92400e' }}>
                        ⚠️ {modelInfo.message}
                    </p>
                </div>
            )}
        </div>
    );
}

export default ModelInfoCard;