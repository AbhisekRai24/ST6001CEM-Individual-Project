"""
Generate Nepal Gym Training Dataset for Early Churn Prediction
==============================================================

• 250+ realistic Nepali gym members
• Unique Nepali names
• Realistic Gmail emails
• Age always 18+
• Month-1 behaviour → predict churn in Month-2

Usage:
    python generate_nepal_training_data.py
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta

np.random.seed(42)

n_samples = 250

print("🇳🇵 Generating Nepal Gym Early-Churn Training Dataset...")
print(f"Target: {n_samples} members")

# --------------------------------------------------
# Large Nepali Name Pools (High Uniqueness)
# --------------------------------------------------

male_names = [
    'Aashish','Amit','Anil','Arjun','Ashok','Bikash','Binod','Bishal','Bishnu','Chandra',
    'Deepak','Dinesh','Dipendra','Gagan','Gopal','Hari','Hemanta','Ishan','Jeevan','Kiran',
    'Krishna','Madan','Manish','Mukesh','Narayan','Naveen','Niraj','Nischal','Pawan','Prabin',
    'Prakash','Prashant','Prem','Rajesh','Ramesh','Roshan','Rupesh','Sagar','Sanjay','Santosh',
    'Siddhant','Suman','Sunil','Suraj','Suresh','Umesh','Yogesh','Bipin','Bibek','Anup',
    'Rijan','Ritesh','Suman','Nabin','Sandip','Suman','Tilak','Tek','Tika','Rudra'
]

female_names = [
    'Aanchal','Aarati','Anita','Anju','Archana','Asmita','Babita','Bhawana','Bina','Deepa',
    'Ganga','Geeta','Gita','Indira','Jamuna','Jyoti','Kabita','Kalpana','Kamala','Karuna',
    'Kavita','Kiran','Laxmi','Manju','Meena','Mina','Muna','Nabina','Nirmala','Pabitra',
    'Pratima','Puja','Radha','Rashmi','Rekha','Rina','Rita','Sabina','Samjhana','Sarita',
    'Sharmila','Shila','Shristi','Sita','Sunita','Sushila','Sweta','Tripti','Urmila','Yamuna',
    'Sangita','Anjana','Binita','Chandani','Dipika','Elina','Karishma','Monika','Neha','Nisha'
]

surnames = [
    'Acharya','Adhikari','Ale','Basnet','Bhandari','Bhattarai','Bohara','Budhathoki','Chaulagain',
    'Dahal','Ghimire','Gurung','Karki','KC','Khadka','Koirala','Lama','Limbu','Magar','Nepal',
    'Ojha','Pandey','Paudel','Pokharel','Rai','Regmi','Sharma','Shrestha','Subedi','Tamang',
    'Thapa','Upreti','Gautam','Joshi','Bista','Rawat','Maharjan','Shakya','Tuladhar','Pradhan'
]

# --------------------------------------------------
# Data Generation
# --------------------------------------------------

data = []

used_names = set()

for i in range(n_samples):

    # Gender
    gender = np.random.choice(['male', 'female'], p=[0.55, 0.45])

    if gender == 'male':
        first_name = np.random.choice(male_names)
    else:
        first_name = np.random.choice(female_names)

    surname = np.random.choice(surnames)
    name = f"{first_name} {surname}"

    # Ensure name uniqueness
    while name in used_names:
        surname = np.random.choice(surnames)
        name = f"{first_name} {surname}"

    used_names.add(name)

    email = f"{first_name.lower()}{surname.lower()}{i+1:03d}@gmail.com"

    # Age (always 18+)
    age = int(np.random.choice([
        np.random.randint(18, 25),
        np.random.randint(25, 35),
        np.random.randint(35, 50),
        np.random.randint(50, 60)
    ], p=[0.40, 0.35, 0.20, 0.05]))

    # Membership duration
    membership_days = int(np.random.choice([
        np.random.randint(30, 60),
        np.random.randint(61, 120),
        np.random.randint(121, 240)
    ], p=[0.30, 0.40, 0.30]))

    gym_start_date = (datetime.now() - timedelta(days=membership_days)).strftime('%d/%m/%Y')

    # Membership type
    if age > 35:
        membership_type = np.random.choice(['basic', 'premium', 'annual'], p=[0.40, 0.35, 0.25])
    else:
        membership_type = np.random.choice(['basic', 'premium', 'annual'], p=[0.60, 0.30, 0.10])

    # Personal training sessions
    if membership_type == 'annual':
        pt_sessions = int(np.random.choice([0, 2, 4, 6, 8], p=[0.10, 0.20, 0.30, 0.25, 0.15]))
    elif membership_type == 'premium':
        pt_sessions = int(np.random.choice([0, 1, 2, 3, 4], p=[0.20, 0.25, 0.30, 0.15, 0.10]))
    else:
        pt_sessions = int(np.random.choice([0, 1, 2], p=[0.70, 0.20, 0.10]))

    has_partner = np.random.choice(['yes', 'no'], p=[0.45, 0.55])

    referral = np.random.choice(
        ['friend', 'existing_member', 'social_media', 'walk_in', 'online_ad'],
        p=[0.25, 0.20, 0.20, 0.20, 0.15]
    )

    # Base attendance
    base_attendance = 3.0
    if pt_sessions >= 3:
        base_attendance += 1.5
    if has_partner == 'yes':
        base_attendance += 1.0
    if membership_type == 'annual':
        base_attendance += 0.5
    if referral in ['friend', 'existing_member']:
        base_attendance += 0.5

    base_attendance = min(6.5, base_attendance)

    # Month 1 behaviour
    week1 = max(0, min(7, int(base_attendance + np.random.normal(0, 1.2))))
    week2 = max(0, min(7, int(week1 + np.random.normal(0, 1.0))))
    week3 = max(0, min(7, int(week2 + np.random.normal(0, 1.0))))
    week4 = max(0, min(7, int(week3 + np.random.normal(0, 1.0))))

    # Decide future churn
    churn_probability = 0.35 if (week1 + week2 + week3 + week4) < 10 else 0.18
    will_churn = np.random.random() < churn_probability

    # Month 2 behaviour
    if will_churn:
        week5 = max(0, week4 - np.random.randint(2, 4))
        week6 = max(0, week5 - np.random.randint(1, 3))
        week7 = max(0, week6 - np.random.randint(0, 2))
        week8 = max(0, week7 - np.random.randint(0, 2))
    else:
        week5 = max(0, min(7, int(week4 + np.random.normal(0, 1.0))))
        week6 = max(0, min(7, int(week5 + np.random.normal(0, 1.0))))
        week7 = max(0, min(7, int(week6 + np.random.normal(0, 1.0))))
        week8 = max(0, min(7, int(week7 + np.random.normal(0, 1.0))))

    churned = 1 if (week5 + week6 + week7 + week8) < 3 else 0

    data.append({
        'name': name,
        'email': email,
        'age': age,
        'gender': gender,
        'gymStartDate': gym_start_date,
        'membershipDurationDays': membership_days,
        'membership_type': membership_type,
        'personal_training_sessions': pt_sessions,
        'has_workout_partner': has_partner,
        'referral_source': referral,
        'week1': week1,
        'week2': week2,
        'week3': week3,
        'week4': week4,
        'week5': week5,
        'week6': week6,
        'week7': week7,
        'week8': week8,
        'churned': churned
    })

df = pd.DataFrame(data)

print(f"\n✅ Generated {len(df)} members")
print(f"📊 Churn rate: {df['churned'].mean()*100:.1f}%")

df.to_csv("gym_training_data.csv", index=False)
print("\n💾 Saved: gym_training_data.csv")
print("\n🚀 Next: python train_model.py")
