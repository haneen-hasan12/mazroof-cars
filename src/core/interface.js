// Small helper that makes the «interface» boxes of the class diagrams real in JavaScript.
// defineInterface('ISearch', ['listVehicles', ...]) describes the methods;
// implement(object, ISearch, ...) checks at start-up that the object really has them.
function defineInterface(name, methods) {
  return Object.freeze({ name, methods: Object.freeze([...methods]) });
}

function implement(obj, ...interfaces) {
  for (const iface of interfaces) {
    for (const m of iface.methods) {
      if (typeof obj[m] !== 'function') {
        throw new Error(`${obj.constructor.name} does not implement ${iface.name}.${m}()`);
      }
    }
  }
  obj.__implements = interfaces.map((i) => i.name);
  return obj;
}

module.exports = { defineInterface, implement };
