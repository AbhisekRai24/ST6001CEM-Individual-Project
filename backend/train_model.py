"""
Train ML Models for Nepal Gym Retention Prediction
===================================================
✅ Trains LightGBM and Random Forest with Nepal-specific features
🇳🇵 Features: membership_type, personal_training_sessions, has_workout_partner, referral_source

Usage:
    python train_nepal_models.py
"""

import pandas as pd
import numpy as np
import pickle
import json
from datetime import datetime
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, 
    precision_score, 
    recall_score, 
    f1_score, 
    roc_auc_score,
    classification_report,
    confusion_matrix
)
import lightgbm as lgb
import matplotlib.pyplot as plt
import seaborn as sns

# ═══════════════════════════════════════════════════════════
# LOAD DATA
# ═══════════════════════════════════════════════════════════

print("=" * 70)
print("🇳🇵 TRAINING NEPAL GYM RETENTION ML MODELS")
print("=" * 70)

try:
    df = pd.read_csv('gym_training_data.csv')
    print(f"\n✅ Loaded training data: {len(df)} samples")
except FileNotFoundError:
    print("\n❌ Error: gym_training_data.csv not found!")
    print("\nPlease create a training CSV with these columns:")
    print("  name, email, age, gender, gymStartDate, membershipDurationDays,")
    print("  membership_type, personal_training_sessions, has_workout_partner,")
    print("  referral_source, week1, week2, week3, week4, churned")
    exit(1)

# Verify Nepal features exist
nepal_features = ['membership_type', 'personal_training_sessions', 'has_workout_partner', 'referral_source']
missing = [col for col in nepal_features if col not in df.columns]
if missing:
    print(f"\n❌ Missing Nepal features: {', '.join(missing)}")
    print("\nYour CSV must include these Nepal-specific columns:")
    print("  • membership_type (basic/premium/annual)")
    print("  • personal_training_sessions (0, 1, 2, 3+)")
    print("  • has_workout_partner (yes/no or True/False)")
    print("  • referral_source (friend/social_media/walk_in/online_ad/existing_member)")
    exit(1)

print("✅ All Nepal features detected!")

# ═══════════════════════════════════════════════════════════
# FEATURE ENGINEERING - NEPAL GYM VERSION
# ═══════════════════════════════════════════════════════════

