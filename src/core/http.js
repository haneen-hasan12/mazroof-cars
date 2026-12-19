// Shared HTTP helpers used by every controller.
class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || 'ERROR';
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message, code: err.code });
  // bad JSON in the body, or an id / number PostgreSQL cannot read: the request is wrong, not the server
  if (err.type === 'entity.parse.failed' || err.code === '22P02' || err.code === '22003') {
    return res.status(400).json({ error: 'طلب غير صحيح', code: 'BAD_REQUEST' });
  }
  console.error(err);
  res.status(500).json({ error: 'حدث خطأ غير متوقع، حاول مرة أخرى', code: 'SERVER_ERROR' });
}

module.exports = { AppError, wrap, errorHandler };
