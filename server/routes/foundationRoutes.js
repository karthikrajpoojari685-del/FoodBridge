const express = require('express');
const {
  createContribution,
  getContributions
} = require('../controllers/foundationController');

const router = express.Router();

router.post('/contributions', createContribution);
router.get('/contributions', getContributions);

module.exports = router;
