from pymongo import MongoClient

client = MongoClient("mongodb://localhost:27017/")
db = client["gym_retention"]

# Delete ALL predictions
result = db["predictions"].delete_many({})
print(f"✅ Deleted {result.deleted_count} old predictions")

count = db["predictions"].count_documents({})
print(f"📊 Remaining predictions: {count}")

if count == 0:
    print("✅ Database cleared successfully!")
else:
    print("⚠️ Warning: Database still has records")