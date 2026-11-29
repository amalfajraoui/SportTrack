
const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const authenticateToken = require('../middlewares/authMiddleware');
const uploadProfile = require('../middlewares/profileUploadMiddleware');

// Afficher le profil
router.get(
    '/me',
    authenticateToken,
    userController.getProfile
);

// Modifier le nom et la photo
router.put(
    '/me',
    authenticateToken,
    uploadProfile.single('photo'),
    userController.updateProfile
);

// Demander le changement d'email
router.post(
    '/email-change/request',
    authenticateToken,
    userController.requestEmailChange
);

// Vérifier le nouveau email
router.post(
    '/email-change/verify',
    authenticateToken,
    userController.verifyEmailChange
);

// Changer le mot de passe
router.put(
    '/password',
    authenticateToken,
    userController.changePassword
);

// Supprimer le compte
router.delete(
    '/me',
    authenticateToken,
    userController.deleteAccount
);

module.exports = router;
