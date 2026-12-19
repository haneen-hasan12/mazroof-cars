// Adapter for the «database» User DB - implements the required interface IUserDB
const { implement } = require('../../core/interface');
const { IUserDB } = require('./interfaces');
const { User, DemoCode, Session } = require('./models');

const toUser = (r) => r && new User({ id: r.id, phone: r.phone, username: r.username, role: r.role });

class UserDB {
  constructor(pool) { this.pool = pool; implement(this, IUserDB); }
  async saveUser(u) {
    const { rows } = await this.pool.query(
      'INSERT INTO users (phone, username, role) VALUES ($1, $2, $3) RETURNING *', [u.getPhone(), u.getUsername() || null, u.getRole()]);
    return toUser(rows[0]);
  }
  async findUserByPhone(phone) { const { rows } = await this.pool.query('SELECT * FROM users WHERE phone = $1', [phone]); return toUser(rows[0]); }
  async findUserById(id) { const { rows } = await this.pool.query('SELECT * FROM users WHERE id = $1', [id]); return toUser(rows[0]); }
  async findAdmin(username) {
    const { rows } = await this.pool.query('SELECT * FROM users WHERE username = $1', [username]);
    return rows[0] ? { user: toUser(rows[0]), passwordHash: rows[0].password_hash } : null;
  }
  async saveCode(c) {
    await this.pool.query(`INSERT INTO demo_codes (phone, code, attempts, created_at, locked_until) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (phone) DO UPDATE SET code = EXCLUDED.code, attempts = EXCLUDED.attempts, created_at = EXCLUDED.created_at, locked_until = EXCLUDED.locked_until`,
    [c.getPhone(), c.getCode(), c.getAttempts(), c.getCreatedAt(), c.getLockedUntil()]);
  }
  async findCode(phone) {
    const { rows } = await this.pool.query('SELECT * FROM demo_codes WHERE phone = $1', [phone]);
    const r = rows[0];
    return r && new DemoCode({ phone: r.phone, code: r.code, attempts: r.attempts, createdAt: r.created_at, lockedUntil: r.locked_until });
  }
  async saveSession(s) {
    await this.pool.query(`INSERT INTO sessions (token, user_id, last_active, return_vehicle_id) VALUES ($1,$2,$3,$4)
      ON CONFLICT (token) DO UPDATE SET last_active = EXCLUDED.last_active, return_vehicle_id = EXCLUDED.return_vehicle_id`,
    [s.getToken(), s.getUserId(), s.getLastActive(), s.getReturnVehicleId()]);
  }
  async findSession(token) {
    const { rows } = await this.pool.query('SELECT * FROM sessions WHERE token = $1', [token]);
    const r = rows[0];
    return r && new Session({ token: r.token, userId: r.user_id, lastActive: r.last_active, returnVehicleId: r.return_vehicle_id });
  }
  async deleteSession(token) { await this.pool.query('DELETE FROM sessions WHERE token = $1', [token]); }
}

module.exports = UserDB;
