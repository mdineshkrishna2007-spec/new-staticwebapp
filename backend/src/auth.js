const jwt = require("jsonwebtoken");
const { User } = require("./models");

function tokenFor(user) {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET must be configured.");
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

async function authenticate(req, _res, next) {
  try {
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return next(Object.assign(new Error("Please sign in to continue."), { status: 401 }));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return next(Object.assign(new Error("Account not found."), { status: 401 }));
    if (user.isDisabled) return next(Object.assign(new Error("This account has been disabled. Contact support for help."), { status: 403 }));
    req.user = user;
    next();
  } catch (error) {
    next(Object.assign(new Error("Your session is invalid or expired."), { status: 401 }));
  }
}

function allow(...roles) {
  return (req, _res, next) => roles.includes(req.user.role)
    ? next()
    : next(Object.assign(new Error("You do not have permission to do that."), { status: 403 }));
}

module.exports = { tokenFor, authenticate, allow };
