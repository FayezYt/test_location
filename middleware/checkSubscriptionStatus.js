const Subscription = require('../models/Subscription');
const { now, parseWithTZ } = require('../utils/dayjs');
const { errorCodes } = require('../utils/errorCodes');

const checkSubscriptionStatus = async (req, res, next) => {
  try {
    const companyId = req.user?.companyId || req.params.companyId || req.body.companyId;

    if (!companyId) {
      return res.status(400).json({
        success: false,
        error: {
          code: errorCodes.VALIDATION_ERROR,
          message: "Company ID is required"
        }
      });
    }

    const currentDate = now().toDate();
    const subscription = await Subscription.findOne({
      companyId,
      status: 'active',
      startDate: { $lte: currentDate },
      endDate: { $gte: currentDate }
    }).sort({ createdAt: -1 });

    if (!subscription) {
      const expiredSub = await Subscription.findOne({ companyId })
        .sort({ endDate: -1 });

      if (expiredSub) {
        const expiredDate = parseWithTZ(expiredSub.endDate).format('YYYY-MM-DD');
        
        return res.status(403).json({
          success: false,
          error: {
            code: 'SUBSCRIPTION_EXPIRED',
            message: `Your subscription expired on ${expiredDate}`,
            action: "UPGRADE_REQUIRED"
          }
        });
      }

      return res.status(403).json({
        success: false,
        error: {
          code: 'NO_SUBSCRIPTION',
          message: "No subscription found",
          action: "SUBSCRIBE_NOW"
        }
      });
    }

    subscription.startDate = parseWithTZ(subscription.startDate);
    subscription.endDate = parseWithTZ(subscription.endDate);
    
    req.subscription = subscription;
    next();
  } catch (error) {
    console.error("Subscription check error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: errorCodes.SERVER_ERROR,
        message: "Failed to verify subscription status"
      }
    });
  }
};

module.exports = checkSubscriptionStatus;