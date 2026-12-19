// User Access service (S2, Member 2) - interfaces of the Level 3 class diagram
const { defineInterface } = require('../../core/interface');

// controller interfaces (one per port)
const ISignInController = defineInterface('ISignInController', ['sendCode', 'verifyCode', 'signOut']);
const ISessionController = defineInterface('ISessionController',
  ['createSession', 'getSession', 'isValid', 'endSession', 'saveReturnTarget', 'takeReturnTarget']);
const IAccessController = defineInterface('IAccessController', ['adminLogin', 'isAdmin', 'getRole']);

// provided interfaces (balls)
const IAuthentication = defineInterface('IAuthentication', ['sendCode', 'verifyCode', 'signOut']);
const ISession = defineInterface('ISession',
  ['createSession', 'getSession', 'isValid', 'endSession', 'saveReturnTarget', 'takeReturnTarget']);
const IAccessControl = defineInterface('IAccessControl', ['adminLogin', 'isAdmin', 'getRole']);

// OCP: phone rules
const IPhoneRule = defineInterface('IPhoneRule', ['check']);

// required interface (socket) -> User DB
const IUserDB = defineInterface('IUserDB', ['saveUser', 'findUserByPhone', 'findUserById', 'findAdmin',
  'saveCode', 'findCode', 'saveSession', 'findSession', 'deleteSession']);

module.exports = { ISignInController, ISessionController, IAccessController, IAuthentication, ISession,
  IAccessControl, IPhoneRule, IUserDB };
