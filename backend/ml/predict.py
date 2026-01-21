"""
ML Prediction Module - NEPAL GYM VERSION
=========================================
✨ Simplified features for Nepal context
🔄 Safe None handling throughout
"""

import os
import pickle
import json
import pandas as pd
import numpy as np
from datetime import datetime


# ═══════════════════════════════════════════════════════════
# MODEL LOADING
# ═══════════════════════════════════════════════════════════

def get_active_model_name():
    """Get the currently active model from config."""
    try:
        with open('model_config.json', 'r') as f:
            config = json.load(f)
        return config.get('active_model', 'lightgbm')
    except FileNotFoundError:
        return 'lightgbm'


def load_model():
    """Load the active ML model dynamically."""
    active_model = get_active_model_name()
    
    model_files = {
        'lightgbm': 'lightgbm_model.pkl',
        'random_forest': 'random_forest_model.pkl'
    }
    
    model_file = model_files.get(active_model)
    
    if not model_file or not os.path.exists(model_file):
        print(f"⚠️  Warning: {active_model} model not found, using fallback")
        if os.path.exists('retention_model.pkl'):
            with open('retention_model.pkl', 'rb') as f:
                model = pickle.load(f)
            return model, 'fallback'
        return None, None
    
    with open(model_file, 'rb') as f:
        model = pickle.load(f)
    
    print(f"✅ Loaded {active_model} model for predictions")
    return model, active_model


def load_feature_names():
    """Load feature names."""
    try:
        with open('feature_names.pkl', 'rb') as f:
            return pickle.load(f)
    except FileNotFoundError:
        return None


# Global model cache
_MODEL_CACHE = None
_MODEL_NAME_CACHE = None


def get_model():
    """Get cached model or load it."""
    global _MODEL_CACHE, _MODEL_NAME_CACHE
    
    if _MODEL_CACHE is None:
        _MODEL_CACHE, _MODEL_NAME_CACHE = load_model()
    
    return _MODEL_CACHE, _MODEL_NAME_CACHE


def reload_model():
    """Force reload model (called after model switch)."""
    global _MODEL_CACHE, _MODEL_NAME_CACHE
    _MODEL_CACHE = None
    _MODEL_NAME_CACHE = None
    return get_model()


# ═══════════════════════════════════════════════════════════
# SAFE VALUE EXTRACTION (BULLETPROOF None HANDLING)
# ═══════════════════════════════════════════════════════════

def safe_int(value, default=0):
    """Safely convert to int, handling None, NaN, and invalid values."""
    if value is None:
        return default
    if isinstance(value, (int, float)):
        if pd.isna(value):
            return default
        return int(value)
    try:
        return int(float(value))
    except (ValueError, TypeError):
        return default


def safe_float(value, default=0.0):
    """Safely convert to float, handling None, NaN, and invalid values."""
    if value is None:
        return default
    if isinstance(value, (int, float)):
        if pd.isna(value):
            return default
        return float(value)
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


def safe_bool(value, default=False):
    """Safely convert to bool, handling None and various formats."""
    if value is None:
        return default
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        return value.lower() in ['true', '1', 'yes']
    return bool(value)


def safe_string(value, default=''):
    """Safely convert to string, handling None."""
    if value is None:
        return default
    return str(value).strip().lower()


# ═══════════════════════════════════════════════════════════
# FEATURE ENGINEERING - NEPAL GYM VERSION
# ═══════════════════════════════════════════════════════════

