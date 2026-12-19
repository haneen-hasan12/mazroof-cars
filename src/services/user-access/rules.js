// OCP: every phone check is its own class behind IPhoneRule (FR5.1, FR5.4).
// A new check = a new class; SignInManager is not edited.
const { implement } = require('../../core/interface');
const { IPhoneRule } = require('./interfaces');

const toLatin = (s) => String(s || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\s|-/g, '');

class DigitsRule { constructor() { this.allowArabic = true; implement(this, IPhoneRule); }
  check(phone) { return /^\d+$/.test(toLatin(phone)); } }
class LengthRule { constructor() { this.digits = 11; implement(this, IPhoneRule); }
  check(phone) { return toLatin(phone).length === this.digits; } }
class PrefixRule { constructor() { this.prefix = '01'; implement(this, IPhoneRule); }
  check(phone) { return toLatin(phone).startsWith(this.prefix); } }

module.exports = { DigitsRule, LengthRule, PrefixRule, toLatin };
