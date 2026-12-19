// OCP: scheduling rules behind IScheduleRule (FR13.4, FR13.5). A new rule = a new class.
const { implement } = require('../../core/interface');
const { IScheduleRule } = require('./interfaces');

class EndAfterStartRule {
  constructor() { this.minLength = 60 * 1000; implement(this, IScheduleRule); }
  check(a) { return a.getEndTime() - a.getStartTime() >= this.minLength ? null : 'وقت النهاية يجب أن يكون بعد وقت البداية'; }
}
class EndInFutureRule {
  constructor() { this.grace = 0; implement(this, IScheduleRule); }
  check(a, now) { return a.getEndTime().getTime() > now.getTime() + this.grace ? null : 'وقت النهاية لا يمكن أن يكون في الماضي'; }
}
class MinimumBidRule {
  constructor() { this.floor = 1; implement(this, IScheduleRule); }
  check(a) { return Number.isFinite(a.getMinimumBid()) && a.getMinimumBid() >= this.floor ? null : 'أقل مزايدة يجب أن تكون رقم أكبر من صفر'; }
}
class ValidDatesRule {
  constructor() { implement(this, IScheduleRule); }
  check(a) { return isNaN(a.getStartTime()) || isNaN(a.getEndTime()) ? 'أدخل تاريخ ووقت البداية والنهاية' : null; }
}

module.exports = { EndAfterStartRule, EndInFutureRule, MinimumBidRule, ValidDatesRule };
