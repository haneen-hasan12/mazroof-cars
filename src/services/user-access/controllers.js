// «controller» classes: they only take the HTTP request and pass it to their manager.
const { implement } = require('../../core/interface');
const { ISignInController, ISessionController, IAccessController } = require('./interfaces');

const tokenOf = (req) => (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || null;

class SignInController {
  constructor(auth) { this.auth = auth; implement(this, ISignInController); }   // - auth: IAuthentication
  async sendCode(req, res) { res.json(await this.auth.sendCode(req.body.phone)); }                       // POST
  async verifyCode(req, res) {                                                                            // POST
    const { token, user } = await this.auth.verifyCode(req.body.phone, req.body.code);
    res.json({ token, user: { id: user.getId(), phone: user.getPhone(), role: user.getRole() } });
  }
  async signOut(req, res) { await this.auth.signOut(tokenOf(req)); res.json({ ok: true }); }            // DELETE
}

// The session controller is used two ways: as an HTTP controller and, in-process,
// as ISessionController by the other managers (Sign-in, Access) and the other services.
class SessionController {
  constructor(session) { this.session = session; implement(this, ISessionController); }   // - session: ISession
  createSession(userId) { return this.session.createSession(userId); }
  getSession(token) { return this.session.getSession(token); }
  isValid(token) { return this.session.isValid(token); }
  endSession(token) { return this.session.endSession(token); }
  saveReturnTarget(token, vehicleId) { return this.session.saveReturnTarget(token, vehicleId); }
  takeReturnTarget(token) { return this.session.takeReturnTarget(token); }
}

class AccessController {
  constructor(access) { this.access = access; implement(this, IAccessController); }   // - access: IAccessControl
  adminLogin(username, password) { return this.access.adminLogin(username, password); }
  isAdmin(token) { return this.access.isAdmin(token); }
  getRole(userId) { return this.access.getRole(userId); }
}

module.exports = { SignInController, SessionController, AccessController, tokenOf };
