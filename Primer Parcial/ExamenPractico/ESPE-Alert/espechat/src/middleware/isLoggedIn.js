const {
  USERNAME_COOKIE,
  getEmitterFromCookies,
} = require("../utils/identity");

module.exports = (req, res, next) => {
  const emitter = getEmitterFromCookies(req.cookies);

  if (!emitter) {
    res.clearCookie(USERNAME_COOKIE, { path: "/" });
    return res.redirect("/register");
  }

  req.emitter = emitter;
  return next();
};
