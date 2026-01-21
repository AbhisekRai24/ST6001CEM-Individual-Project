"""
Test all backend endpoints to ensure they're working correctly.
Run this script to verify your backend is fully functional.

Usage: python test_endpoints.py
"""

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:5000"

def print_test(name, passed, details=""):
    """Print test result with color."""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status} - {name}")
    if details:
        print(f"   {details}")
    print()

def test_health_check():
    """Test /health endpoint."""
    try:
        response = requests.get(f"{BASE_URL}/health")
        passed = response.status_code == 200 and response.json().get("status") == "healthy"
        details = f"Status: {response.json().get('status')}"
        print_test("Health Check", passed, details)
        return passed
    except Exception as e:
        print_test("Health Check", False, f"Error: {e}")
        return False

def test_model_info():
    """Test /model-info endpoint."""
    try:
        response = requests.get(f"{BASE_URL}/model-info")
        data = response.json()
        passed = response.status_code == 200
        
        if data.get("status") == "active":
            details = f"Model: {data.get('model_type')}, Features: {data.get('total_features')}"
        else:
            details = f"Status: {data.get('status')} - {data.get('message')}"
        
        print_test("Model Info", passed, details)
        return passed
    except Exception as e:
        print_test("Model Info", False, f"Error: {e}")
        return False

def test_insights():
    """Test /insights endpoint."""
    try:
        response = requests.get(f"{BASE_URL}/insights")
        data = response.json()
        passed = response.status_code == 200
        details = f"Total members: {data.get('total_members', 0)}"
        print_test("Insights Endpoint", passed, details)
        return passed
    except Exception as e:
        print_test("Insights Endpoint", False, f"Error: {e}")
        return False

def test_retention():
    """Test /retention endpoint."""
    try:
        response = requests.get(f"{BASE_URL}/retention")
        data = response.json()
        passed = response.status_code == 200 and isinstance(data, list)
        details = f"Predictions returned: {len(data)}"
        print_test("Retention Endpoint", passed, details)
        return passed
    except Exception as e:
        print_test("Retention Endpoint", False, f"Error: {e}")
        return False

def test_stats():
    """Test /stats endpoint."""
    try:
        response = requests.get(f"{BASE_URL}/stats")
        data = response.json()
        passed = response.status_code == 200
        
        if data.get("total_members", 0) > 0:
            details = f"Avg attendance: {data.get('attendance', {}).get('average', 0)}"
        else:
            details = "No members in database"
        
        print_test("Statistics Endpoint", passed, details)
        return passed
    except Exception as e:
        print_test("Statistics Endpoint", False, f"Error: {e}")
        return False

def test_predict_single():
    """Test /predict endpoint with sample data."""
    try:
        sample_member = {
            "name": "Test User",
            "email": "test@example.com",
            "age": 25,
            "gender": "male",
            "gymStartDate": "01/01/2024",
            "week1": 5,
            "week2": 4,
            "week3": 5,
            "week4": 4
        }
        
        response = requests.post(
            f"{BASE_URL}/predict",
            json=sample_member,
            headers={"Content-Type": "application/json"}
        )
        
        data = response.json()
        passed = response.status_code == 200 and "retentionProbability" in data
        
        if passed:
            details = f"Retention: {data.get('retentionProbability', 0)*100:.0f}%, Risk: {data.get('riskLevel', 'N/A')}"
        else:
            details = f"Error: {data.get('error', 'Unknown error')}"
        
        print_test("Single Prediction", passed, details)
        return passed
    except Exception as e:
        print_test("Single Prediction", False, f"Error: {e}")
        return False

def test_csv_validation():
    """Test /validate-csv endpoint."""
    try:
        # Create a valid test CSV in memory
        import io
        csv_content = """name,email,age,gender,gymStartDate,week1,week2,week3,week4
Test User,test@test.com,25,male,01/01/2024,5,4,5,4"""
        
        files = {'file': ('test.csv', io.StringIO(csv_content), 'text/csv')}
        response = requests.post(f"{BASE_URL}/validate-csv", files=files)
        
        data = response.json()
        passed = response.status_code == 200 and data.get("valid") == True
        details = data.get("message", "Validation completed")
        
        print_test("CSV Validation", passed, details)
        return passed
    except Exception as e:
        print_test("CSV Validation", False, f"Error: {e}")
        return False

def run_all_tests():
    """Run all endpoint tests."""
    print("=" * 60)
    print("🧪 TESTING GYM RETENTION BACKEND ENDPOINTS")
    print("=" * 60)
    print(f"Target: {BASE_URL}")
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)
    print()
    
    tests = [
        ("Health Check", test_health_check),
        ("Model Info", test_model_info),
        ("Insights", test_insights),
        ("Retention", test_retention),
        ("Statistics", test_stats),
        ("Single Prediction", test_predict_single),
        ("CSV Validation", test_csv_validation),
    ]
    
    results = []
    for test_name, test_func in tests:
        results.append(test_func())
    
    print("=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    passed = sum(results)
    total = len(results)
    print(f"Passed: {passed}/{total}")
    print(f"Failed: {total - passed}/{total}")
    
    if passed == total:
        print("\n✅ ALL TESTS PASSED! Backend is fully functional.")
    else:
        print(f"\n⚠️ {total - passed} test(s) failed. Check errors above.")
    
    print("=" * 60)

if __name__ == "__main__":
    run_all_tests()