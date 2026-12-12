const VALID_ROLES = ['CLIENT', 'ADMIN'];

function parseUserRole(req, res, next) {
  const rawRole = req.header('x-user-role');
  if (!rawRole) {
    req.userRole = 'CLIENT';
    return next();
  }

  const normalized = String(rawRole).trim().toUpperCase();
  if (!VALID_ROLES.includes(normalized)) {
    return res.status(400).json({
      error: 'INVALID_ROLE',
      message: "Header 'x-user-role' must be either 'CLIENT' or 'ADMIN'.",
    });
  }

  req.userRole = normalized;
  return next();
}

module.exports = { parseUserRole, VALID_ROLES };
