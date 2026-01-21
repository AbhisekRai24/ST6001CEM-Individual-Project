import React from 'react';

function EnhancedMetricsPanel({ predictions }) {
  // ✨ DEBUG: Log what we receive
  console.log('=== EnhancedMetricsPanel Debug ===');
  console.log('Predictions:', predictions);
  console.log('Is Array?', Array.isArray(predictions));
  console.log('Length:', predictions?.length);
  console.log('First member:', predictions?.[0]);
  console.log('Has membership_type?', predictions?.[0]?.membership_type);

  // ✨ FIX: Check if predictions is valid first
  if (!predictions || !Array.isArray(predictions) || predictions.length === 0) {
    console.log('❌ No valid predictions array');
    return null;
  }

  // Check if any predictions have enhanced features
  const hasEnhancedData = predictions.some(p =>
    p.membership_type || p.classes_attended !== undefined
  );

  console.log('Has enhanced data?', hasEnhancedData);

  if (!hasEnhancedData) {
    console.log('❌ No enhanced features found');
    return null;
  }
  // Calculate enhanced metrics
  // const withEnhanced = predictions.filter(p => p.membership_type);
  const withEnhanced = predictions;

  if (withEnhanced.length === 0) {
    return null; // No enhanced data available
  }

  const membershipBreakdown = {
    basic: withEnhanced.filter(p => p.membership_type === 'basic').length,
    premium: withEnhanced.filter(p => p.membership_type === 'premium').length,
    vip: withEnhanced.filter(p => p.membership_type === 'vip').length,
  };

  const autopayEnabled = withEnhanced.filter(p => p.autopay_enabled).length;
  const completedOrientation = withEnhanced.filter(p => p.completed_orientation).length;

  const avgClasses = withEnhanced.reduce((sum, p) => sum + (p.classes_attended || 0), 0) / withEnhanced.length;
  const avgSessionDuration = withEnhanced.reduce((sum, p) => sum + (p.avg_session_duration || 0), 0) / withEnhanced.length;
  const avgBuddies = withEnhanced.reduce((sum, p) => sum + (p.workout_buddy_count || 0), 0) / withEnhanced.length;

  return (
    <div style={{
      background: 'white',
      padding: '20px',
      borderRadius: '12px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
      border: '1px solid #e5e7eb',
      marginBottom: '24px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '16px'
      }}>
        <h3 style={{ margin: 0, fontSize: '18px', color: '#111827' }}>
          ✨ Enhanced Engagement Metrics
        </h3>
        <span style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '4px 12px',
          borderRadius: '16px',
          fontSize: '12px',
          fontWeight: '600'
        }}>
          {withEnhanced.length} members with enhanced data
        </span>
      </div>

      {/* Membership Distribution */}
      <div style={{ marginBottom: '20px' }}>
        <strong style={{ fontSize: '14px', color: '#374151', display: 'block', marginBottom: '12px' }}>
          🎯 Membership Distribution
        </strong>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '12px'
        }}>
          <div style={{
            padding: '12px',
            background: '#f3f4f6',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#6b7280' }}>
              {membershipBreakdown.basic}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
              Basic
            </div>
          </div>
          <div style={{
            padding: '12px',
            background: '#dbeafe',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#1e40af' }}>
              {membershipBreakdown.premium}
            </div>
            <div style={{ fontSize: '12px', color: '#2563eb', marginTop: '4px' }}>
              Premium
            </div>
          </div>
          <div style={{
            padding: '12px',
            background: '#fef3c7',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#92400e' }}>
              {membershipBreakdown.vip}
            </div>
            <div style={{ fontSize: '12px', color: '#d97706', marginTop: '4px' }}>
              VIP
            </div>
          </div>
        </div>
      </div>

      {/* Engagement Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '12px'
      }}>
        <div style={{
          padding: '12px',
          background: '#f0fdf4',
          borderRadius: '8px',
          border: '1px solid #bbf7d0'
        }}>
          <div style={{ fontSize: '12px', color: '#16a34a', marginBottom: '4px' }}>
            💳 Autopay Enabled
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#166534' }}>
            {autopayEnabled} ({((autopayEnabled / withEnhanced.length) * 100).toFixed(0)}%)
          </div>
        </div>

        <div style={{
          padding: '12px',
          background: '#eff6ff',
          borderRadius: '8px',
          border: '1px solid #bfdbfe'
        }}>
          <div style={{ fontSize: '12px', color: '#2563eb', marginBottom: '4px' }}>
            ✅ Completed Orientation
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#1e40af' }}>
            {completedOrientation} ({((completedOrientation / withEnhanced.length) * 100).toFixed(0)}%)
          </div>
        </div>

        <div style={{
          padding: '12px',
          background: '#fef3c7',
          borderRadius: '8px',
          border: '1px solid #fde68a'
        }}>
          <div style={{ fontSize: '12px', color: '#d97706', marginBottom: '4px' }}>
            📚 Avg Classes
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#92400e' }}>
            {avgClasses.toFixed(1)}/month
          </div>
        </div>

        <div style={{
          padding: '12px',
          background: '#f5f3ff',
          borderRadius: '8px',
          border: '1px solid #e9d5ff'
        }}>
          <div style={{ fontSize: '12px', color: '#7c3aed', marginBottom: '4px' }}>
            ⏱️ Avg Session
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#6b21a8' }}>
            {avgSessionDuration.toFixed(0)} min
          </div>
        </div>

        <div style={{
          padding: '12px',
          background: '#fef2f2',
          borderRadius: '8px',
          border: '1px solid #fecaca'
        }}>
          <div style={{ fontSize: '12px', color: '#dc2626', marginBottom: '4px' }}>
            👥 Avg Buddies
          </div>
          <div style={{ fontSize: '20px', fontWeight: '700', color: '#991b1b' }}>
            {avgBuddies.toFixed(1)}
          </div>
        </div>
      </div>

      {/* Insights */}
      <div style={{
        marginTop: '16px',
        padding: '12px',
        background: '#f8fafc',
        borderRadius: '8px',
        fontSize: '13px',
        color: '#6b7280'
      }}>
        <strong style={{ color: '#374151', display: 'block', marginBottom: '4px' }}>
          💡 Key Insights:
        </strong>
        {autopayEnabled / withEnhanced.length > 0.6 && (
          <div>• High autopay adoption ({((autopayEnabled / withEnhanced.length) * 100).toFixed(0)}%) indicates strong commitment</div>
        )}
        {avgClasses < 3 && (
          <div>• Low class attendance - consider promoting group classes</div>
        )}
        {avgBuddies < 1 && (
          <div>• Members lack social connections - recommend buddy programs</div>
        )}
        {avgSessionDuration < 40 && (
          <div>• Short sessions - members may need better workout plans</div>
        )}
      </div>
    </div>
  );
}

export default EnhancedMetricsPanel;