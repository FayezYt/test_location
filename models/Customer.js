const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true
    },
    phone: {
      type: String,
      required: true,
    },
    email: {
      type: String,
    },
    city: {
      type: String,
      required: true,
    },
    address: {  // ✅ This stays as manual user input
      type: String,
      required: false,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    notes: {
      type: String,
    },
    rank: {
      type: String,
      enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D+', 'D', 'F'],
      default: 'C',
    },
    rankWeight: {
      type: Number,
      default: 5,
      select: false
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },
    managerName: {
      type: String,
    },
    isPublic: {
      type: Boolean,
      default: false,
      index: true
    },
    customer_code: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      minlength: 3,
      maxlength: 20,
      match: /^[A-Z0-9\-]+$/
    },

    // 🗺️ Location field (GPS only - separate from address)
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point'
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: undefined
      },
      lastUpdated: {
        type: Date,
        default: Date.now
      },
      method: {
        type: String,
        enum: ['manual', 'current_location'],
        default: 'manual'
      }
    }

  },
  { timestamps: true }
);
// 🗺️ Index for geo queries
customerSchema.index({ location: "2dsphere" });

module.exports = mongoose.model('Customer', customerSchema);
