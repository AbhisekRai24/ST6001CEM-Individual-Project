import os
import json
import pickle
from datetime import datetime

import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
from pymongo.collection import ReturnDocument

from ml.predict import predict_retention, get_risk_factors

app = Flask(__name__)
CORS(app)

client = MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017/"))
db = client[os.getenv("MONGO_DB_NAME", "gym_retention")]
members_collection = db["members"]
predictions_collection = db["predictions"]

REQUIRED_COLUMNS = [
    "name", "email", "age", "gymStartDate", 
    "week1", "week2", "week3", "week4",
    "membership_type", "personal_training_sessions", 
    "has_workout_partner", "referral_source"
]

# ═════════════════════════════════════════════════════════
# DATA CLEANING & VALIDATION
# ═════════════════════════════════════════════════════════

def _parse_date(value: str | datetime | None) -> datetime:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return datetime.utcnow()
    if isinstance(value, datetime):
        return value
    if isinstance(value, (int, float)):
        return pd.to_datetime(value, unit="D", origin="1899-12-30", utc=True).to_pydatetime()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%m/%d/%Y", "%d/%m/%Y"):
        try:
            return datetime.strptime(str(value), fmt)
        except ValueError:
            continue
    parsed = pd.to_datetime(value, errors="coerce")
    return parsed.to_pydatetime() if not pd.isna(parsed) else datetime.utcnow()


def validate_member_data(record: dict) -> tuple[bool, str]:
    """Enhanced validation for Nepal gym fields."""
    
    # Name validation
    name = str(record.get("name", "")).strip()
    if not name or len(name) < 2:
        return False, f"Name must be at least 2 characters"
    
    # Email validation
    email = str(record.get("email", "")).strip().lower()
    if not email or '@' not in email or '.' not in email.split('@')[-1]:
        return False, f"Invalid email format: {email}"
    
    # Age validation
    try:
        age = int(float(record.get("age", 0)))
        if age < 13 or age > 100:
            return False, f"Age must be between 13 and 100 (got {age})"
    except (ValueError, TypeError):
        return False, "Age must be a number"
    
    # Weekly attendance validation
    for week_num in [1, 2, 3, 4]:
        week_key = f"week{week_num}"
        try:
            week_val = float(record.get(week_key, 0) or 0)
            if week_val < 0 or week_val > 7:
                return False, f"{week_key} must be between 0 and 7 (got {week_val})"
        except (ValueError, TypeError):
            return False, f"{week_key} must be a number"
    
    # Gender validation
    gender = str(record.get("gender", "other")).strip().lower()
    if gender and gender not in ['male', 'female', 'other']:
        return False, f"Gender must be 'male', 'female', or 'other' (got '{gender}')"
    
    # ========================================
    # NEPAL GYM FIELDS VALIDATION
    # ========================================
    
    # Membership type validation
    membership_type = str(record.get("membership_type", "basic")).strip().lower()
    if membership_type not in ['basic', 'premium', 'annual']:
        return False, f"membership_type must be 'basic', 'premium', or 'annual' (got '{membership_type}')"
    
    # Personal training sessions validation
    try:
        pt_sessions = int(float(record.get("personal_training_sessions", 0) or 0))
        if pt_sessions < 0:
            return False, f"personal_training_sessions cannot be negative (got {pt_sessions})"
    except (ValueError, TypeError):
        return False, "personal_training_sessions must be a number"
    
    # Has workout partner validation
    partner = str(record.get("has_workout_partner", "no")).strip().lower()
    if partner not in ['yes', 'no', 'true', 'false', '0', '1']:
        return False, f"has_workout_partner must be 'yes' or 'no' (got '{partner}')"
    
    # Referral source validation
    referral = str(record.get("referral_source", "walk_in")).strip().lower()
    valid_sources = ['friend', 'social_media', 'walk_in', 'online_ad', 'existing_member']
    if referral not in valid_sources:
        return False, f"referral_source must be one of: {', '.join(valid_sources)} (got '{referral}')"
    
    return True, ""
def clean_member_record(record: dict) -> dict:
    """Clean and validate a single member record - NEPAL GYM VERSION."""
    
    cleaned = {}
    
    # ========================================
    # BASIC FIELDS
    # ========================================
    cleaned["name"] = str(record.get("name", "")).strip()
    cleaned["email"] = str(record.get("email", "")).strip().lower()
    
    if not cleaned["name"] or not cleaned["email"]:
        raise ValueError("Each row must include both name and email.")
    
    # Age
    try:
        age = int(float(record.get("age", 0) or 0))
        cleaned["age"] = max(13, min(100, age))
    except (ValueError, TypeError):
        raise ValueError("Age must be numeric.")
    
    # Weekly attendance
    for week_num in [1, 2, 3, 4]:
        week_key = f"week{week_num}"
        try:
            val = float(record.get(week_key, 0) or 0)
            cleaned[week_key] = max(0, min(7, val))
        except (ValueError, TypeError):
            raise ValueError(f"{week_key} must be numeric.")
    
    cleaned["attendance"] = round(
        (cleaned["week1"] + cleaned["week2"] + cleaned["week3"] + cleaned["week4"]) / 4, 
        2
    )
    
    # Gender
    gender = str(record.get("gender", "other")).strip().lower()
    cleaned["gender"] = gender if gender in ['male', 'female', 'other'] else "other"
    
    # Date
    cleaned["gymStartDate"] = _parse_date(record.get("gymStartDate"))
    cleaned["membershipDurationDays"] = max(
        1, (datetime.utcnow().date() - cleaned["gymStartDate"].date()).days
    )
    
    # ========================================
    # NEW NEPAL GYM FIELDS
    # ========================================
    
    # Membership type (basic/premium/annual)
    membership_type = str(record.get("membership_type", "basic")).strip().lower()
    if membership_type not in ['basic', 'premium', 'annual']:
        membership_type = "basic"
    cleaned["membership_type"] = membership_type
    
    # Personal training sessions (count)
    try:
        pt_sessions = int(float(record.get("personal_training_sessions", 0) or 0))
        cleaned["personal_training_sessions"] = max(0, pt_sessions)
    except (ValueError, TypeError):
        cleaned["personal_training_sessions"] = 0
    
    # Has workout partner (yes/no)
    partner = str(record.get("has_workout_partner", "no")).strip().lower()
    cleaned["has_workout_partner"] = partner in ['yes', 'true', '1']
    
    # Referral source
    referral = str(record.get("referral_source", "walk_in")).strip().lower()
    valid_sources = ['friend', 'social_media', 'walk_in', 'online_ad', 'existing_member']
    if referral not in valid_sources:
        referral = "walk_in"
    cleaned["referral_source"] = referral
    
    return cleaned
