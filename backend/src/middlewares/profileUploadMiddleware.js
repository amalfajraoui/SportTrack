const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Dossier de stockage des photos de profil
const uploadDir = path.join(
    process.cwd(),
    'uploads',
    'profiles'
);

// Créer le dossier s'il n'existe pas
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configuration du stockage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const filename = `profile-${req.user.id}-${Date.now()}${extension}`;

        cb(null, filename);
    }
});

// Accepter uniquement les images
const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Format image non autorisé'));
    }
};

// Configuration finale
const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

module.exports = upload;