const { errorCodes } = require('../utils/errorCodes');

const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: errorCodes.UNAUTHORIZED,
          message: 'Authentication required'
        }
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: errorCodes.ROLE_REQUIRED,
          message: `Role required: ${allowedRoles.join(', ')}`,
          allowedRoles
        }
      });
    }

    next();
  };
};

module.exports = authorizeRoles;