def engineer_features(df):
    """
    Engineer features from dataframe - NEPAL GYM VERSION.
    Must match predict.py's engineer_features() EXACTLY!
    """
    features = pd.DataFrame()
    
    # ========================================
    # BASIC DEMOGRAPHIC FEATURES
    # ========================================
    features['age'] = df['age']
    features['membership_days'] = df['membershipDurationDays']
    
    # Gender encoding
    gender_map = {'male': 0, 'female': 1, 'other': 2}
    features['gender_encoded'] = df['gender'].str.lower().map(gender_map).fillna(2)
    
    # ========================================
    # WEEKLY ATTENDANCE (PRIMARY PREDICTOR)
    # ========================================
    features['week1'] = df['week1']
    features['week2'] = df['week2']
    features['week3'] = df['week3']
    features['week4'] = df['week4']
    
    # ========================================
    # ATTENDANCE TREND FEATURES
    # ========================================
    features['avg_attendance'] = df[['week1', 'week2', 'week3', 'week4']].mean(axis=1)
    features['total_attendance'] = df[['week1', 'week2', 'week3', 'week4']].sum(axis=1)
    features['attendance_trend'] = df['week4'] - df['week1']
    features['consistency_score'] = df[['week1', 'week2', 'week3', 'week4']].std(axis=1)
    
    # ========================================
    # BEHAVIORAL SIGNALS
    # ========================================
    features['zero_weeks'] = (df[['week1', 'week2', 'week3', 'week4']] == 0).sum(axis=1)
    features['recent_drop'] = (df['week4'] < df['week3']).astype(int)
    features['sharp_decline'] = ((df['week1'] - df['week4']) >= 3).astype(int)
    features['last_week_zero'] = (df['week4'] == 0).astype(int)
    
    # ========================================
    # NEPAL GYM SPECIFIC FEATURES
    # ========================================
    
    # Membership type encoding (Basic=0, Premium=1, Annual=2)
    membership_map = {'basic': 0, 'premium': 1, 'annual': 2}
    features['membership_encoded'] = df['membership_type'].str.lower().map(membership_map).fillna(0)
    
    # Personal training sessions (count)
    features['personal_training_sessions'] = df['personal_training_sessions'].fillna(0).astype(int)
    
    # Has workout partner (0/1)
    # Handle various formats: yes/no, True/False, 1/0
    partner_values = df['has_workout_partner'].astype(str).str.lower()
    features['has_workout_partner'] = partner_values.isin(['yes', 'true', '1']).astype(int)
    
    # Referral source encoding (social connection = 1, others = 0)
    referral_values = df['referral_source'].str.lower().fillna('walk_in')
    features['referral_social'] = referral_values.isin(['friend', 'existing_member']).astype(int)
    
    # ========================================
    # ENGAGEMENT SCORE
    # ========================================
    features['engagement_score'] = (
        features['avg_attendance'] * 0.4 +
        (7 - features['consistency_score']) * 0.3 +
        (features['attendance_trend'] + 3) * 0.3
    )
    
    # ========================================
    # INTERACTION FEATURES
    # ========================================
    
    # Premium member with PT sessions
    features['premium_with_pt'] = (
        (features['membership_encoded'] >= 1) & 
        (features['personal_training_sessions'] >= 2)
    ).astype(int)
    
    # Social support (has partner OR social referral)
    features['has_social_support'] = (
        (features['has_workout_partner'] == 1) | 
        (features['referral_social'] == 1)
    ).astype(int)
    
    # High-risk new member
    features['risky_newcomer'] = (
        (features['membership_days'] <= 30) & 
        (features['personal_training_sessions'] == 0) &
        (features['has_workout_partner'] == 0) &
        (features['avg_attendance'] < 2)
    ).astype(int)
    
    # Committed member (annual plan OR high PT sessions)
    features['committed_member'] = (
        (features['membership_encoded'] == 2) | 
        (features['personal_training_sessions'] >= 4)
    ).astype(int)
    
    # ========================================
    # AGE BRACKETS
    # ========================================
    features['age_young'] = (df['age'] < 25).astype(int)
    features['age_mid'] = ((df['age'] >= 25) & (df['age'] < 40)).astype(int)
    features['age_senior'] = (df['age'] >= 40).astype(int)
    
    # ========================================
    # MEMBERSHIP STAGE
    # ========================================
    features['new_member'] = (df['membershipDurationDays'] <= 30).astype(int)
    features['mid_member'] = (
        (df['membershipDurationDays'] > 30) & 
        (df['membershipDurationDays'] <= 180)
    ).astype(int)
    features['veteran'] = (df['membershipDurationDays'] > 180).astype(int)
    
    return features

# Create features
print("\n🔧 Engineering features...")
X = engineer_features(df)
y = df['churned']

print(f"\n📊 Dataset Statistics:")
print(f"  Total samples: {len(df)}")
print(f"  Features: {X.shape[1]} (Nepal gym features)")
print(f"  Churned: {y.sum()} ({y.mean()*100:.1f}%)")
print(f"  Retained: {(~y.astype(bool)).sum()} ({(1-y.mean())*100:.1f}%)")

# Nepal-specific stats
print(f"\n🇳🇵 Nepal Gym Feature Stats:")
print(f"  Membership types:")
membership_counts = df['membership_type'].value_counts()
for mtype, count in membership_counts.items():
    print(f"    • {mtype.capitalize()}: {count} ({count/len(df)*100:.1f}%)")

print(f"  Avg PT sessions: {df['personal_training_sessions'].mean():.1f}")
print(f"  Members with workout partner: {df['has_workout_partner'].astype(str).str.lower().isin(['yes', 'true', '1']).sum()} ({df['has_workout_partner'].astype(str).str.lower().isin(['yes', 'true', '1']).mean()*100:.1f}%)")

referral_counts = df['referral_source'].value_counts()
print(f"  Referral sources:")
for source, count in referral_counts.items():
    print(f"    • {source.replace('_', ' ').title()}: {count} ({count/len(df)*100:.1f}%)")

# Split data
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

print(f"\n📂 Data Split:")
print(f"  Training: {len(X_train)} samples")
print(f"  Testing: {len(X_test)} samples")

# ═══════════════════════════════════════════════════════════
# MODEL 1: LIGHTGBM (PRIMARY MODEL) 🚀
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("💡 TRAINING LIGHTGBM CLASSIFIER (PRIMARY)")
print("=" * 70)

lgb_model = lgb.LGBMClassifier(
    n_estimators=100,
    max_depth=6,
    learning_rate=0.05,
    num_leaves=31,
    min_child_samples=20,
    subsample=0.8,
    colsample_bytree=0.8,
    random_state=42,
    class_weight='balanced',
    verbose=-1
)

