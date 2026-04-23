const express = require('express');
const router = express.Router();

// Story routes placeholder
router.get('/', (req, res) => {
    res.json({ message: 'Story routes' });
});

module.exports = router;
