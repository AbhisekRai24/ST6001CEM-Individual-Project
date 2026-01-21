"""Clear MongoDB database before uploading new data."""

from pymongo import MongoClient

# Connect to MongoDB
client = MongoClient("mongodb://localhost:27017/")
db = client["gym_retention"]

# Delete ALL members
result_members = db["members"].delete_many({})
print(f"✅ Deleted {result_members.deleted_count} members")

# Delete ALL predictions
result_predictions = db["predictions"].delete_many({})
print(f"✅ Deleted {result_predictions.deleted_count} predictions")

# Verify empty
count_members = db["members"].count_documents({})
count_predictions = db["predictions"].count_documents({})

print(f"\n📊 Remaining members: {count_members}")
print(f"📊 Remaining predictions: {count_predictions}")

if count_members == 0 and count_predictions == 0:
    print("\n✅ Database cleared successfully!")
else:
    print("\n⚠️ Warning: Database still has records")