lgb_model.fit(X_train, y_train)

lgb_pred = lgb_model.predict(X_test)
lgb_proba = lgb_model.predict_proba(X_test)[:, 1]

lgb_accuracy = accuracy_score(y_test, lgb_pred)
lgb_precision = precision_score(y_test, lgb_pred)
lgb_recall = recall_score(y_test, lgb_pred)
lgb_f1 = f1_score(y_test, lgb_pred)
lgb_auc = roc_auc_score(y_test, lgb_proba)

print(f"\n✅ LightGBM Performance:")
print(f"  Accuracy:  {lgb_accuracy*100:.2f}%")
print(f"  Precision: {lgb_precision:.3f}")
print(f"  Recall:    {lgb_recall:.3f}")
print(f"  F1-Score:  {lgb_f1:.3f}")
print(f"  AUC-ROC:   {lgb_auc:.3f}")

# ═══════════════════════════════════════════════════════════
# MODEL 2: RANDOM FOREST (SECONDARY MODEL) 🌲
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("🌲 TRAINING RANDOM FOREST CLASSIFIER (SECONDARY)")
print("=" * 70)

rf_model = RandomForestClassifier(
    n_estimators=100,
    max_depth=12,
    min_samples_split=5,
    min_samples_leaf=2,
    random_state=42,
    class_weight='balanced',
    n_jobs=-1
)

rf_model.fit(X_train, y_train)

rf_pred = rf_model.predict(X_test)
rf_proba = rf_model.predict_proba(X_test)[:, 1]

rf_accuracy = accuracy_score(y_test, rf_pred)
rf_precision = precision_score(y_test, rf_pred)
rf_recall = recall_score(y_test, rf_pred)
rf_f1 = f1_score(y_test, rf_pred)
rf_auc = roc_auc_score(y_test, rf_proba)

print(f"\n✅ Random Forest Performance:")
print(f"  Accuracy:  {rf_accuracy*100:.2f}%")
print(f"  Precision: {rf_precision:.3f}")
print(f"  Recall:    {rf_recall:.3f}")
print(f"  F1-Score:  {rf_f1:.3f}")
print(f"  AUC-ROC:   {rf_auc:.3f}")

# ═══════════════════════════════════════════════════════════
# MODEL COMPARISON
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("📊 MODEL COMPARISON")
print("=" * 70)

comparison_df = pd.DataFrame({
    'Model': ['LightGBM', 'Random Forest'],
    'Accuracy': [lgb_accuracy, rf_accuracy],
    'Precision': [lgb_precision, rf_precision],
    'Recall': [lgb_recall, rf_recall],
    'F1-Score': [lgb_f1, rf_f1],
    'AUC-ROC': [lgb_auc, rf_auc]
})

print("\n" + comparison_df.to_string(index=False))

if lgb_accuracy > rf_accuracy:
    winner = 'LightGBM'
    improvement = ((lgb_accuracy - rf_accuracy) / rf_accuracy) * 100
else:
    winner = 'Random Forest'
    improvement = ((rf_accuracy - lgb_accuracy) / lgb_accuracy) * 100

print(f"\n🏆 Winner: {winner} (better by {abs(improvement):.2f}%)")

# ═══════════════════════════════════════════════════════════
# FEATURE IMPORTANCE
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("🔍 FEATURE IMPORTANCE ANALYSIS (LightGBM)")
print("=" * 70)

feature_importance = pd.DataFrame({
    'feature': X.columns,
    'importance': lgb_model.feature_importances_
}).sort_values('importance', ascending=False)

print(f"\n📊 Top 15 Most Important Features:")
max_importance = feature_importance['importance'].max()
for idx, row in feature_importance.head(15).iterrows():
    if max_importance > 0:
        bar = "█" * int(row['importance'] / max_importance * 50)
    else:
        bar = ""
    print(f"  {row['feature']:<30} {row['importance']:.4f} {bar}")

# Highlight Nepal-specific features
nepal_feature_names = [
    'membership_encoded', 'personal_training_sessions', 
    'has_workout_partner', 'referral_social',
    'premium_with_pt', 'has_social_support', 'committed_member'
]

nepal_in_top10 = [f for f in nepal_feature_names if f in feature_importance.head(10)['feature'].tolist()]
if nepal_in_top10:
    print(f"\n🇳🇵 Nepal features in top 10:")
    for f in nepal_in_top10:
        importance = feature_importance[feature_importance['feature']==f]['importance'].iloc[0]
        print(f"  ✅ {f}: {importance:.4f}")

