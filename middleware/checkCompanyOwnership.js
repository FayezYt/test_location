const mongoose = require('mongoose');
const { errorCodes } = require('../utils/errorCodes');

const checkCompanyOwnership = (Model, companyField = 'companyId') => {
  return async (req, res, next) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          success: false,
          error: {
            code: errorCodes.INVALID_ID,
            message: 'Invalid resource ID'
          }
        });
      }

      const resource = await Model.findById(req.params.id);
      if (!resource) {
        return res.status(404).json({
          success: false,
          error: {
            code: errorCodes.RESOURCE_NOT_FOUND,
            message: 'Resource not found'
          }
        });
      }

      if (resource[companyField].toString() !== req.user.companyId.toString()) {
        return res.status(403).json({
          success: false,
          error: {
            code: errorCodes.COMPANY_MISMATCH,
            message: 'Company ownership required'
          }
        });
      }

      req.resource = resource;
      next();
    } catch (err) {
      res.status(500).json({
        success: false,
        error: {
          code: errorCodes.SERVER_ERROR,
          message: 'Ownership verification failed'
        }
      });
    }
  };
};

module.exports = checkCompanyOwnership;