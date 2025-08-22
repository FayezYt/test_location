const mongoose = require('mongoose');
const { Schema, model, Types } = mongoose;

const dailyReportSchema = new Schema({
  companyId: { // taken from JWT TOKEN
    type: Types.ObjectId,
    ref: 'Company',
    required: true
  },
  repId: { type: Types.ObjectId, ref: 'User', required: true },
  date: { // taken from the server and i have a dayjs.js in the utils folder
    type: String,
    required: true
  },
  day: {
    type: String,
    enum: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    required: true
  },

  // الحالة العامة للتقرير
  status: {
    type: String,
    enum: ['submitted', 'excused', 'absent'],
    default: 'submitted'
  },

  // بيانات العذر في حال كان Excused
  excuse: {
    excuseType: {
      type: String,
      enum: ['medical', 'family', 'personal_off', 'other', 'transport', null],
      default: null
    },
    reason: {
      type: String,
      default: ''
    }
  },

  images: {
    type: [String], // روابط الصور من Cloudinary
    validate: [arrayLimit, '{PATH} exceeds the limit of 3']
  },
  notes: {
    type: String,
    default: ''
  },
  visits: [
    {
      customerId: {
        type: Types.ObjectId,
        ref: 'Customer',
        required: true
      },
      status: {
        type: String,
        enum: ['visited', 'not_visited'],
        default: 'not_visited',
        required: true
      },
      reason: {
        type: String
      },
      customerCode: {
        type: String,
        default: null
      },
      notes: {
        type: String,
        default: ''
      },
      duration: {
        type: Number
      },
      isExtra: {
        type: Boolean,
        default: false
      }
    }
  ],
  stats: {
    totalVisits: { type: Number, default: 0 },
    totalVisited: { type: Number, default: 0 },
    totalNotVisited: { type: Number, default: 0 },
    totalExtra: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

function arrayLimit(val) {
  return val.length <= 3;
}

module.exports = model('DailyReport', dailyReportSchema);
