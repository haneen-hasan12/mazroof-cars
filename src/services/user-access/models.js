// «model» classes: data only, read through getters (IUser, IDemoCode, IUserSession)
class User {
  constructor({ id, phone, username, role }) { Object.assign(this, { id, phone, username, role }); }
  getId() { return this.id; }
  getPhone() { return this.phone; }
  getUsername() { return this.username; }
  getRole() { return this.role; }
}

class DemoCode {
  constructor({ phone, code, attempts = 0, createdAt = new Date(), lockedUntil = null }) {
    Object.assign(this, { phone, code, attempts, createdAt, lockedUntil });
  }
  getPhone() { return this.phone; }
  getCode() { return this.code; }
  getAttempts() { return this.attempts; }
  getCreatedAt() { return this.createdAt; }
  getLockedUntil() { return this.lockedUntil; }
}

class Session {
  constructor({ token, userId, lastActive = new Date(), returnVehicleId = null }) {
    Object.assign(this, { token, userId, lastActive, returnVehicleId });
  }
  getToken() { return this.token; }
  getUserId() { return this.userId; }
  getLastActive() { return this.lastActive; }
  getReturnVehicleId() { return this.returnVehicleId; }
}

module.exports = { User, DemoCode, Session };
