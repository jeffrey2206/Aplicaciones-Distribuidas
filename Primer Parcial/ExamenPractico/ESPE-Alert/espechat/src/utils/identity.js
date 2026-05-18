const cookie = require("cookie");

const USERNAME_COOKIE = "username";
const USERNAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u;

const normalizeUsername = (value = "") =>
  String(value).trim().replace(/\s+/g, " ");

const isRegisteredEmitter = (value) => {
  const username = normalizeUsername(value);
  return USERNAME_PATTERN.test(username);
};

const getEmitterFromCookies = (cookies = {}) => {
  const username = normalizeUsername(cookies[USERNAME_COOKIE]);
  return isRegisteredEmitter(username) ? username : null;
};

const getEmitterFromCookieHeader = (cookieHeader = "") => {
  try {
    return getEmitterFromCookies(cookie.parse(cookieHeader || ""));
  } catch (error) {
    return null;
  }
};

module.exports = {
  USERNAME_COOKIE,
  getEmitterFromCookieHeader,
  getEmitterFromCookies,
  isRegisteredEmitter,
  normalizeUsername,
};