# Save feature importance plot
plt.figure(figsize=(10, 8))
top_features = feature_importance.head(15)
plt.barh(range(len(top_features)), top_features['importance'])
plt.yticks(range(len(top_features)), top_features['feature'])
plt.xlabel('Importance')
plt.title('Top 15 Feature Importances - Nepal Gym Model (LightGBM)')
plt.gca().invert_yaxis()
plt.tight_layout()
plt.savefig('feature_importance_nepal.png', dpi=300, bbox_inches='tight')
print(f"\n📊 Saved: feature_importance_nepal.png")
plt.close()

# ═══════════════════════════════════════════════════════════
# CONFUSION MATRIX
# ═══════════════════════════════════════════════════════════

cm = confusion_matrix(y_test, lgb_pred)

plt.figure(figsize=(8, 6))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=['Retained', 'Churned'],
            yticklabels=['Retained', 'Churned'])
plt.xlabel('Predicted')
plt.ylabel('Actual')
plt.title('Confusion Matrix - Nepal Gym Model (LightGBM)')
plt.tight_layout()
plt.savefig('confusion_matrix_nepal.png', dpi=300, bbox_inches='tight')
print(f"📊 Saved: confusion_matrix_nepal.png")
plt.close()

# ═══════════════════════════════════════════════════════════
# SAVE MODELS
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("💾 SAVING MODELS")
print("=" * 70)

# Save LightGBM
with open('lightgbm_model.pkl', 'wb') as f:
    pickle.dump(lgb_model, f)
print("✅ Saved: lightgbm_model.pkl")

# Save Random Forest
with open('random_forest_model.pkl', 'wb') as f:
    pickle.dump(rf_model, f)
print("✅ Saved: random_forest_model.pkl")

# Save feature names
with open('feature_names.pkl', 'wb') as f:
    pickle.dump(list(X.columns), f)
print("✅ Saved: feature_names.pkl")

# Save metrics
metrics = {
    'lightgbm': {
        'accuracy': float(lgb_accuracy),
        'precision': float(lgb_precision),
        'recall': float(lgb_recall),
        'f1_score': float(lgb_f1),
        'auc_roc': float(lgb_auc)
    },
    'random_forest': {
        'accuracy': float(rf_accuracy),
        'precision': float(rf_precision),
        'recall': float(rf_recall),
        'f1_score': float(rf_f1),
        'auc_roc': float(rf_auc)
    }
}

with open('model_metrics.pkl', 'wb') as f:
    pickle.dump(metrics, f)
print("✅ Saved: model_metrics.pkl")

# Save model config
best_model = 'lightgbm' if lgb_auc >= rf_auc else 'random_forest'
model_config = {
    'active_model': best_model,
    'available_models': ['lightgbm', 'random_forest'],
    'features': list(X.columns),
    'nepal_version': True,
    'last_trained': datetime.now().isoformat(),
    'training_samples': len(X_train),
    'test_samples': len(X_test)
}

with open('model_config.json', 'w') as f:
    json.dump(model_config, f, indent=2)
print("✅ Saved: model_config.json")

# Backward compatibility - save as retention_model.pkl
with open('retention_model.pkl', 'wb') as f:
    pickle.dump(lgb_model, f)
print("✅ Saved: retention_model.pkl (backward compatibility)")

# ═══════════════════════════════════════════════════════════
# FINAL SUMMARY
# ═══════════════════════════════════════════════════════════

print("\n" + "=" * 70)
print("✅ NEPAL GYM MODEL TRAINING COMPLETE!")
print("=" * 70)

print(f"\n🎯 Results:")
print(f"  Training dataset: {len(df)} members")
print(f"  Features engineered: {X.shape[1]}")
print(f"  Active model: {best_model}")
print(f"  LightGBM Accuracy: {lgb_accuracy*100:.1f}%")
print(f"  Random Forest Accuracy: {rf_accuracy*100:.1f}%")

print(f"\n🇳🇵 Nepal Features Impact:")
if nepal_in_top10:
    print(f"  {len(nepal_in_top10)} Nepal features in top 10 importance")
else:
    print(f"  Nepal features present but attendance is primary predictor")

print(f"\n🚀 Next Steps:")
print(f"  1. Restart backend: python app.py")
print(f"  2. Upload Nepal gym CSV data")
print(f"  3. Check predictions - should show ML model ({best_model})")
print(f"  4. Use Admin panel to switch between models")

print("\n" + "=" * 70)