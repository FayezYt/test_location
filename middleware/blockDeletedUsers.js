const { errorCodes } = require('../utils/errorCodes');

const blockDeletedUsers = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: {
        code: errorCodes.UNAUTHORIZED,
        message: 'Authentication required'
      }
    });
  }

  if (req.user.deleted) {
    return res.status(403).json({
      success: false,
      error: {
        code: errorCodes.ACCOUNT_DELETED,
        message: 'Your account has been deleted'
      }
    });
  }

  next();
};

module.exports = blockDeletedUsers;