const User = require('../models/User');
const { errorCodes } = require('../utils/errorCodes');

const authorizePermissions = (...requiredPermissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: {
            code: errorCodes.UNAUTHORIZED,
            message: 'Authentication required'
          }
        });
      }

      const user = await User.findById(req.user.userId);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: {
            code: errorCodes.USER_NOT_FOUND,
            message: 'User not found'
          }
        });
      }

      if (req.user.role === 'admin') {
        return next();
      }

      const hasPermission = requiredPermissions.every(perm => 
        user.permissions.includes(perm)
      );

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: {
            code: errorCodes.INSUFFICIENT_PERMISSIONS,
            message: 'Insufficient permissions',
            requiredPermissions
          }
        });
      }

      next();
    } catch (err) {
      res.status(500).json({
        success: false,
        error: {
          code: errorCodes.SERVER_ERROR,
          message: 'Permission check failed'
        }
      });
    }
  };
};

module.exports = authorizePermissions;