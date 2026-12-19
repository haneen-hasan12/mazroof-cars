// Manager classes of the User Access service (one per Level 2 component)
const crypto = require('crypto');
const { implement } = require('../../core/interface');
const { AppError } = require('../../core/http');
const { IAuthentication, ISession, IAccessControl } = require('./interfaces');
const { User, DemoCode, Session } = require('./models');
const { toLatin } = require('./rules');

const CODE_LIFETIME_MS = 5 * 60 * 1000;   // FR5.6
const LOCK_MS = 60 * 1000;                // FR5.7
const MAX_ATTEMPTS = 3;                   // FR5.7
const IDLE_MS = 30 * 60 * 1000;           // FR5.9, FR7.3

const hashPassword = (pw) => crypto.createHash('sha256').update(`mazroof:${pw}`).digest('hex');

// Sign-in manager: FR5.1-5.7, FR6 (implements IAuthentication)
class SignInManager {
  constructor({ userDB, session, rules }) {
    this.userDB = userDB;        // IUserDB
    this.session = session;      // ISessionController (another component's controller interface)
    this.rules = rules;          // List<IPhoneRule>
    implement(this, IAuthentication);
  }
  async sendCode(phone) {
    if (!this.rules.every((r) => r.check(phone))) {
      throw new AppError(400, 'أدخل رقم موبايل مصري صحيح من 11 رقم يبدأ بـ 01', 'INVALID_PHONE');
    }
    const p = toLatin(phone);
    const old = await this.userDB.findCode(p);
    if (old && old.getLockedUntil() && new Date(old.getLockedUntil()) > new Date()) {
      throw new AppError(429, 'تم إيقاف التحقق مؤقتاً، حاول مرة أخرى بعد دقيقة', 'LOCKED');
    }
    const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');   // FR5.5 demo one-time code
    await this.userDB.saveCode(new DemoCode({ phone: p, code }));
    return { phone: p, demoCode: code };
  }
  async verifyCode(phone, code) {
    const p = toLatin(phone);
    const saved = await this.userDB.findCode(p);
    if (!saved) throw new AppError(400, 'اطلب كود جديد أولاً', 'NO_CODE');
    if (saved.getLockedUntil() && new Date(saved.getLockedUntil()) > new Date()) {
      throw new AppError(429, 'تم إيقاف التحقق مؤقتاً، حاول مرة أخرى بعد دقيقة', 'LOCKED');
    }
    const fresh = Date.now() - new Date(saved.getCreatedAt()).getTime() < CODE_LIFETIME_MS;
    if (saved.getCode() !== toLatin(code) || !fresh) {
      const attempts = saved.getAttempts() + 1;
      const lockedUntil = attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MS) : null;
      await this.userDB.saveCode(new DemoCode({ phone: p, code: saved.getCode(), attempts: lockedUntil ? 0 : attempts,
        createdAt: saved.getCreatedAt(), lockedUntil }));
      if (lockedUntil) throw new AppError(429, '3 محاولات خاطئة: حاول مرة أخرى بعد دقيقة', 'LOCKED');
      throw new AppError(400, fresh ? 'الكود غير صحيح' : 'انتهت صلاحية الكود، اطلب كود جديد', fresh ? 'WRONG_CODE' : 'EXPIRED_CODE');
    }
    let user = await this.userDB.findUserByPhone(p);
    if (!user) user = await this.userDB.saveUser(new User({ phone: p, role: 'bidder' }));   // FR5.3
    await this.userDB.saveCode(new DemoCode({ phone: p, code: '----', attempts: 0, createdAt: new Date(0) }));
    const s = await this.session.createSession(user.getId());
    return { token: s.getToken(), user };
  }
  async signOut(token) { await this.session.endSession(token); }   // FR6.1
}

// Session manager: FR5.8-5.10, FR6.1 (implements ISession)
class SessionManager {
  constructor({ userDB }) { this.userDB = userDB; implement(this, ISession); }
  async createSession(userId) {
    const s = new Session({ token: crypto.randomBytes(24).toString('hex'), userId });
    await this.userDB.saveSession(s);
    return s;
  }
  async getSession(token) {
    if (!token) return null;
    const s = await this.userDB.findSession(token);
    if (!s) return null;
    if (Date.now() - new Date(s.getLastActive()).getTime() > IDLE_MS) { await this.userDB.deleteSession(token); return null; }
    const touched = new Session({ token, userId: s.getUserId(), returnVehicleId: s.getReturnVehicleId() });
    await this.userDB.saveSession(touched);
    return touched;
  }
  async isValid(token) { return Boolean(await this.getSession(token)); }
  async endSession(token) { if (token) await this.userDB.deleteSession(token); }
  async saveReturnTarget(token, vehicleId) {
    const s = await this.userDB.findSession(token);
    if (s) await this.userDB.saveSession(new Session({ token, userId: s.getUserId(), returnVehicleId: vehicleId }));
  }
  async takeReturnTarget(token) {
    const s = await this.userDB.findSession(token);
    if (!s || !s.getReturnVehicleId()) return null;
    await this.userDB.saveSession(new Session({ token, userId: s.getUserId(), returnVehicleId: null }));
    return s.getReturnVehicleId();
  }
}

// Access manager: FR7.1-7.4 (implements IAccessControl)
class AccessManager {
  constructor({ userDB, session }) { this.userDB = userDB; this.session = session; implement(this, IAccessControl); }
  async adminLogin(username, password) {
    const found = await this.userDB.findAdmin(String(username || '').trim());
    if (!found || found.user.getRole() !== 'admin' || found.passwordHash !== hashPassword(password)) {
      throw new AppError(401, 'اسم المستخدم أو كلمة المرور غير صحيحة', 'BAD_LOGIN');
    }
    const s = await this.session.createSession(found.user.getId());
    return { token: s.getToken(), user: found.user };
  }
  async isAdmin(token) {
    const s = await this.session.getSession(token);
    if (!s) return false;
    return (await this.getRole(s.getUserId())) === 'admin';
  }
  async getRole(userId) { const u = await this.userDB.findUserById(userId); return u ? u.getRole() : null; }
}

module.exports = { SignInManager, SessionManager, AccessManager, hashPassword };
