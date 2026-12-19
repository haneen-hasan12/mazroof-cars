// User Access service (S2) - wiring + routes. Ports: pAuth, pSession, pAccess.
const express = require('express');
const { wrap, AppError } = require('../../core/http');
const UserDB = require('./db');
const { DigitsRule, LengthRule, PrefixRule } = require('./rules');
const { SignInManager, SessionManager, AccessManager } = require('./managers');
const { SignInController, SessionController, AccessController, tokenOf } = require('./controllers');

function createUserAccess(pool) {
  const userDB = new UserDB(pool);
  const sessionController = new SessionController(new SessionManager({ userDB }));
  const signInController = new SignInController(new SignInManager({
    userDB, session: sessionController, rules: [new DigitsRule(), new LengthRule(), new PrefixRule()] }));
  const accessController = new AccessController(new AccessManager({ userDB, session: sessionController }));

  // middleware used by every service: who is calling?
  const currentUser = wrap(async (req, res, next) => {
    req.token = tokenOf(req);
    const s = await sessionController.getSession(req.token);
    req.userId = s ? s.getUserId() : null;
    req.role = s ? await accessController.getRole(req.userId) : null;
    next();
  });
  const requireBidder = (req, res, next) => (req.userId ? next() : next(new AppError(401, 'سجّل الدخول أولاً', 'SIGN_IN')));
  const requireAdmin = (req, res, next) => (req.role === 'admin' ? next() : next(new AppError(403, 'هذه الصفحة للمسؤول فقط', 'ADMIN_ONLY')));

  const router = express.Router();
  router.post('/auth/send-code', wrap((q, s) => signInController.sendCode(q, s)));
  router.post('/auth/verify-code', wrap((q, s) => signInController.verifyCode(q, s)));
  router.delete('/auth/sign-out', wrap((q, s) => signInController.signOut(q, s)));
  router.get('/session', currentUser, wrap(async (req, res) => {
    if (!req.userId) return res.json({ signedIn: false });
    const u = await userDB.findUserById(req.userId);
    res.json({ signedIn: true, user: { id: u.getId(), phone: u.getPhone(), username: u.getUsername(), role: u.getRole() } });
  }));
  router.put('/session/return-target', currentUser, requireBidder, wrap(async (req, res) => {
    await sessionController.saveReturnTarget(req.token, req.body.vehicleId); res.json({ ok: true });
  }));
  router.get('/session/return-target', currentUser, requireBidder, wrap(async (req, res) => {
    res.json({ vehicleId: await sessionController.takeReturnTarget(req.token) });
  }));

  return { router, sessionController, accessController, currentUser, requireBidder, requireAdmin };
}

module.exports = createUserAccess;