def engineer_features(member: dict) -> pd.DataFrame:
    """
    Engineer features from member data - NEPAL GYM VERSION.
    Simplified feature set focused on attendance + commitment signals.
    """
    features = pd.DataFrame()
    
    # ========================================
    # BASIC DEMOGRAPHIC FEATURES
    # ========================================
    features['age'] = [safe_int(member.get('age'), 25)]
    features['membership_days'] = [safe_int(member.get('membershipDurationDays'), 30)]
    
    # Encode gender
    gender_map = {'male': 0, 'female': 1, 'other': 2}
    gender = safe_string(member.get('gender'), 'other')
    features['gender_encoded'] = [gender_map.get(gender, 2)]
    
    # ========================================
    # WEEKLY ATTENDANCE (PRIMARY PREDICTOR)
    # ========================================
    w1 = safe_float(member.get('week1'), 0)
    w2 = safe_float(member.get('week2'), 0)
    w3 = safe_float(member.get('week3'), 0)
    w4 = safe_float(member.get('week4'), 0)
    
    features['week1'] = [w1]
    features['week2'] = [w2]
    features['week3'] = [w3]
    features['week4'] = [w4]
    
    # ========================================
    # ATTENDANCE TREND FEATURES
    # ========================================
    features['avg_attendance'] = [(w1 + w2 + w3 + w4) / 4]
    features['total_attendance'] = [w1 + w2 + w3 + w4]
    features['attendance_trend'] = [w4 - w1]
    features['consistency_score'] = [np.std([w1, w2, w3, w4])]
    
    # ========================================
    # BEHAVIORAL SIGNALS
    # ========================================
    features['zero_weeks'] = [sum([1 for w in [w1, w2, w3, w4] if w == 0])]
    features['recent_drop'] = [1 if w4 < w3 else 0]
    features['sharp_decline'] = [1 if (w1 - w4) >= 3 else 0]
    features['last_week_zero'] = [1 if w4 == 0 else 0]
    
    # ========================================
    # NEPAL GYM SPECIFIC FEATURES
    # ========================================
    
    # Membership type encoding (Basic=0, Premium=1, Annual=2)
    membership_map = {'basic': 0, 'premium': 1, 'annual': 2}
    membership_type = safe_string(member.get('membership_type'), 'basic')
    features['membership_encoded'] = [membership_map.get(membership_type, 0)]
    
    # Personal training sessions (count)
    pt_sessions = safe_int(member.get('personal_training_sessions'), 0)
    features['personal_training_sessions'] = [pt_sessions]
    
    # Has workout partner (0/1)
    has_partner = safe_bool(member.get('has_workout_partner'), False)
    features['has_workout_partner'] = [1 if has_partner else 0]
    
    # Referral source encoding
    # friend/existing_member = social (1), others = non-social (0)
    referral = safe_string(member.get('referral_source'), 'walk_in')
    features['referral_social'] = [1 if referral in ['friend', 'existing_member'] else 0]
    
    # ========================================
    # ENGAGEMENT SCORE
    # ========================================
    avg = features['avg_attendance'].iloc[0]
    std = features['consistency_score'].iloc[0]
    trend = features['attendance_trend'].iloc[0]
    
    features['engagement_score'] = [
        avg * 0.4 +                    # Base attendance (40%)
        (7 - std) * 0.3 +              # Consistency (30%)
        (trend + 3) * 0.3              # Trend (30%)
    ]
    
    # ========================================
    # INTERACTION FEATURES
    # ========================================
    
    # Premium member with PT sessions
    features['premium_with_pt'] = [
        1 if (features['membership_encoded'].iloc[0] >= 1 and pt_sessions >= 2) else 0
    ]
    
    # Social support (has partner OR social referral)
    features['has_social_support'] = [
        1 if (has_partner or referral in ['friend', 'existing_member']) else 0
    ]
    
    # High-risk new member (new + no PT + no partner)
    features['risky_newcomer'] = [
        1 if (features['membership_days'].iloc[0] <= 30 and 
              pt_sessions == 0 and 
              not has_partner and
              avg < 2) else 0
    ]
    
    # Committed member (annual plan OR high PT sessions)
    features['committed_member'] = [
        1 if (membership_type == 'annual' or pt_sessions >= 4) else 0
    ]
    
    # ========================================
    # AGE BRACKETS
    # ========================================
    age = features['age'].iloc[0]
    features['age_young'] = [1 if age < 25 else 0]
    features['age_mid'] = [1 if 25 <= age < 40 else 0]
    features['age_senior'] = [1 if age >= 40 else 0]
    
    # ========================================
    # MEMBERSHIP STAGE
    # ========================================
    days = features['membership_days'].iloc[0]
    features['new_member'] = [1 if days <= 30 else 0]
    features['mid_member'] = [1 if 30 < days <= 180 else 0]
    features['veteran'] = [1 if days > 180 else 0]
    
    return features


# ═══════════════════════════════════════════════════════════
# PREDICTION - NEPAL GYM VERSION
# ═══════════════════════════════════════════════════════════

