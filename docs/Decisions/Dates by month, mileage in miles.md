---
tags: [decision, ux]
---

# Dates by month, mileage in miles

**Dates:** the form asks for a **month and year** ("Mar 2016 – Aug 2021"). People rarely remember
the exact day they bought a car. The database stores a normal `date` (the 1st of that month),
so precision could be added later without changing the column. The form uses two `<select>`s
rather than `<input type="month">`, which Safari and Firefox on desktop don't support.

**Mileage:** stored as whole **miles** (`integer`). Both readings are optional, because not
everyone knows them. If you add kilometre users later, store a unit preference on `profiles` and
convert when displaying; the stored data stays in one unit, which keeps averages simple.
