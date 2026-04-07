#!/usr/bin/env python3
"""
Database seeder for ExpenseTracker.
Populates SQLite database with 50+ realistic sample expenses.
"""

import requests
import json
from datetime import datetime, timedelta
from typing import Dict, Any
import random

BASE_URL = "http://localhost:8000"
EXPENSES_ENDPOINT = f"{BASE_URL}/expenses"

# Sample data generators
def generate_seed_data():
    """Generate realistic expense records for the past 6 months."""

    expenses = []
    base_date = datetime(2025, 10, 1)  # Start from Oct 2025
    end_date = datetime(2026, 4, 5)    # Through Apr 2026

    # Grocery stores
    grocery_vendors = ["Whole Foods", "Trader Joe's", "Safeway", "Kroger", "Costco", "Walmart Supercenter"]
    grocery_amounts = [35.50, 67.89, 120.45, 42.30, 98.75, 55.60, 78.20, 45.00, 89.50, 65.00]

    # Restaurants
    restaurant_vendors = ["Olive Garden", "Chipotle", "The Cheesecake Factory", "Panera Bread",
                          "Chick-fil-A", "Red Lobster", "Thai Express", "Sushi Master", "Starbucks", "Pizza Hut"]
    restaurant_amounts = [15.50, 28.75, 65.00, 18.25, 22.50, 45.00, 35.80, 52.60, 8.50, 38.00]

    # Travel - Flights
    flight_vendors = ["Delta Airlines", "United Airlines", "American Airlines", "Southwest Airlines", "JetBlue"]
    flight_amounts = [250.00, 425.50, 575.00, 320.00, 680.00, 380.00, 295.00, 520.00]

    # Travel - Hotels
    hotel_vendors = ["Marriott", "Hilton", "Hyatt", "Holiday Inn", "Best Western", "Airbnb"]
    hotel_amounts = [125.00, 189.50, 245.00, 95.00, 160.00, 150.00, 220.00, 180.00]

    # Travel - Ground Transport
    transport_vendors = ["Uber", "Lyft", "Hertz Rental", "Avis Rental", "United Taxi", "Airport Parking"]
    transport_amounts = [15.50, 28.00, 65.00, 72.50, 18.00, 35.00, 55.00, 42.00]

    # Utilities
    utility_vendors = ["ComEd", "AT&T Mobile", "Water Company", "Internet Provider", "Gas Company"]
    utility_amounts = [65.00, 85.00, 125.00, 45.00, 95.00]

    # Shopping
    shopping_vendors = ["Target", "Amazon", "H&M", "Best Buy", "Nike Store", "Gap", "Nordstrom", "IKEA"]
    shopping_amounts = [25.50, 45.00, 89.75, 125.00, 67.50, 38.00, 156.00, 84.50, 52.00, 99.99]

    # Healthcare
    healthcare_vendors = ["CVS Pharmacy", "Walgreens", "Dr. Smith Medical", "Dental Associates",
                          "Vision Center", "Lab Tests Inc."]
    healthcare_amounts = [15.50, 32.00, 120.00, 85.00, 45.00, 95.00, 55.00, 125.00]

    # Entertainment
    entertainment_vendors = ["AMC Theaters", "Regal Cinema", "Concert Tickets", "Museum Entry",
                             "Six Flags", "Bowling Alley", "Basketball Game"]
    entertainment_amounts = [28.00, 32.50, 95.00, 18.00, 65.00, 35.00, 85.00, 42.00]

    # Subscriptions
    subscription_vendors = ["Netflix", "Disney+", "Spotify", "Adobe Creative Cloud",
                           "Gym Membership", "Apple iCloud", "Amazon Prime"]
    subscription_amounts = [15.99, 12.99, 14.99, 54.99, 49.99, 3.99, 139.00]

    people = ["Chiranjib", "Anurima", "Family"]

    # Counter for tracking entries per category and person
    category_count = {}
    person_count = {"Chiranjib": 0, "Anurima": 0, "Family": 0}

    # Generate Grocery expenses (recurring monthly)
    current_date = base_date
    while current_date <= end_date:
        for _ in range(random.randint(2, 4)):
            vendor = random.choice(grocery_vendors)
            amount = random.choice(grocery_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Groceries",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Groceries at {vendor}",
                "tax": round(amount * 0.08, 2),
                "tip": None
            }
            expenses.append(expense)
            category_count["Groceries"] = category_count.get("Groceries", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Restaurant expenses
    current_date = base_date
    while current_date <= end_date:
        if random.random() > 0.5:  # 50% chance per week
            vendor = random.choice(restaurant_vendors)
            amount = random.choice(restaurant_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Restaurant",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Dinner at {vendor}",
                "tax": round(amount * 0.08, 2),
                "tip": round(amount * 0.18, 2)
            }
            expenses.append(expense)
            category_count["Restaurant"] = category_count.get("Restaurant", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Travel - Flights (less frequent)
    flight_dates = [
        datetime(2025, 11, 15),
        datetime(2025, 12, 20),
        datetime(2026, 1, 10),
        datetime(2026, 3, 15),
    ]
    for flight_date in flight_dates:
        if flight_date <= end_date:
            vendor = random.choice(flight_vendors)
            amount = random.choice(flight_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": flight_date.strftime("%Y-%m-%d"),
                "expense_type": "Flight",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Flight on {vendor}",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Flight"] = category_count.get("Flight", 0) + 1
            person_count[expense_by] += 1

    # Generate Travel - Hotels (paired with flights)
    hotel_dates = [
        (datetime(2025, 11, 15), 2),  # 2 nights
        (datetime(2025, 12, 20), 3),  # 3 nights
        (datetime(2026, 1, 10), 2),
        (datetime(2026, 3, 15), 4),
    ]
    for hotel_date, nights in hotel_dates:
        if hotel_date <= end_date:
            vendor = random.choice(hotel_vendors)
            base_amount = random.choice(hotel_amounts)
            amount = base_amount * nights
            expense_by = random.choice(people)

            expense = {
                "date": hotel_date.strftime("%Y-%m-%d"),
                "expense_type": "Hotel",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"{nights} nights at {vendor}",
                "tax": round(amount * 0.12, 2),
                "tip": None
            }
            expenses.append(expense)
            category_count["Hotel"] = category_count.get("Hotel", 0) + 1
            person_count[expense_by] += 1

    # Generate Travel - Ground Transport
    current_date = base_date
    while current_date <= end_date:
        if random.random() > 0.7:  # 30% chance per week
            vendor = random.choice(transport_vendors)
            amount = random.choice(transport_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Transport",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Transport via {vendor}",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Transport"] = category_count.get("Transport", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Utilities (recurring monthly)
    current_date = base_date.replace(day=1)
    while current_date <= end_date:
        for vendor in ["ComEd", "AT&T Mobile", "Internet Provider"]:
            amount = random.choice(utility_amounts)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Utilities",
                "expense_by": "Chiranjib",  # Usually household expenses
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Monthly {vendor} bill",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Utilities"] = category_count.get("Utilities", 0) + 1
            person_count["Chiranjib"] += 1

        # Move to next month
        if current_date.month == 12:
            current_date = current_date.replace(year=current_date.year + 1, month=1)
        else:
            current_date = current_date.replace(month=current_date.month + 1)

    # Generate Shopping
    current_date = base_date
    while current_date <= end_date:
        if random.random() > 0.6:  # 40% chance per week
            vendor = random.choice(shopping_vendors)
            amount = random.choice(shopping_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Shopping",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Shopping at {vendor}",
                "tax": round(amount * 0.08, 2),
                "tip": None
            }
            expenses.append(expense)
            category_count["Shopping"] = category_count.get("Shopping", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Healthcare
    current_date = base_date
    while current_date <= end_date:
        if random.random() > 0.85:  # 15% chance per week
            vendor = random.choice(healthcare_vendors)
            amount = random.choice(healthcare_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Healthcare",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Healthcare at {vendor}",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Healthcare"] = category_count.get("Healthcare", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Entertainment
    current_date = base_date
    while current_date <= end_date:
        if random.random() > 0.75:  # 25% chance per week
            vendor = random.choice(entertainment_vendors)
            amount = random.choice(entertainment_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Entertainment",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Entertainment at {vendor}",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Entertainment"] = category_count.get("Entertainment", 0) + 1
            person_count[expense_by] += 1

        current_date += timedelta(days=7)

    # Generate Subscriptions (recurring monthly)
    current_date = base_date.replace(day=1)
    while current_date <= end_date:
        for vendor in ["Netflix", "Spotify", "Gym Membership", "Amazon Prime"]:
            amount = random.choice(subscription_amounts)
            expense_by = random.choice(people)

            expense = {
                "date": current_date.strftime("%Y-%m-%d"),
                "expense_type": "Subscriptions",
                "expense_by": expense_by,
                "amount": amount,
                "vendor": vendor,
                "expense_details": f"Monthly {vendor} subscription",
                "tax": 0,
                "tip": None
            }
            expenses.append(expense)
            category_count["Subscriptions"] = category_count.get("Subscriptions", 0) + 1
            person_count[expense_by] += 1

        # Move to next month
        if current_date.month == 12:
            current_date = current_date.replace(year=current_date.year + 1, month=1)
        else:
            current_date = current_date.replace(month=current_date.month + 1)

    return expenses, category_count, person_count


def seed_expenses(expenses: list) -> tuple:
    """
    Insert expense records via HTTP POST to the backend.

    Returns: (success_count, error_count)
    """
    success_count = 0
    error_count = 0

    print(f"Seeding {len(expenses)} expense records...")
    print("-" * 60)

    for i, expense in enumerate(expenses, 1):
        try:
            response = requests.post(
                EXPENSES_ENDPOINT,
                json=expense,
                timeout=5
            )

            if response.status_code in [200, 201]:
                success_count += 1
                if i % 10 == 0:
                    print(f"  Inserted {i}/{len(expenses)} records...")
            else:
                error_count += 1
                print(f"  ERROR on record {i}: Status {response.status_code}")
                print(f"    Response: {response.text}")

        except requests.exceptions.RequestException as e:
            error_count += 1
            print(f"  ERROR on record {i}: {str(e)}")

    print("-" * 60)
    return success_count, error_count


def verify_seed():
    """Verify the seeding was successful by checking the expenses endpoint."""
    try:
        response = requests.get(EXPENSES_ENDPOINT, timeout=5)
        if response.status_code == 200:
            data = response.json()
            return data.get("total", 0)
        return 0
    except:
        return -1


def main():
    print("\n" + "=" * 60)
    print("ExpenseTracker Database Seeder")
    print("=" * 60 + "\n")

    # Generate seed data
    print("Generating seed data...")
    expenses, category_count, person_count = generate_seed_data()
    print(f"Generated {len(expenses)} expense records\n")

    # Display breakdown before seeding
    print("Expected breakdown by category:")
    for category, count in sorted(category_count.items()):
        print(f"  {category}: {count}")

    print("\nExpected breakdown by person:")
    for person, count in sorted(person_count.items()):
        print(f"  {person}: {count}")

    print("\n")

    # Seed the database
    success_count, error_count = seed_expenses(expenses)

    print(f"\nSeeding Results:")
    print(f"  Successfully inserted: {success_count}")
    print(f"  Errors: {error_count}")

    # Verify the seeding
    total = verify_seed()
    if total >= 0:
        print(f"\nVerification:")
        print(f"  Total expenses in database: {total}")
    else:
        print("\nVerification: Could not connect to backend")

    print("\n" + "=" * 60 + "\n")


if __name__ == "__main__":
    main()