def predict_retention(member: dict) -> dict:
    """
    Predict retention for a member - NEPAL GYM VERSION.
    Adjusted for Nepal gym context with simplified features.
    """
    model, model_name = get_model()
    
    if model is None:
        return rule_based_prediction(member)
    
    try:
        # Engineer features
        X = engineer_features(member)
        
        # Make prediction
        prediction_proba = model.predict_proba(X)[0]
        retention_prob = float(prediction_proba[0])
        churn_prob = float(prediction_proba[1])
        
        # Base risk from model
        if churn_prob >= 0.7:
            base_risk = "high"
        elif churn_prob >= 0.4:
            base_risk = "medium"
        else:
            base_risk = "low"
        
        # Adjust based on Nepal-specific factors
        risk_modifiers = 0
        
        # Critical flags
        if safe_float(member.get('week4'), 0) == 0:
            risk_modifiers += 1
        
        # No social support (no partner + non-social referral)
        has_partner = safe_bool(member.get('has_workout_partner'), False)
        referral = safe_string(member.get('referral_source'), 'walk_in')
        if not has_partner and referral not in ['friend', 'existing_member']:
            risk_modifiers += 0.5
        
        # No PT sessions
        pt_sessions = safe_int(member.get('personal_training_sessions'), 0)
        if pt_sessions == 0:
            risk_modifiers += 0.5
        
        # Apply modifiers
        if base_risk == "medium" and risk_modifiers >= 1.5:
            risk_level = "high"
        elif base_risk == "low" and risk_modifiers >= 2:
            risk_level = "medium"
        else:
            risk_level = base_risk
        
        # Churn timeline estimation
        w1 = safe_float(member.get('week1'), 0)
        w2 = safe_float(member.get('week2'), 0)
        w3 = safe_float(member.get('week3'), 0)
        w4 = safe_float(member.get('week4'), 0)
        avg_attendance = (w1 + w2 + w3 + w4) / 4
        
        # Factor in engagement features
        engagement_multiplier = 1.0
        if pt_sessions >= 3:
            engagement_multiplier *= 1.4
        if has_partner:
            engagement_multiplier *= 1.3
        if referral in ['friend', 'existing_member']:
            engagement_multiplier *= 1.2
        
        if churn_prob >= 0.7:
            days_until_churn = int(30 * (1 - churn_prob) * engagement_multiplier)
        elif churn_prob >= 0.4:
            days_until_churn = int(60 * (1 - churn_prob) * engagement_multiplier)
        else:
            days_until_churn = int(90 + (1 - churn_prob) * 90 * engagement_multiplier)
        
        # Confidence score
        confidence = max(retention_prob, churn_prob) * 100
        
        return {
            "retentionProbability": round(retention_prob, 3),
            "churnProbability": round(churn_prob, 3),
            "riskLevel": risk_level,
            "predictedDaysUntilChurn": max(1, days_until_churn),
            "confidence": round(confidence, 1),
            "predictionSource": model_name or "ml_model",
            "modelUsed": model_name or "unknown"
        }
        
    except Exception as e:
        print(f"❌ Prediction error: {e}")
        import traceback
        traceback.print_exc()
        return rule_based_prediction(member)


def rule_based_prediction(member: dict) -> dict:
    """Fallback rule-based prediction - NEPAL GYM VERSION."""
    
    w1 = safe_float(member.get('week1'), 0)
    w2 = safe_float(member.get('week2'), 0)
    w3 = safe_float(member.get('week3'), 0)
    w4 = safe_float(member.get('week4'), 0)
    avg_attendance = (w1 + w2 + w3 + w4) / 4
    
    pt_sessions = safe_int(member.get('personal_training_sessions'), 0)
    has_partner = safe_bool(member.get('has_workout_partner'), False)
    referral = safe_string(member.get('referral_source'), 'walk_in')
    membership_days = safe_int(member.get('membershipDurationDays'), 60)
    
    # Calculate risk score
    risk_score = 0
    
    if w4 == 0:
        risk_score += 40
    if avg_attendance < 1.5:
        risk_score += 30
    if pt_sessions == 0:
        risk_score += 15
    if not has_partner and referral not in ['friend', 'existing_member']:
        risk_score += 10
    if membership_days <= 30 and avg_attendance < 2:
        risk_score += 10
    
    # Determine risk level
    if risk_score >= 60:
        risk_level = "high"
        retention_prob = 0.20
        days_until_churn = 15
    elif risk_score >= 30:
        risk_level = "medium"
        retention_prob = 0.50
        days_until_churn = 45
    else:
        risk_level = "low"
        retention_prob = 0.85
        days_until_churn = 120
    
    return {
        "retentionProbability": retention_prob,
        "churnProbability": round(1 - retention_prob, 3),
        "riskLevel": risk_level,
        "predictedDaysUntilChurn": days_until_churn,
        "confidence": 65.0,
        "predictionSource": "rule_based",
        "modelUsed": "rule_based_heuristics"
    }


