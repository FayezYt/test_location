module.exports = [
  {
    name: 'customers',
    model: require('../models/Customer'),
    indexes: [
      { key: { companyId: 1 } },
      { key: { companyId: 1, fullName: 1 } },
      { key: { companyId: 1, city: 1 } },
      { key: { isActive: 1 } },
      { key: { companyId: 1, isActive: 1 } },
      { key: { companyId: 1, isActive: 1, city: 1 } }
    ]
  },
  {
    name: 'users',
    model: require('../models/User'),
    indexes: [
      { key: { username: 1 }, options: { unique: true } },
      { key: { companyId: 1 } },
      { key: { permissions: 1 } },
      { key: { lastSeenUpdate: 1 } }
    ]
  },
  {
    name: 'products',
    model: require('../models/Product'),
    indexes: [
      { key: { companyId: 1 } },
      { key: { companyId: 1, name: 1 } },
      { key: { companyId: 1, category: 1 } },
      { key: { companyId: 1, isActive: 1 } },
      { key: { companyId: 1, price: 1 } }
    ]
  },
  {
    name: 'companies',
    model: require('../models/Company'),
    indexes: [
      { key: { name: 1 }, options: { unique: true } }
    ]
  },
  {
    name: 'counters',
    model: require('../models/Counter'),
    indexes: [
      { key: { companyId: 1 }, options: { unique: true } }
    ]
  },
  {
    name: 'loginlogs',
    model: require('../models/LoginLog'),
    indexes: []
  },
  {
    name: 'visitPlans',
    model: require('../models/VisitPlan'),
    indexes: [
      { key: { repId: 1, companyId: 1, weekStartDate: 1 }, options: { unique: true } },
      { key: { companyId: 1 } },
      { key: { companyId: 1, repId: 1 } },
      { key: { repId: 1 } },
      { key: { repId: 1, companyId: 1 }, options: { unique: true } }
    ]
  },
  {
    name: 'dailyReports',
    model: require('../models/DailyReport'),
    indexes: [
      { key: { companyId: 1 } },
      { key: { companyId: 1, repId: 1 } },
      { key: { companyId: 1, date: 1 } },
      { key: { companyId: 1, repId: 1, date: 1 } }
    ]
  },
  {
    name: 'notifications',
    model: require('../models/Notification'),
    indexes: [
      { key: { userId: 1, actionType: 1, createdAt: -1 } }
    ]
  },
  {
    name: 'permissions',
    model: require('../models/Permission'),
    indexes: [
      { key: { name: 1 }, options: { unique: true } }
    ]
  },
  {
    name: 'samples',
    model: require('../models/Sample'),
    indexes: [
      { key: { reportId: 1 } },
      { key: { companyId: 1 } },
      { key: { takenBy: 1 } }
    ]
  },
  {
    name: 'feedbacks',
    model: require('../models/Feedback'),
    indexes: [
      {
        key: { _fts: 'text', _ftsx: 1 },
        options: {
          name: 'message_text_ratingComment_text_name_text_user.name_text'
        }
      }
    ]
  },
  {
    name: 'updates',
    model: require('../models/Update'),
    indexes: [
      { key: { version: 1 }, options: { unique: true } }
    ]
  },
  {
    name: 'subscriptions',
    model: require('../models/Subscription'),
    indexes: [
      { key: { companyId: 1, status: 1, startDate: 1, endDate: 1 } },
      { key: { companyId: 1, maxUsers: 1 } }
    ]
  }
];
