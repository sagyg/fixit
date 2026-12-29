CONTRACT_NOTES = "Light bulbs, lost keys and blocked drains caused by use are the tenant's responsibility."

# (id, name, contract_notes)
APARTMENTS = [
    (1, "New apartment (no history)", ""),
    (2, "L1 – Apt A", ""),
    (3, "L2 – Apt", CONTRACT_NOTES),
    (4, "L3 – Apt A", CONTRACT_NOTES),
    (5, "L4 – Apt", ""),
    (6, "L5 – Apt A", ""),
]

# (apartment_id, received_at, tenant_message, category, outcome, cost_ils)
# The research table has no dates, so received_at values are made up.
INCIDENTS = [
    (2, "2026-01-14T08:20:00", "The boiler isn't heating. No hot water since yesterday.", "water_heater",
     "Tenant brought own technician, landlord paid unchecked", 1200),
    (2, "2026-04-20T18:05:00", "There's a leak.", "plumbing",
     "6 messages over 2 days to find it (under kitchen sink), pipe replaced", 350),
    (3, "2026-07-08T14:30:00", "The AC makes noise and doesn't cool.", "hvac",
     "Technician came without the part, fixed after 9 days", 650),
    (4, "2026-03-03T19:15:00", "The bathroom light bulb burned out. Can you send someone?", "electrical",
     "Landlord paid handyman; by contract bulbs are tenant's job", 180),
    (4, "2026-11-18T23:10:00", "Water is coming through the ceiling from the neighbor upstairs!! (23:10)",
     "leak_from_neighbor", "Seen 07:30, damage grew overnight", 2400),
    (4, "2026-06-10T12:00:00", "The washing machine tap is dripping.", "plumbing",
     "Photo came a day later, fixed in one visit", 250),
    (5, "2026-05-19T17:40:00", "The front door lock is stuck. I can't lock the door.", "locks",
     "No answer 5h, tenant called locksmith, high price", 950),
    (5, "2026-10-12T20:10:00", "The shower drain is blocked again.", "drain",
     "Hair blockage, 3rd time this year", 300),
    (6, "2026-05-06T13:25:00", "The oven doesn't work.", "appliance",
     "4 messages to clarify, needed model number, fixed after 8 days", 700),
    (6, "2026-12-02T09:45:00", "The boiler is leaking a little.", "water_heater",
     "Patched; same boiler patched twice before this year", 400),
    (3, "2026-09-15T16:50:00", "I lost my key.", "locks",
     "Landlord paid; by contract lost keys are tenant's job", 450),
    (2, "2026-08-25T11:00:00", "The intercom doesn't work.", "building",
     "Whole-building problem, committee fixed", 0),
    (6, "2026-10-17T15:30:00", "No electricity in half the apartment. (Saturday)", "electrical",
     "Landlord abroad, tenant brought electrician at weekend price", 1800),
    (4, "2026-02-09T10:30:00", "There is mold on the bedroom wall.", "mold_moisture",
     "5 messages over a week, painted, mold back in a month, water source never checked", 800),
    (5, "2026-08-04T07:55:00", "The toilet keeps running.", "plumbing",
     "No reply for a day, tenant's plumber, landlord paid", 600),
]
