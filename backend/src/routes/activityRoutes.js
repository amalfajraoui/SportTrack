
const express = require('express');
const router = express.Router();

const activityController = require('../controllers/activityController');
const authenticateToken = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');

// Ajouter une activité avec photo
router.post(
    '/',
    authenticateToken,
    upload.single('photo'),
    activityController.createActivity
);

// Afficher les activités
router.get(
    '/',
    authenticateToken,
    activityController.getActivities
);

// Modifier une activité avec photo
router.put(
    '/:id',
    authenticateToken,
    upload.single('photo'),
    activityController.updateActivity
);

// Supprimer une activité
router.delete(
    '/:id',
    authenticateToken,
    activityController.deleteActivity
);

module.exports = router;