def clean_dataframe(upload_df: pd.DataFrame) -> pd.DataFrame:
    """Clean entire dataframe."""
    
    missing = [col for col in REQUIRED_COLUMNS if col not in upload_df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {', '.join(missing)}")
    
    df = upload_df.copy()
    
    # Clean basic fields
    df["name"] = df["name"].fillna("").astype(str).str.strip()
    df["email"] = df["email"].fillna("").astype(str).str.strip().str.lower()
    
    # Clean weekly attendance
    for week_num in [1, 2, 3, 4]:
        week_col = f"week{week_num}"
        df[week_col] = pd.to_numeric(df[week_col], errors="coerce").fillna(0)
        df[week_col] = df[week_col].clip(0, 7)  # Cap at 0-7
    
    df["age"] = pd.to_numeric(df["age"], errors="coerce").fillna(25).astype(int)
    df["age"] = df["age"].clip(13, 100)
    
    df["gymStartDate"] = pd.to_datetime(df["gymStartDate"], errors="coerce")
    df.loc[df["gymStartDate"].isna(), "gymStartDate"] = datetime.utcnow()
    
    df = df[df["email"] != ""]
    
    if df.empty:
        raise ValueError("Upload must include at least one valid row.")
    
    return df


def serialize_prediction(doc: dict) -> dict:
    """Serialize prediction document - NEPAL GYM VERSION."""
    
    return {
        "userId": str(doc.get("memberId", "")),
        "name": doc.get("name"),
        "email": doc.get("email"),
        "age": doc.get("age"),
        "attendance": doc.get("attendance"),
        "week1": doc.get("week1"),
        "week2": doc.get("week2"),
        "week3": doc.get("week3"),
        "week4": doc.get("week4"),
        "gender": doc.get("gender", "other"),
        "gymStartDate": doc.get("gymStartDate").isoformat() if isinstance(doc.get("gymStartDate"), datetime) else doc.get("gymStartDate"),
        "membershipDurationDays": doc.get("membershipDurationDays"),
        "retentionProbability": doc.get("retentionProbability"),
        "predictedDaysUntilChurn": doc.get("predictedDaysUntilChurn"),
        "riskLevel": doc.get("riskLevel"),
        "confidence": doc.get("confidence", 0),
        "predictionSource": doc.get("predictionSource", "unknown"),
        "recommendations": doc.get("recommendations", []),
        "riskFactors": doc.get("riskFactors", []),
        
        # NEW NEPAL GYM FIELDS
        "membership_type": doc.get("membership_type", "basic"),
        "personal_training_sessions": doc.get("personal_training_sessions", 0),
        "has_workout_partner": doc.get("has_workout_partner", False),
        "referral_source": doc.get("referral_source", "walk_in"),
        
        "updatedAt": doc.get("updatedAt").isoformat() if isinstance(doc.get("updatedAt"), datetime) else doc.get("updatedAt"),
    }
def upsert_member(member: dict) -> dict:
    """Insert or update member - NEPAL GYM VERSION."""
    
    return members_collection.find_one_and_update(
        {"email": member["email"]},
        {
            "$set": {
                # Basic fields
                "name": member["name"],
                "email": member["email"],
                "age": member["age"],
                "attendance": member["attendance"],
                "week1": member["week1"],
                "week2": member["week2"],
                "week3": member["week3"],
                "week4": member["week4"],
                "gender": member["gender"],
                "gymStartDate": member["gymStartDate"],
                "membershipDurationDays": member["membershipDurationDays"],
                
                # NEW NEPAL GYM FIELDS
                "membership_type": member.get("membership_type") or "basic",
                "personal_training_sessions": int(member.get("personal_training_sessions") or 0),
                "has_workout_partner": bool(member.get("has_workout_partner", False)),
                "referral_source": member.get("referral_source") or "walk_in",
                
                "updatedAt": datetime.utcnow(),
            },
            "$setOnInsert": {"createdAt": datetime.utcnow()},
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )

def upsert_prediction(member_doc: dict, prediction: dict) -> dict:
    """Insert or update prediction - NEPAL GYM VERSION."""
    
    payload = {
        "memberId": member_doc["_id"],
        "name": member_doc["name"],
        "email": member_doc["email"],
        "age": member_doc["age"],
        "attendance": member_doc["attendance"],
        "week1": member_doc["week1"],
        "week2": member_doc["week2"],
        "week3": member_doc["week3"],
        "week4": member_doc["week4"],
        "gender": member_doc.get("gender", "other"),
        "gymStartDate": member_doc["gymStartDate"],
        "membershipDurationDays": member_doc["membershipDurationDays"],
        
        # NEW NEPAL GYM FIELDS
        "membership_type": member_doc.get("membership_type", "basic"),
        "personal_training_sessions": member_doc.get("personal_training_sessions", 0),
        "has_workout_partner": member_doc.get("has_workout_partner", False),
        "referral_source": member_doc.get("referral_source", "walk_in"),
        
        **prediction,
        "updatedAt": datetime.utcnow(),
    }
    
    predictions_collection.update_one(
        {"memberId": member_doc["_id"]},
        {"$set": payload, "$setOnInsert": {"createdAt": datetime.utcnow()}},
        upsert=True,
    )
    
    return payload
# ═════════════════════════════════════════════════════════
# ENHANCED RECOMMENDATIONS
# ═════════════════════════════════════════════════════════

def generate_recommendations(member: dict) -> list[str]:
    """Generate personalized recommendations based on risk factors."""
    
    recommendations = []
    
    week1 = member.get("week1", 0)
    week2 = member.get("week2", 0)
    week3 = member.get("week3", 0)
    week4 = member.get("week4", 0)
    avg_attendance = (week1 + week2 + week3 + week4) / 4
    
    retention = member.get("retentionProbability", 1.0)
    risk = member.get("riskLevel", "medium")
    confidence = member.get("confidence", 0)
    
    # Critical interventions (HIGH RISK)
    if week4 == 0:
        recommendations.append("🚨 URGENT: You missed last week entirely. Contact us today - let's get you back on track!")
    elif week4 < week3 < week2:
        recommendations.append("📉 Your attendance is declining weekly. What obstacles can we help you overcome?")
    
    # Risk-based recommendations
    if risk == "high":
        recommendations.append(f"⚠️ High churn risk detected ({confidence:.0f}% confidence). FREE personal consultation available!")
        if avg_attendance < 2:
            recommendations.append("💪 Boost from {avg_attendance:.1f} to 3-4 weekly sessions to see real results")
    elif risk == "medium":
        recommendations.append("🎯 Set 2 specific weekly goals to build consistency and momentum")
    else:
        recommendations.append("✨ Great commitment! You're on track for long-term success")
    
    # Attendance-specific advice
    if avg_attendance >= 5:
        recommendations.append("🌟 Outstanding! You're in the top 10% of members")
    elif avg_attendance < 3:
        recommendations.append("📊 Members attending 4+ times/week see 3x better results")
    
    # Trend-based recommendations
    trend = week4 - week1
    if trend >= 2:
        recommendations.append("📈 Attendance improving - keep this momentum going!")
    
    return recommendations[:5]


# ═════════════════════════════════════════════════════════
# ROUTES
# ═════════════════════════════════════════════════════════

@app.route("/validate-csv", methods=["POST"])
def validate_csv():
    """Validate CSV without uploading."""
    
    if "file" not in request.files:
        return jsonify({"error": "CSV file is required."}), 400
    
    csv_file = request.files["file"]
    if not csv_file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Only CSV files are supported."}), 400
    
    try:
        df = pd.read_csv(csv_file)
        
        # Check columns
        missing = [col for col in REQUIRED_COLUMNS if col not in df.columns]
        if missing:
            return jsonify({
                "valid": False,
                "error": f"Missing required columns: {', '.join(missing)}",
                "required_columns": REQUIRED_COLUMNS,
                "found_columns": list(df.columns)
            }), 200
        
        # Validate rows
        errors = []
        for idx, record in enumerate(df.to_dict("records"), start=1):
            is_valid, error_msg = validate_member_data(record)
            if not is_valid:
                errors.append({
                    "row": idx,
                    "name": record.get("name", "Unknown"),
                    "error": error_msg
                })
        
        if errors:
            return jsonify({
                "valid": False,
                "total_rows": len(df),
                "errors_found": len(errors),
                "errors": errors[:10],
                "message": f"Found {len(errors)} validation errors."
            }), 200
        
        return jsonify({
            "valid": True,
            "total_rows": len(df),
            "message": f"CSV is valid! Ready to upload {len(df)} members."
        }), 200
        
    except Exception as exc:
        return jsonify({
            "valid": False,
            "error": f"Unable to parse CSV: {str(exc)}"
        }), 200


@app.route("/upload", methods=["POST"])
def upload_csv():
    """Upload CSV with enhanced error handling."""
    
    print("=" * 60)
    print("🔔 UPLOAD REQUEST RECEIVED")
    print("=" * 60)
    
    if "file" not in request.files:
        return jsonify({"error": "CSV file is required."}), 400
    
    csv_file = request.files["file"]
    if not csv_file.filename.lower().endswith(".csv"):
        return jsonify({"error": "Only CSV files are supported."}), 400
    
    try:
        df = pd.read_csv(csv_file)
        df = clean_dataframe(df)
    except Exception as exc:
        print(f"❌ CSV PROCESSING ERROR: {exc}")
        return jsonify({"error": f"Unable to process CSV: {exc}"}), 400

    inserted = 0
    predictions = []
    
    for record in df.to_dict("records"):
        try:
            cleaned = clean_member_record(record)
            member_doc = upsert_member(cleaned)
            
            # Get ML prediction
            prediction = predict_retention(cleaned)
            
            # Generate recommendations and risk factors
            prediction["recommendations"] = generate_recommendations({**cleaned, **prediction})
            prediction["riskFactors"] = get_risk_factors(cleaned)
            
            stored_prediction = upsert_prediction(member_doc, prediction)
            predictions.append(serialize_prediction(stored_prediction))
            inserted += 1
            
            print(f"✅ Processed: {cleaned['name']} - {prediction['riskLevel']} risk ({prediction.get('confidence', 0):.0f}%)")
            
        except ValueError as exc:
            print(f"❌ VALIDATION ERROR: {exc}")
            return jsonify({"error": str(exc)}), 400
        except Exception as exc:
            print(f"❌ UNEXPECTED ERROR: {exc}")
            return jsonify({"error": f"Unexpected error: {exc}"}), 500

    return jsonify({
        "message": "Upload successful",
        "processed": inserted,
        "predictions": predictions
    })


@app.route("/predict", methods=["POST"])
def predict_single():
    """Single member prediction."""
    
    payload = request.get_json(silent=True)
    if not payload:
        return jsonify({"error": "JSON body is required."}), 400
    
    try:
        cleaned = clean_member_record(payload)
        member_doc = upsert_member(cleaned)
        prediction = predict_retention(cleaned)
        prediction["recommendations"] = generate_recommendations({**cleaned, **prediction})
        prediction["riskFactors"] = get_risk_factors(cleaned)
        stored_prediction = upsert_prediction(member_doc, prediction)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    
    return jsonify(serialize_prediction(stored_prediction))


@app.route("/retention", methods=["GET"])
def retention_dashboard():
    """Get all predictions."""
    
    docs = predictions_collection.find().sort("updatedAt", -1)
    return jsonify([serialize_prediction(doc) for doc in docs])


# ⭐ NEW ENDPOINT: MODEL INFORMATION
@app.route("/model-info", methods=["GET"])
def model_info():
    """
    Return ML model performance metrics and feature importance.
    Critical for presentation and report.
    """
    
    try:
        model_exists = os.path.exists("retention_model.pkl")
        metrics_exist = os.path.exists("model_metrics.pkl")
        
        if not model_exists:
            return jsonify({
                "status": "fallback",
                "message": "ML model not found. Using rule-based predictions.",
                "model_type": "Rule-based heuristics"
            }), 200
        
        # Load model
        with open('retention_model.pkl', 'rb') as f:
            model = pickle.load(f)
        
        with open('feature_names.pkl', 'rb') as f:
            feature_names = pickle.load(f)
        
        # Load metrics if available
        if metrics_exist:
            with open('model_metrics.pkl', 'rb') as f:
                metrics = pickle.load(f)
            rf_metrics = metrics.get('random_forest', {})
            lr_metrics = metrics.get('logistic_regression', {})
        else:
            rf_metrics = {}
            lr_metrics = {}
        
        # Get feature importances
        feature_importance = []
        if hasattr(model, 'feature_importances_'):
            importances = model.feature_importances_
            for i, importance in enumerate(importances):
                feature_importance.append({
                    "feature": feature_names[i],
                    "importance": round(float(importance), 4)
                })
            feature_importance.sort(key=lambda x: x['importance'], reverse=True)
        
        # Model parameters
        model_params = {}
        if hasattr(model, 'get_params'):
            params = model.get_params()
            model_params = {
                "n_estimators": params.get('n_estimators'),
                "max_depth": params.get('max_depth'),
                "min_samples_split": params.get('min_samples_split'),
                "min_samples_leaf": params.get('min_samples_leaf'),
            }
        
        return jsonify({
            "status": "active",
            "model_type": "Random Forest Classifier",
            "total_features": len(feature_names),
            "feature_importance": feature_importance[:10],
            "model_parameters": model_params,
            "performance": {
                "random_forest": rf_metrics,
                "logistic_regression": lr_metrics
            },
            "training_info": {
                "algorithm": "scikit-learn RandomForestClassifier",
                "features_engineered": len(feature_names),
                "class_balance": "Handled using class_weight='balanced'"
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": f"Error loading model info: {str(e)}"
        }), 500


@app.route("/stats", methods=["GET"])
def get_statistics():
    """Enhanced statistics with confidence breakdown."""
    
    try:
        docs = list(predictions_collection.find())
        
        if not docs:
            return jsonify({
                "message": "No data available",
                "total_members": 0
            }), 200
        
        # Calculate stats
        attendances = [doc.get("attendance", 0) for doc in docs]
        retentions = [doc.get("retentionProbability", 0) for doc in docs]
        confidences = [doc.get("confidence", 0) for doc in docs]
        
        # Risk breakdown
        risk_breakdown = {"high": 0, "medium": 0, "low": 0}
        for doc in docs:
            risk = doc.get("riskLevel", "medium")
            risk_breakdown[risk] = risk_breakdown.get(risk, 0) + 1
        
        return jsonify({
            "total_members": len(docs),
            "attendance": {
                "average": round(sum(attendances) / len(attendances), 2),
                "min": round(min(attendances), 2),
                "max": round(max(attendances), 2)
            },
            "retention": {
                "average": round(sum(retentions) / len(retentions), 2),
                "min": round(min(retentions), 2),
                "max": round(max(retentions), 2)
            },
            "confidence": {
                "average": round(sum(confidences) / len(confidences), 1),
                "min": round(min(confidences), 1),
                "max": round(max(confidences), 1)
            },
            "risk_breakdown": risk_breakdown,
            "ml_predictions": sum(1 for d in docs if d.get("predictionSource") == "ml_model"),
            "rule_based_predictions": sum(1 for d in docs if d.get("predictionSource") == "rule_based"),
            "generated_at": datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/health", methods=["GET"])
def health_check():
    """Health check with detailed status."""
    
    try:
        db_connected = False
        try:
            client.server_info()
            db_connected = True
        except Exception:
            db_connected = False
        
        model_loaded = os.path.exists("retention_model.pkl")
        
        return jsonify({
            "status": "healthy",
            "timestamp": datetime.utcnow().isoformat(),
            "database": {
                "connected": db_connected,
                "members": members_collection.count_documents({}),
                "predictions": predictions_collection.count_documents({})
            },
            "ml_model": {
                "loaded": model_loaded,
                "type": "Random Forest" if model_loaded else "Fallback (rule-based)"
            },
            "version": "2.0.0-enhanced"
        }), 200
        
    except Exception as e:
        return jsonify({
            "status": "unhealthy",
            "error": str(e)
        }), 500
# Add these helper functions (around line 450, before if __name__)
def _age_bucket(age: int | None) -> str:
    if age is None: return "unknown"
    if age < 18: return "<18"
    if 18 <= age <= 24: return "18-24"
    if 25 <= age <= 34: return "25-34"
    if 35 <= age <= 44: return "35-44"
    if 45 <= age <= 54: return "45-54"
    return "55+"

def _membership_bucket(days: int | None) -> str:
    if days is None: return "unknown"
    if days <= 30: return "0_30_days"
    if days <= 90: return "31_90_days"
    return "90_plus_days"

# Add the /insights endpoint
@app.route("/insights", methods=["GET"])
def gym_insights():
    """Analytics endpoint for dashboard charts."""
    docs = list(predictions_collection.find())
    total_members = len(docs)
    
    if total_members == 0:
        return jsonify({
            "total_members": 0, 
            "average_retention_probability": 0, 
            "high_risk_count": 0,
            "medium_risk_count": 0, 
            "low_risk_count": 0, 
            "average_attendance": 0,
            "age_groups": {"<18": 0, "18-24": 0, "25-34": 0, "35-44": 0, "45-54": 0, "55+": 0, "unknown": 0}, 
            "new_vs_old_members": {"0_30_days": 0, "31_90_days": 0, "90_plus_days": 0}
        })
    
    sum_retention, sum_attendance = 0, 0
    risk_counts = {"high": 0, "medium": 0, "low": 0}
    age_groups = {"<18": 0, "18-24": 0, "25-34": 0, "35-44": 0, "45-54": 0, "55+": 0, "unknown": 0}
    membership_groups = {"0_30_days": 0, "31_90_days": 0, "90_plus_days": 0, "unknown": 0}

    for doc in docs:
        rp = float(doc.get("retentionProbability", 0) or 0)
        sum_retention += rp
        sum_attendance += float(doc.get("attendance", 0) or 0)
        
        risk = doc.get("riskLevel", "medium")
        risk_counts[risk if risk in risk_counts else "medium"] += 1
        
        age_groups[_age_bucket(doc.get("age"))] += 1
        membership_groups[_membership_bucket(doc.get("membershipDurationDays"))] += 1

    return jsonify({
        "total_members": total_members,
        "average_retention_probability": round(sum_retention / total_members, 2),
        "high_risk_count": risk_counts["high"],
        "medium_risk_count": risk_counts["medium"],
        "low_risk_count": risk_counts["low"],
        "average_attendance": round(sum_attendance / total_members, 2),
        "age_groups": age_groups,
        "new_vs_old_members": {
            "0_30_days": membership_groups["0_30_days"],
            "31_90_days": membership_groups["31_90_days"],
            "90_plus_days": membership_groups["90_plus_days"],
        }
    })
# 1. SEARCH/FILTER MEMBERS (Backend)
# ────────────────────────────────────────────────────────

@app.route("/search", methods=["GET"])
def search_members():
    """
    Search and filter members by various criteria.
    
    Query Parameters:
        q (str): Search query for name or email
        risk_level (str): Filter by risk level (high/medium/low)
        min_age (int): Minimum age
        max_age (int): Maximum age
        gender (str): Filter by gender
        min_attendance (float): Minimum average attendance
        max_attendance (float): Maximum average attendance
        
    Example:
        GET /search?q=john&risk_level=high&min_age=25
    """
    try:
        # Build MongoDB query
        query = {}
        
        # Text search (name or email)
        search_query = request.args.get("q", "").strip()
        if search_query:
            query["$or"] = [
                {"name": {"$regex": search_query, "$options": "i"}},
                {"email": {"$regex": search_query, "$options": "i"}}
            ]
        
        # Risk level filter
        risk_level = request.args.get("risk_level", "").lower()
        if risk_level in ["high", "medium", "low"]:
            query["riskLevel"] = risk_level
        
        # Age filters
        min_age = request.args.get("min_age")
        max_age = request.args.get("max_age")
        if min_age or max_age:
            query["age"] = {}
            if min_age:
                query["age"]["$gte"] = int(min_age)
            if max_age:
                query["age"]["$lte"] = int(max_age)
        
        # Gender filter
        gender = request.args.get("gender", "").lower()
        if gender in ["male", "female", "other"]:
            query["gender"] = gender
        
        # Attendance filters
        min_attendance = request.args.get("min_attendance")
        max_attendance = request.args.get("max_attendance")
        if min_attendance or max_attendance:
            query["attendance"] = {}
            if min_attendance:
                query["attendance"]["$gte"] = float(min_attendance)
            if max_attendance:
                query["attendance"]["$lte"] = float(max_attendance)
        
        # Sort option
        sort_by = request.args.get("sort_by", "updatedAt")
        sort_order = -1 if request.args.get("sort_order") == "desc" else 1
        
        # Execute query
        docs = predictions_collection.find(query).sort(sort_by, sort_order)
        results = [serialize_prediction(doc) for doc in docs]
        
        return jsonify({
            "total": len(results),
            "query": query,
            "results": results
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Search failed: {str(e)}"}), 500


# ────────────────────────────────────────────────────────
# 2. BULK DELETE MEMBERS
# ────────────────────────────────────────────────────────

@app.route("/clear-all", methods=["DELETE"])
def clear_all_data():
    """
    Delete all members and predictions from the database.
    
    WARNING: This action cannot be undone!
    
    Returns:
        JSON with count of deleted members and predictions
    """
    try:
        # Delete all members
        members_result = members_collection.delete_many({})
        members_deleted = members_result.deleted_count
        
        # Delete all predictions
        predictions_result = predictions_collection.delete_many({})
        predictions_deleted = predictions_result.deleted_count
        
        return jsonify({
            "message": "All data deleted successfully",
            "members_deleted": members_deleted,
            "predictions_deleted": predictions_deleted,
            "timestamp": datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Delete operation failed: {str(e)}"}), 500


@app.route("/delete-member/<email>", methods=["DELETE"])
def delete_single_member(email):
    """
    Delete a single member by email.
    
    Args:
        email (str): Email address of member to delete
        
    Returns:
        JSON confirmation of deletion
    """
    try:
        # Find and delete member
        member_result = members_collection.delete_one({"email": email})
        
        # Delete corresponding prediction
        prediction_result = predictions_collection.delete_one({"email": email})
        
        if member_result.deleted_count == 0:
            return jsonify({"error": f"Member with email {email} not found"}), 404
        
        return jsonify({
            "message": f"Member {email} deleted successfully",
            "member_deleted": member_result.deleted_count > 0,
            "prediction_deleted": prediction_result.deleted_count > 0
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Delete failed: {str(e)}"}), 500


@app.route("/delete-high-risk", methods=["DELETE"])
def delete_high_risk_members():
    """
    Delete all high-risk members.
    Useful for testing or cleaning up old at-risk members.
    
    Returns:
        JSON with count of deleted members
    """
    try:
        # Get emails of high-risk members
        high_risk_predictions = predictions_collection.find({"riskLevel": "high"})
        emails = [pred["email"] for pred in high_risk_predictions]
        
        # Delete members
        members_result = members_collection.delete_many({"email": {"$in": emails}})
        
        # Delete predictions
        predictions_result = predictions_collection.delete_many({"riskLevel": "high"})
        
        return jsonify({
            "message": "High-risk members deleted",
            "members_deleted": members_result.deleted_count,
            "predictions_deleted": predictions_result.deleted_count,
            "deleted_emails": emails
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Delete failed: {str(e)}"}), 500


# ────────────────────────────────────────────────────────
# 3. BATCH OPERATIONS (BONUS)
# ────────────────────────────────────────────────────────

@app.route("/batch-delete", methods=["POST"])
def batch_delete_members():
    """
    Delete multiple members by email list.
    
    Request Body:
        {
            "emails": ["user1@example.com", "user2@example.com"]
        }
    
    Returns:
        JSON with deletion results
    """
    try:
        data = request.get_json()
        emails = data.get("emails", [])
        
        if not emails or not isinstance(emails, list):
            return jsonify({"error": "Invalid emails list"}), 400
        
        # Delete members
        members_result = members_collection.delete_many({"email": {"$in": emails}})
        
        # Delete predictions
        predictions_result = predictions_collection.delete_many({"email": {"$in": emails}})
        
        return jsonify({
            "message": f"Deleted {members_result.deleted_count} members",
            "members_deleted": members_result.deleted_count,
            "predictions_deleted": predictions_result.deleted_count,
            "requested_emails": len(emails)
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Batch delete failed: {str(e)}"}), 500


# ────────────────────────────────────────────────────────
# 4. EXPORT PREDICTIONS TO CSV (BONUS)
# ────────────────────────────────────────────────────────

@app.route("/export-predictions", methods=["GET"])
def export_predictions():
    """
    Export all predictions as CSV file.
    
    Query Parameters:
        risk_level (str): Optional filter by risk level
        
    Returns:
        CSV file download
    """
    try:
        # Build query
        query = {}
        risk_level = request.args.get("risk_level")
        if risk_level in ["high", "medium", "low"]:
            query["riskLevel"] = risk_level
        
        # Get predictions
        docs = list(predictions_collection.find(query))
        
        if not docs:
            return jsonify({"error": "No predictions to export"}), 404
        
        # Create DataFrame
        export_data = []
        for doc in docs:
            export_data.append({
                "Name": doc.get("name"),
                "Email": doc.get("email"),
                "Age": doc.get("age"),
                "Gender": doc.get("gender"),
                "Average Attendance": doc.get("attendance"),
                "Week 1": doc.get("week1"),
                "Week 2": doc.get("week2"),
                "Week 3": doc.get("week3"),
                "Week 4": doc.get("week4"),
                "Retention Probability": doc.get("retentionProbability"),
                "Risk Level": doc.get("riskLevel"),
                "Confidence": doc.get("confidence"),
                "Predicted Days Until Churn": doc.get("predictedDaysUntilChurn"),
                "Membership Days": doc.get("membershipDurationDays")
            })
        
        df = pd.DataFrame(export_data)
        csv_data = df.to_csv(index=False)
        
        # Create response
        from flask import Response
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"gym_predictions_{timestamp}.csv"
        
        return Response(
            csv_data,
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        
    except Exception as e:
        return jsonify({"error": f"Export failed: {str(e)}"}), 500


# ────────────────────────────────────────────────────────
# 5. DATABASE STATS (HELPER ENDPOINT)
# ────────────────────────────────────────────────────────

@app.route("/database-stats", methods=["GET"])
def database_stats():
    """
    Get database statistics and collection info.
    
    Returns:
        JSON with database metrics
    """
    try:
        total_members = members_collection.count_documents({})
        total_predictions = predictions_collection.count_documents({})
        
        # Risk breakdown
        risk_counts = {
            "high": predictions_collection.count_documents({"riskLevel": "high"}),
            "medium": predictions_collection.count_documents({"riskLevel": "medium"}),
            "low": predictions_collection.count_documents({"riskLevel": "low"})
        }
        
        # Get database size (approximate)
        db_stats = db.command("dbstats")
        
        return jsonify({
            "members_count": total_members,
            "predictions_count": total_predictions,
            "risk_breakdown": risk_counts,
            "database_size_mb": round(db_stats.get("dataSize", 0) / (1024 * 1024), 2),
            "collections": db.list_collection_names()
        }), 200
        
    except Exception as e:
        return jsonify({"error": f"Stats retrieval failed: {str(e)}"}), 500
    

    # ────────────────────────────────────────────────────────
# 1. SEND ALERT EMAIL
# ────────────────────────────────────────────────────────

@app.route("/send-alert/<email>", methods=["POST"])
def send_alert_email(email):
    """
    Send retention alert to member.
    For now, stores alert in database instead of actually sending email.
    In production, would integrate with SendGrid/AWS SES.
    """
    try:
        # Find member
        prediction = predictions_collection.find_one({"email": email})
        
        if not prediction:
            return jsonify({"error": "Member not found"}), 404
        
        # Create alert record
        alert = {
            "email": email,
            "name": prediction.get("name"),
            "subject": "We Miss You at the Gym!",
            "message": f"""Hi {prediction.get('name')},

We've noticed your attendance has been declining recently (from {prediction.get('week1', 0)} to {prediction.get('week4', 0)} days/week).

Current Status:
- Risk Level: {prediction.get('riskLevel', 'medium').upper()}
- Average Attendance: {prediction.get('attendance', 0)} days/week
- Member for: {prediction.get('membershipDurationDays', 0)} days

We'd love to help you get back on track! Let's schedule a quick chat about your fitness goals.

Best regards,
Your Gym Team""",
            "sentAt": datetime.utcnow(),
            "status": "sent"  # In production: "pending", "sent", "failed"
        }
        
        # Store in database
        db["alerts"].insert_one(alert)
        
        # Update prediction with alert flag
        predictions_collection.update_one(
            {"email": email},
            {"$set": {
                "lastAlertSent": datetime.utcnow(),
                "alertCount": prediction.get("alertCount", 0) + 1
            }}
        )
        
        return jsonify({
            "success": True,
            "message": f"Alert sent to {prediction.get('name')}",
            "alert": {
                "subject": alert["subject"],
                "preview": alert["message"][:100] + "...",
                "sentAt": alert["sentAt"].isoformat()
            }
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ────────────────────────────────────────────────────────
# 2. ADD NOTE TO MEMBER
# ────────────────────────────────────────────────────────

@app.route("/add-note/<email>", methods=["POST"])
def add_note_to_member(email):
    """
    Add a staff note to member's record.
    """
    try:
        data = request.get_json()
        note_text = data.get("note", "").strip()
        
        if not note_text:
            return jsonify({"error": "Note text is required"}), 400
        
        # Find member
        prediction = predictions_collection.find_one({"email": email})
        
        if not prediction:
            return jsonify({"error": "Member not found"}), 404
        
        # Create note object
        note = {
            "text": note_text,
            "addedBy": data.get("staffName", "Staff"),  # In production: get from auth
            "addedAt": datetime.utcnow(),
            "noteId": f"note_{datetime.utcnow().timestamp()}"
        }
        
        # Add note to member's record
        predictions_collection.update_one(
            {"email": email},
            {
                "$push": {"notes": note},
                "$set": {"lastNoteAt": datetime.utcnow()}
            }
        )
        
        return jsonify({
            "success": True,
            "message": "Note added successfully",
            "note": {
                "text": note["text"],
                "addedBy": note["addedBy"],
                "addedAt": note["addedAt"].isoformat()
            }
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ────────────────────────────────────────────────────────
# 3. GET NOTES FOR MEMBER
# ────────────────────────────────────────────────────────

@app.route("/get-notes/<email>", methods=["GET"])
def get_member_notes(email):
    """
    Retrieve all notes for a member.
    """
    try:
        prediction = predictions_collection.find_one({"email": email})
        
        if not prediction:
            return jsonify({"error": "Member not found"}), 404
        
        notes = prediction.get("notes", [])
        
        # Format notes for response
        formatted_notes = []
        for note in notes:
            formatted_notes.append({
                "text": note.get("text"),
                "addedBy": note.get("addedBy"),
                "addedAt": note.get("addedAt").isoformat() if isinstance(note.get("addedAt"), datetime) else note.get("addedAt")
            })
        
        return jsonify({
            "email": email,
            "name": prediction.get("name"),
            "notes": formatted_notes,
            "totalNotes": len(formatted_notes)
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ────────────────────────────────────────────────────────
# 4. GET ALERT HISTORY
# ────────────────────────────────────────────────────────

@app.route("/get-alerts/<email>", methods=["GET"])
def get_alert_history(email):
    """
    Get all alerts sent to a member.
    """
    try:
        alerts = list(db["alerts"].find({"email": email}).sort("sentAt", -1))
        
        formatted_alerts = []
        for alert in alerts:
            formatted_alerts.append({
                "subject": alert.get("subject"),
                "message": alert.get("message"),
                "sentAt": alert.get("sentAt").isoformat() if isinstance(alert.get("sentAt"), datetime) else alert.get("sentAt"),
                "status": alert.get("status")
            })
        
        return jsonify({
            "email": email,
            "alerts": formatted_alerts,
            "totalAlerts": len(formatted_alerts)
        }), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    # MODEL SWITCHING ENDPOINTS (Add these to app.py)
# ═══════════════════════════════════════════════════════════

@app.route("/api/model/current", methods=["GET"])
def get_current_model():
    """
    Get information about the currently active model.
    """
    try:
        # Load model config
        with open('model_config.json', 'r') as f:
            config = json.load(f)
        
        # Load metrics
        with open('model_metrics.pkl', 'rb') as f:
            metrics = pickle.load(f)
        
        active_model = config.get('active_model', 'lightgbm')
        model_metrics = metrics.get(active_model, {})
        
        # Model display names
        model_names = {
            'lightgbm': 'LightGBM',
            'random_forest': 'Random Forest'
        }
        
        return jsonify({
            "active_model": active_model,
            "display_name": model_names.get(active_model, active_model),
            "accuracy": model_metrics.get('accuracy', 0),
            "precision": model_metrics.get('precision', 0),
            "recall": model_metrics.get('recall', 0),
            "f1_score": model_metrics.get('f1_score', 0),
            "auc_roc": model_metrics.get('auc_roc', 0),
            "last_trained": config.get('last_trained', 'Unknown'),
            "status": "active"
        }), 200
        
    except Exception as e:
        return jsonify({
            "error": str(e),
            "active_model": "unknown",
            "status": "error"
        }), 500


@app.route("/api/model/available", methods=["GET"])
def get_available_models():
    """
    Get list of all available models with their performance metrics.
    """
    try:
        # Load config
        with open('model_config.json', 'r') as f:
            config = json.load(f)
        
        # Load metrics
        with open('model_metrics.pkl', 'rb') as f:
            metrics = pickle.load(f)
        
        active_model = config.get('active_model', 'lightgbm')
        
        # Check which models exist
        models = []
        
        model_info = {
            'lightgbm': {
                'id': 'lightgbm',
                'name': 'LightGBM',
                'description': 'Fast gradient boosting model (Primary)',
                'file': 'lightgbm_model.pkl',
                'speed': 'Very Fast',
                'recommended': True
            },
            'random_forest': {
                'id': 'random_forest',
                'name': 'Random Forest',
                'description': 'Ensemble decision tree model (Secondary)',
                'file': 'random_forest_model.pkl',
                'speed': 'Fast',
                'recommended': False
            }
        }
        
        for model_id, info in model_info.items():
            if os.path.exists(info['file']):
                model_metrics = metrics.get(model_id, {})
                models.append({
                    "id": info['id'],
                    "name": info['name'],
                    "description": info['description'],
                    "accuracy": round(model_metrics.get('accuracy', 0) * 100, 2),
                    "precision": round(model_metrics.get('precision', 0), 3),
                    "recall": round(model_metrics.get('recall', 0), 3),
                    "f1_score": round(model_metrics.get('f1_score', 0), 3),
                    "auc_roc": round(model_metrics.get('auc_roc', 0), 3),
                    "speed": info['speed'],
                    "recommended": info['recommended'],
                    "is_active": model_id == active_model,
                    "available": True
                })
        
        return jsonify({
            "models": models,
            "active_model": active_model,
            "total_models": len(models)
        }), 200
        
    except Exception as e:
        return jsonify({
            "error": str(e),
            "models": []
        }), 500


@app.route("/api/model/switch", methods=["POST"])
def switch_model():
    """
    Switch to a different model.
    
    Request body:
    {
        "model": "lightgbm" or "random_forest"
    }
    """
    try:
        data = request.get_json()
        new_model = data.get('model', '').lower()
        
        # Validate model
        valid_models = ['lightgbm', 'random_forest']
        if new_model not in valid_models:
            return jsonify({
                "error": f"Invalid model. Choose from: {', '.join(valid_models)}"
            }), 400
        
        # Check if model file exists
        model_files = {
            'lightgbm': 'lightgbm_model.pkl',
            'random_forest': 'random_forest_model.pkl'
        }
        
        model_file = model_files.get(new_model)
        if not os.path.exists(model_file):
            return jsonify({
                "error": f"Model file not found: {model_file}"
            }), 404
        
        # Load current config
        try:
            with open('model_config.json', 'r') as f:
                config = json.load(f)
        except FileNotFoundError:
            config = {
                'available_models': valid_models,
                'last_trained': datetime.utcnow().isoformat()
            }
        
        old_model = config.get('active_model', 'lightgbm')
        
        # Update config
        config['active_model'] = new_model
        config['last_switched'] = datetime.utcnow().isoformat()
        config['switch_history'] = config.get('switch_history', [])
        config['switch_history'].append({
            'from': old_model,
            'to': new_model,
            'timestamp': datetime.utcnow().isoformat()
        })
        
        # Save config
        with open('model_config.json', 'w') as f:
            json.dump(config, f, indent=2)
        
        # Reload model in prediction module
        from ml.predict import reload_model
        reload_model()
        
        # Get new model metrics
        with open('model_metrics.pkl', 'rb') as f:
            metrics = pickle.load(f)
        
        new_metrics = metrics.get(new_model, {})
        
        model_names = {
            'lightgbm': 'LightGBM',
            'random_forest': 'Random Forest'
        }
        
        return jsonify({
            "success": True,
            "message": f"Successfully switched to {model_names[new_model]}",
            "previous_model": old_model,
            "active_model": new_model,
            "display_name": model_names[new_model],
            "accuracy": round(new_metrics.get('accuracy', 0) * 100, 2),
            "f1_score": round(new_metrics.get('f1_score', 0), 3),
            "switched_at": config['last_switched']
        }), 200
        
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Model switch failed: {str(e)}"
        }), 500


@app.route("/api/model/compare", methods=["GET"])
def compare_models():
    """
    Compare performance of all available models.
    """
    try:
        with open('model_metrics.pkl', 'rb') as f:
            metrics = pickle.load(f)
        
        with open('model_config.json', 'r') as f:
            config = json.load(f)
        
        active_model = config.get('active_model', 'lightgbm')
        
        comparison = []
        
        model_names = {
            'lightgbm': 'LightGBM',
            'random_forest': 'Random Forest'
        }
        
        for model_id in ['lightgbm', 'random_forest']:
            model_metrics = metrics.get(model_id, {})
            if model_metrics:
                comparison.append({
                    "id": model_id,
                    "name": model_names[model_id],
                    "accuracy": round(model_metrics.get('accuracy', 0) * 100, 2),
                    "precision": round(model_metrics.get('precision', 0) * 100, 2),
                    "recall": round(model_metrics.get('recall', 0) * 100, 2),
                    "f1_score": round(model_metrics.get('f1_score', 0), 3),
                    "auc_roc": round(model_metrics.get('auc_roc', 0), 3),
                    "is_active": model_id == active_model
                })
        
        # Calculate winner
        if len(comparison) >= 2:
            lgb = next((m for m in comparison if m['id'] == 'lightgbm'), None)
            rf = next((m for m in comparison if m['id'] == 'random_forest'), None)
            
            if lgb and rf:
                winner = lgb if lgb['accuracy'] > rf['accuracy'] else rf
                improvement = abs(lgb['accuracy'] - rf['accuracy'])
            else:
                winner = None
                improvement = 0
        else:
            winner = None
            improvement = 0
        
        return jsonify({
            "comparison": comparison,
            "active_model": active_model,
            "winner": winner,
            "accuracy_improvement": round(improvement, 2) if improvement else 0
        }), 200
        
    except Exception as e:
        return jsonify({
            "error": str(e),
            "comparison": []
        }), 500
    
# ═══════════════════════════════════════════════════════════
# RE-PREDICT ALL MEMBERS (After Model Switch)
# ═══════════════════════════════════════════════════════════

@app.route("/api/repredict-all", methods=["POST"])
def repredict_all_members():
    """Re-run predictions for all members - NEPAL GYM VERSION."""
    try:
        members = list(members_collection.find())
        
        if not members:
            return jsonify({
                "success": False,
                "error": "No members found in database"
            }), 404
        
        try:
            with open('model_config.json', 'r') as f:
                config = json.load(f)
            active_model_name = config.get('active_model', 'unknown')
        except:
            active_model_name = 'unknown'
        
        updated_count = 0
        errors = []
        
        print(f"\n🔄 Re-predicting {len(members)} members using {active_model_name}...")
        
        for member in members:
            try:
                # Build member dict with safe defaults
                member_dict = {
                    'name': member.get('name'),
                    'email': member.get('email'),
                    'age': member.get('age'),
                    'attendance': member.get('attendance'),
                    'week1': member.get('week1', 0),
                    'week2': member.get('week2', 0),
                    'week3': member.get('week3', 0),
                    'week4': member.get('week4', 0),
                    'gender': member.get('gender', 'other'),
                    'gymStartDate': member.get('gymStartDate'),
                    'membershipDurationDays': member.get('membershipDurationDays', 30),
                    
                    # NEW NEPAL GYM FIELDS WITH SAFE DEFAULTS
                    'membership_type': member.get('membership_type') or 'basic',
                    'personal_training_sessions': int(member.get('personal_training_sessions') or 0),
                    'has_workout_partner': bool(member.get('has_workout_partner', False)),
                    'referral_source': member.get('referral_source') or 'walk_in',
                }
                
                # Get prediction
                prediction = predict_retention(member_dict)
                
                # Generate recommendations and risk factors
                prediction['recommendations'] = generate_recommendations({**member_dict, **prediction})
                prediction['riskFactors'] = get_risk_factors(member_dict)
                
                # Update prediction in database
                stored_prediction = upsert_prediction(member, prediction)
                updated_count += 1
                
                print(f"✅ {member.get('name')} - {prediction.get('riskLevel')} risk using {prediction.get('modelUsed', 'unknown')}")
                
            except Exception as e:
                error_msg = f"{member.get('email', 'unknown')}: {str(e)}"
                errors.append(error_msg)
                print(f"❌ {error_msg}")
                continue
        
        print(f"\n✅ Re-prediction complete: {updated_count}/{len(members)} updated")
        
        if errors:
            print(f"⚠️  {len(errors)} errors occurred")
        
        return jsonify({
            "success": True,
            "updated_count": updated_count,
            "total_members": len(members),
            "model_used": active_model_name,
            "errors": errors[:5] if errors else [],
            "has_more_errors": len(errors) > 5,
            "message": f"Successfully updated {updated_count} of {len(members)} predictions using {active_model_name}"
        }), 200
        
    except Exception as e:
        print(f"❌ Re-prediction failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "success": False,
            "error": f"Re-prediction failed: {str(e)}"
        }), 500
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=True)