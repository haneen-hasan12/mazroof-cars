# S1 Vehicle Catalog

Shows the cars to every visitor, searches and filters them, and keeps the inventory that the admin edits.

| Component (manager) | Interface | What it does |
|---|---|---|
| `SearchManager` | `ISearch` | lists published cars, searches by name or model, applies the filters |
| `DetailsManager` | `IVehicleDetails` | one car with its minimum bid and closing time; drafts are hidden from visitors |
| `InventoryManager` | `IVehicleInventory` | add, edit, delete and publish a car (used by the Admin Dashboard) |

**Needs:** `IAuction` (S4) for status and time left, `IBidQuery` (S3) to know if a car has bids. **Table:** `vehicles`.

## Routes

| Method | Path | Result |
|---|---|---|
| GET | `/api/vehicles` | all published cars |
| GET | `/api/vehicles/search?name=&year=&status=&damageType=&running=` | search with the 4 filters |
| GET | `/api/vehicles/:id` | details of one car |
| GET | `/api/vehicles/:id/time-left`, `/status`, `/minimum-bid`, `/closing-time` | one value |

## Rules to show in the demo

- A draft returns 404 to visitors.
- Each filter is its own class in `filters.js`; a new filter is a new class and `SearchManager` does not change (open/closed principle).
- Publishing needs a name, model, year, mileage, damage type and at least 3 photos.
- A car that has bids cannot be deleted.