# ═══════════════════════════════════════════════════════════
# RISK FACTORS - NEPAL GYM VERSION
# ═══════════════════════════════════════════════════════════

def get_risk_factors(member: dict) -> list:
    """
    Identify specific risk factors - NEPAL GYM VERSION.
    Focused on attendance, social support, and commitment signals.
    """
    risk_factors = []
    
    # SAFE EXTRACTION
    w1 = safe_float(member.get('week1'), 0)
    w2 = safe_float(member.get('week2'), 0)
    w3 = safe_float(member.get('week3'), 0)
    w4 = safe_float(member.get('week4'), 0)
    avg_attendance = (w1 + w2 + w3 + w4) / 4
    
    # ========================================
    # ATTENDANCE RISKS
    # ========================================
    
    if w4 == 0:
        risk_factors.append("❗ Missed entire last week - immediate intervention needed")
    
    if avg_attendance < 2:
        risk_factors.append("📉 Very low average attendance (less than 2 days/week)")
    
    if w4 < w3 < w2:
        risk_factors.append("📊 Declining attendance trend over 3 consecutive weeks")
    
    if (w1 - w4) >= 3:
        risk_factors.append("⚠️ Sharp decline in visits (dropped 3+ days from week 1 to week 4)")
    
    zero_weeks = sum([1 for w in [w1, w2, w3, w4] if w == 0])
    if zero_weeks >= 2:
        risk_factors.append(f"🚫 {zero_weeks} weeks with zero attendance in past month")
    
    # ========================================
    # SOCIAL SUPPORT RISKS
    # ========================================
    
    has_partner = safe_bool(member.get('has_workout_partner'), False)
    referral = safe_string(member.get('referral_source'), 'walk_in')
    
    if not has_partner and referral not in ['friend', 'existing_member']:
        risk_factors.append("👥 No social support - no workout partner and joined alone")
    elif not has_partner:
        risk_factors.append("👥 No regular workout partner (social isolation risk)")
    
    # ========================================
    # COMMITMENT/GUIDANCE RISKS
    # ========================================
    
    pt_sessions = safe_int(member.get('personal_training_sessions'), 0)
    if pt_sessions == 0 and avg_attendance >= 2:
        risk_factors.append("🎯 No personal training sessions - may lack proper guidance")
    elif pt_sessions == 0:
        risk_factors.append("🎯 No personal training or structured guidance")
    
    membership_type = safe_string(member.get('membership_type'), 'basic')
    if membership_type == 'basic' and avg_attendance < 3:
        risk_factors.append("🎫 Basic membership with low attendance - weak commitment signal")
    
    # ========================================
    # NEW MEMBER RISKS
    # ========================================
    
    membership_days = safe_int(member.get('membershipDurationDays'), 60)
    if membership_days <= 30:
        risk_factors.append("🆕 New member (first month - critical retention period)")
        if avg_attendance < 2 and pt_sessions == 0:
            risk_factors.append("⚠️ New member struggling - low attendance + no PT support")
    
    # ========================================
    # DEMOGRAPHIC RISKS
    # ========================================
    
    age = safe_int(member.get('age'), 25)
    if age < 22:
        risk_factors.append("👤 Young member (18-21 age group shows higher dropout rates)")
    
    # ========================================
    # CONSISTENCY ISSUES
    # ========================================
    
    std = np.std([w1, w2, w3, w4])
    if std > 2 and avg_attendance >= 2:
        risk_factors.append("📈 Highly inconsistent attendance pattern (schedule issues?)")
    
    # ========================================
    # POSITIVE INDICATORS
    # ========================================
    
    if not risk_factors:
        risk_factors.append("✅ No major risk factors detected - excellent engagement!")
    elif len(risk_factors) <= 2 and avg_attendance >= 3:
        risk_factors.append("✅ Good baseline attendance (3+ days/week)")
    
    if w4 > w3 and w3 > w2:
        risk_factors.append("📈 Positive trend - attendance increasing week over week!")
    
    if membership_type == 'annual':
        risk_factors.append("✅ Annual membership - strong commitment signal")
    
    if pt_sessions >= 3:
        risk_factors.append("✅ Regular PT sessions - getting proper guidance and support")
    
    if has_partner:
        risk_factors.append("✅ Has workout partner - social support present")
    
    if referral in ['friend', 'existing_member']:
        risk_factors.append("✅ Joined through social connection - higher retention likelihood")
    
    return risk_factors