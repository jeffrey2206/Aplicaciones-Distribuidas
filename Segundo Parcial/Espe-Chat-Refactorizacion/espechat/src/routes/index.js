/**
 * Routes (Refactorizado)
 * Define las rutas de la aplicación
 */

const express = require("express");
const router = express.Router();
const path = require("path");
const cookieParser = require("cookie-parser");
const isLoggedIn = require("../middleware/isLoggedIn");
const authService = require("../services/authService");
const Logger = require("../config/logger");
const CONSTANTS = require("../config/constants");

const views = path.join(__dirname, "/../views");
const logger = new Logger('Routes');

/**
 * GET /
 * Página principal del chat
 * Requiere estar autenticado
 */
router.get("/", isLoggedIn, (req, res) => {
  try {
    res.sendFile(views + "/index.html");
  } catch (error) {
    logger.error('Error serving index', error);
    res.status(500).send('Internal server error');
  }
});

/**
 * GET /register
 * Página de registro/login
 */
router.get("/register", (req, res) => {
  try {
    res.sendFile(views + "/register.html");
  } catch (error) {
    logger.error('Error serving register', error);
    res.status(500).send('Internal server error');
  }
});

/**
 * POST /api/auth/register
 * Autentica un usuario y crea sesión
 */
router.post("/api/auth/register", async (req, res) => {
  try {
    const { username } = req.body;

    const auth = await authService.authenticateUser(username);

    // Guardar sesión en cookie
    res.cookie(CONSTANTS.SESSION_COOKIE_NAME, auth.sessionId, {
      httpOnly: true,
      maxAge: CONSTANTS.SESSION_TIMEOUT,
      secure: process.env.NODE_ENV === 'production',
    });

    // También guardar username para compatibilidad con frontend
    res.cookie(CONSTANTS.AUTH_COOKIE_NAME, auth.username, {
      maxAge: CONSTANTS.SESSION_TIMEOUT,
    });

    logger.info('User registered', {
      username: auth.username,
    });

    res.json({
      success: true,
      sessionId: auth.sessionId,
      username: auth.username,
    });

  } catch (error) {
    logger.error('Error in registration', error);

    res.status(400).json({
      success: false,
      error: error.message || error.code || 'Registration failed',
    });
  }
});

/**
 * POST /api/auth/logout
 * Cierra la sesión del usuario
 */
router.post("/api/auth/logout", (req, res) => {
  try {
    const sessionId = req.cookies[CONSTANTS.SESSION_COOKIE_NAME];

    if (sessionId) {
      authService.logout(sessionId).catch(error => {
        logger.error('Error during logout', error);
      });
    }

    res.clearCookie(CONSTANTS.SESSION_COOKIE_NAME);
    res.clearCookie(CONSTANTS.AUTH_COOKIE_NAME);

    res.json({ success: true });

  } catch (error) {
    logger.error('Error in logout', error);
    res.status(500).json({ success: false, error: 'Logout failed' });
  }
});

/**
 * GET /api/health
 * Health check de la aplicación
 */
router.get("/api/health", (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;

