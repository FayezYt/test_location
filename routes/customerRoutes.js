const express = require('express');
const router = express.Router();

// 🛡️ لازم تستورد الـ middleware لحماية الرّاوتر
const protect = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/authorizeRoles');
const checkCompanyOwnership = require('../middleware/checkCompanyOwnership');
const blockDeletedUsers = require('../middleware/blockDeletedUsers');
const checkSubscriptionStatus = require('../middleware/checkSubscriptionStatus');
const checkPermission = require('../middleware/checkPermission');

const {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer,
  getCustomerStats,
  getCustomerAssignments,
  // 🔥 Location functions - add these to your customerController exports
  getCustomerLocation,
  setCustomerLocation,
  setCurrentLocation,
  removeCustomerLocation
} = require('../controllers/customerController');
const Customer = require('../models/Customer');

router.use(protect, blockDeletedUsers, checkSubscriptionStatus); // 🔥 تعمل لكل الرّاوترات بعده

// 📋 Customer routes
router.post('/', authorizeRoles('admin', 'sales'), checkPermission('add_customers'), createCustomer);
router.get('/', authorizeRoles('admin', 'sales'), getAllCustomers);
router.get('/customer-assignments', authorizeRoles('admin', 'sales'), getCustomerAssignments);
router.get('/stats', authorizeRoles('admin', 'sales'), getCustomerStats);
router.post('/check-visit/:id', async (req, res) => {
  try {
    const customerId = req.params.id;
    const { coordinates } = req.body; // [lng, lat]

    if (!coordinates || coordinates.length !== 2) {
      return res.status(400).json({ message: 'Coordinates required [lng, lat]' });
    }

    const customer = await Customer.findById(customerId);
    if (!customer || !customer.location?.coordinates) {
      return res.status(404).json({ message: 'Customer or location not found' });
    }

    const [custLng, custLat] = customer.location.coordinates;
    const [currLng, currLat] = coordinates;

    // 🔹 Haversine formula
    function getDistanceInMeters(lat1, lon1, lat2, lon2) {
      const R = 6371000; // نصف قطر الأرض بالمتر
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) ** 2;
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    }

    const distance = getDistanceInMeters(custLat, custLng, currLat, currLng);

    const threshold = 50; // 50 متر ثابت
    const visited = distance <= threshold;

    return res.json({
      visited,
      distance: distance.toFixed(2) + ' m',
      threshold: threshold + ' m'
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});
// 👀 Customer by ID routes
router.get('/:id', authorizeRoles('admin', 'sales'), getCustomerById);
router.put('/:id', authorizeRoles('admin', 'sales'), checkCompanyOwnership(Customer), checkPermission('edit_customers'), updateCustomer);
router.delete('/:id', authorizeRoles('admin', 'sales'), checkCompanyOwnership(Customer), checkPermission('delete_customers'), deleteCustomer);

// 🗺️ LOCATION ROUTES - Add these new routes
router.get('/:id/location', authorizeRoles('admin', 'sales'), getCustomerLocation);
router.post('/:id/location', authorizeRoles('admin', 'sales'), checkCompanyOwnership(Customer), checkPermission('edit_customers'), setCustomerLocation);
router.post('/:id/location/current', authorizeRoles('admin', 'sales'), checkCompanyOwnership(Customer), checkPermission('edit_customers'), setCurrentLocation);
router.delete('/:id/location', authorizeRoles('admin', 'sales'), checkCompanyOwnership(Customer), checkPermission('edit_customers'), removeCustomerLocation);

module.exports = router;