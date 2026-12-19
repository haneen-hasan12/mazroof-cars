// OCP: each filter is its own class behind IVehicleFilter (FR1.6-1.9). A new filter = a new class.
const { implement } = require('../../core/interface');
const { IVehicleFilter } = require('./interfaces');

class YearFilter { constructor(year) { this.year = Number(year); implement(this, IVehicleFilter); }
  matches(v) { return v.getYear() === this.year; } }
class StatusFilter { constructor(status) { this.status = status; implement(this, IVehicleFilter); }
  matches(v, status) { return status === this.status; } }
class DamageFilter { constructor(damageType) { this.damageType = damageType; implement(this, IVehicleFilter); }
  matches(v) { return v.getDamageType() === this.damageType; } }
class RunningFilter { constructor(running) { this.running = running === true || running === 'true'; implement(this, IVehicleFilter); }
  matches(v) { return v.isRunning() === this.running; } }

// builds the list of chosen filters from the query string
function filtersFrom(q) {
  const f = [];
  if (q.year) f.push(new YearFilter(q.year));
  if (q.status) f.push(new StatusFilter(q.status));
  if (q.damageType) f.push(new DamageFilter(q.damageType));
  if (q.running === 'true' || q.running === 'false') f.push(new RunningFilter(q.running));
  return f;
}
module.exports = { YearFilter, StatusFilter, DamageFilter, RunningFilter, filtersFrom };
