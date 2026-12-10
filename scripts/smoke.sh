#!/usr/bin/env bash
# Local API smoke checks. Requires the dev API on 127.0.0.1:4000 and seeded database.
set -u
BASE="http://127.0.0.1:4000/api"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

status() {
  curl -s -o "$TMP/body.json" -w '%{http_code}' "$@"
}

echo "health: $(status "$BASE/health")"
echo "public projects: $(status "$BASE/public/projects?limit=3")"
echo "public reviews: $(status "$BASE/public/reviews")"

CALC_STATUS=$(status -X POST "$BASE/public/calculations" -H 'Content-Type: application/json' -d '{
  "propertyType":"RESIDENTIAL","backupHours":8,"gridAvailable":true,"solarInterest":true,"budget":2500000,
  "appliances":[{"id":"fridge","name":"Refrigerator","quantity":1,"watts":150,"hours":24,"startupFactor":3,"simultaneous":true},
                {"id":"lights","name":"LED lights","quantity":10,"watts":9,"hours":6,"startupFactor":1,"simultaneous":true}]
}')
echo "calculator: $CALC_STATUS"
node -e 'const j=require(process.argv[1]); console.log("  inverter:", j.data.result.inverterKw+"kW", "battery:", j.data.result.batteryKwh+"kWh", "panels:", j.data.result.panelCount, "daily:", j.data.result.dailyEnergyKwh+"kWh")' "$TMP/body.json"

LOGIN_STATUS=$(status -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d '{"email":"admin@example.com","password":"ChangeMe123!"}')
echo "admin login: $LOGIN_STATUS"
ADMIN_TOKEN=$(node -e 'const j=require(process.argv[1]); process.stdout.write(j.data.accessToken)' "$TMP/body.json")
ADMIN_HEADER="Authorization: Bearer $ADMIN_TOKEN"

echo "admin me: $(status "$BASE/auth/me" -H "$ADMIN_HEADER")"
echo "admin dashboard: $(status "$BASE/admin/dashboard" -H "$ADMIN_HEADER")"
echo "admin enquiries: $(status "$BASE/admin/enquiries" -H "$ADMIN_HEADER")"
echo "admin quotations: $(status "$BASE/admin/quotations" -H "$ADMIN_HEADER")"
echo "admin projects: $(status "$BASE/admin/projects" -H "$ADMIN_HEADER")"
echo "admin customers: $(status "$BASE/admin/customers" -H "$ADMIN_HEADER")"
echo "admin payments: $(status "$BASE/admin/payments" -H "$ADMIN_HEADER")"
echo "admin invoices: $(status "$BASE/admin/invoices" -H "$ADMIN_HEADER")"
echo "admin notifications: $(status "$BASE/notifications" -H "$ADMIN_HEADER")"

CUSTOMER_STATUS=$(status -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d '{"email":"demo@drizzsolar.test","password":"Customer123!"}')
echo "customer login: $CUSTOMER_STATUS"
CUSTOMER_TOKEN=$(node -e 'const j=require(process.argv[1]); process.stdout.write(j.data.accessToken)' "$TMP/body.json")
CUSTOMER_HEADER="Authorization: Bearer $CUSTOMER_TOKEN"

echo "customer summary: $(status "$BASE/customer/summary" -H "$CUSTOMER_HEADER")"
echo "customer quotations: $(status "$BASE/customer/quotations" -H "$CUSTOMER_HEADER")"
echo "customer projects: $(status "$BASE/customer/projects" -H "$CUSTOMER_HEADER")"
echo "customer invoices: $(status "$BASE/customer/invoices" -H "$CUSTOMER_HEADER")"
echo "customer warranties: $(status "$BASE/customer/warranties" -H "$CUSTOMER_HEADER")"
echo "customer tickets: $(status "$BASE/customer/tickets" -H "$CUSTOMER_HEADER")"

ENQUIRY_STATUS=$(status -X POST "$BASE/public/enquiries" -H 'Content-Type: application/json' -d '{
  "name":"Smoke Test","email":"smoke@drizzsolar.test","phone":"08030000000","state":"Lagos","city":"Lekki",
  "address":"1 Test Close, Lekki, Lagos","propertyType":"RESIDENTIAL","energyRequirements":"Smoke test enquiry",
  "budget":1500000,"notes":"Temporary automated test record.","source":"WEBSITE"
}')
echo "enquiry create: $ENQUIRY_STATUS"
node -e 'const j=require(process.argv[1]); console.log("  reference:", j.data?.reference ?? j.message)' "$TMP/body.json"

echo "unauthorised admin: $(status "$BASE/admin/dashboard")"
