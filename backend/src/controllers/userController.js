
const pool = require('../config/database');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const crypto = require('crypto');

const { sendVerificationEmail } = require('../services/emailService');

// Générer un code OTP à 6 chiffres
function generateOTP() {
    return crypto.randomInt(100000, 1000000).toString();
}

// Supprimer un fichier stocké dans uploads
function deleteStoredFile(fileUrl, folder) {
    if (!fileUrl || typeof fileUrl !== 'string') return;

    const prefix = `/uploads/${folder}/`;
    if (!fileUrl.startsWith(prefix)) return;

    const filename = path.basename(fileUrl);
    const filePath = path.join(
        process.cwd(),
        'uploads',
        folder,
        filename
    );

    fs.unlink(filePath, (error) => {
        if (error && error.code !== 'ENOENT') {
            console.error('File deletion error:', error.message);
        }
    });
}

// Afficher le profil
const getProfile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, full_name, email, email_verified,
                    profile_image, created_at
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        return res.status(200).json({
            success: true,
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Get profile error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// Modifier le nom et la photo de profil
const updateProfile = async (req, res) => {
    try {
        const { full_name, remove_photo } = req.body;

        if (
            full_name !== undefined &&
            (
                typeof full_name !== 'string' ||
                !full_name.trim()
            )
        ) {
            if (req.file) {
                deleteStoredFile(
                    `/uploads/profiles/${req.file.filename}`,
                    'profiles'
                );
            }

            return res.status(400).json({
                success: false,
                message: 'Nom invalide'
            });
        }

        if (
            full_name === undefined &&
            !req.file &&
            remove_photo !== 'true'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Aucune modification détectée'
            });
        }

        const oldUser = await pool.query(
            `SELECT profile_image FROM users WHERE id = $1`,
            [req.user.id]
        );

        if (oldUser.rows.length === 0) {
            if (req.file) {
                deleteStoredFile(
                    `/uploads/profiles/${req.file.filename}`,
                    'profiles'
                );
            }

            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        const oldPhoto = oldUser.rows[0].profile_image;

        let newPhoto = oldPhoto;

        if (req.file) {
            newPhoto = `/uploads/profiles/${req.file.filename}`;
        } else if (remove_photo === 'true') {
            newPhoto = null;
        }

        const newName =
            full_name !== undefined ? full_name.trim() : null;

        const result = await pool.query(
            `UPDATE users
             SET full_name = COALESCE($1, full_name),
                 profile_image = $2,
                 updated_at = NOW()
             WHERE id = $3
             RETURNING id, full_name, email, email_verified,
                       profile_image, created_at, updated_at`,
            [newName, newPhoto, req.user.id]
        );

        if (
            oldPhoto &&
            oldPhoto !== newPhoto
        ) {
            deleteStoredFile(oldPhoto, 'profiles');
        }

        return res.status(200).json({
            success: true,
            message: 'Profil modifié avec succès',
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Update profile error:', error.message);

        if (req.file) {
            deleteStoredFile(
                `/uploads/profiles/${req.file.filename}`,
                'profiles'
            );
        }

        return res.status(500).json({
            success: false,
            message: 'Erreur lors de la modification du profil'
        });
    }
};

// Demander le changement d'adresse email
const requestEmailChange = async (req, res) => {
    try {
        const email = req.body.email?.trim().toLowerCase();

        if (
            !email ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Adresse email invalide'
            });
        }

        const currentUser = await pool.query(
            `SELECT email FROM users WHERE id = $1`,
            [req.user.id]
        );

        if (currentUser.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        if (currentUser.rows[0].email.toLowerCase() === email) {
            return res.status(400).json({
                success: false,
                message: 'Cette adresse est déjà utilisée'
            });
        }

        const existingEmail = await pool.query(
            `SELECT id FROM users WHERE LOWER(email) = $1`,
            [email]
        );

        if (existingEmail.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Cette adresse email est déjà associée à un compte'
            });
        }

        const pending = await pool.query(
            `SELECT created_at
             FROM pending_email_changes
             WHERE user_id = $1`,
            [req.user.id]
        );

        if (pending.rows.length > 0) {
            const elapsed =
                Date.now() -
                new Date(pending.rows[0].created_at).getTime();

            if (elapsed < 60000) {
                return res.status(429).json({
                    success: false,
                    message: 'Veuillez attendre avant de demander un nouveau code'
                });
            }
        }

        const code = generateOTP();
        const codeHash = await bcrypt.hash(code, 10);

        await pool.query(
            `INSERT INTO pending_email_changes
                (user_id, new_email, code_hash, expires_at, attempts, created_at)
             VALUES ($1, $2, $3, NOW() + INTERVAL '5 minutes', 0, NOW())
             ON CONFLICT (user_id)
             DO UPDATE SET
                new_email = EXCLUDED.new_email,
                code_hash = EXCLUDED.code_hash,
                expires_at = EXCLUDED.expires_at,
                attempts = 0,
                created_at = NOW()`,
            [req.user.id, email, codeHash]
        );

        await sendVerificationEmail(
            email,
            code,
            'email-change'
        );

        return res.status(200).json({
            success: true,
            message: 'Un code de vérification a été envoyé à votre nouvelle adresse email'
        });
    } catch (error) {
        console.error('Request email change error:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'Cette adresse email est déjà en attente ou utilisée'
            });
        }

        return res.status(500).json({
            success: false,
            message: "Impossible d'envoyer le code de vérification"
        });
    }
};

// Vérifier le code et appliquer le nouvel email
const verifyEmailChange = async (req, res) => {
    try {
        const code = String(req.body.code || '').trim();

        if (!/^\d{6}$/.test(code)) {
            return res.status(400).json({
                success: false,
                message: 'Code invalide'
            });
        }

        const pending = await pool.query(
            `SELECT new_email, code_hash, expires_at, attempts
             FROM pending_email_changes
             WHERE user_id = $1`,
            [req.user.id]
        );

        if (pending.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Aucune demande de changement email trouvée'
            });
        }

        const request = pending.rows[0];

        if (new Date(request.expires_at) < new Date()) {
            await pool.query(
                `DELETE FROM pending_email_changes WHERE user_id = $1`,
                [req.user.id]
            );

            return res.status(400).json({
                success: false,
                message: 'Le code a expiré. Demandez un nouveau code'
            });
        }

        if (request.attempts >= 5) {
            await pool.query(
                `DELETE FROM pending_email_changes WHERE user_id = $1`,
                [req.user.id]
            );

            return res.status(429).json({
                success: false,
                message: 'Trop de tentatives. Demandez un nouveau code'
            });
        }

        const validCode = await bcrypt.compare(
            code,
            request.code_hash
        );

        if (!validCode) {
            await pool.query(
                `UPDATE pending_email_changes
                 SET attempts = attempts + 1
                 WHERE user_id = $1`,
                [req.user.id]
            );

            return res.status(400).json({
                success: false,
                message: 'Code incorrect'
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET email = $1,
                 email_verified = TRUE,
                 updated_at = NOW()
             WHERE id = $2
             RETURNING id, full_name, email, email_verified,
                       profile_image, created_at`,
            [request.new_email, req.user.id]
        );

        await pool.query(
            `DELETE FROM pending_email_changes WHERE user_id = $1`,
            [req.user.id]
        );

        return res.status(200).json({
            success: true,
            message: 'Adresse email modifiée avec succès',
            user: result.rows[0]
        });
    } catch (error) {
        console.error('Verify email change error:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'Cette adresse email est déjà utilisée'
            });
        }

        return res.status(500).json({
            success: false,
            message: "Erreur lors de la vérification de l'email"
        });
    }
};

// Changer le mot de passe
const changePassword = async (req, res) => {
    try {
        const { current_password, new_password } = req.body;

        if (
            typeof current_password !== 'string' ||
            typeof new_password !== 'string' ||
            new_password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: 'Le nouveau mot de passe doit contenir au moins 8 caractères'
            });
        }

        const result = await pool.query(
            `SELECT password FROM users WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        const validPassword = await bcrypt.compare(
            current_password,
            result.rows[0].password
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Mot de passe actuel incorrect'
            });
        }

        const hashedPassword = await bcrypt.hash(new_password, 12);

        await pool.query(
            `UPDATE users
             SET password = $1, updated_at = NOW()
             WHERE id = $2`,
            [hashedPassword, req.user.id]
        );

        return res.status(200).json({
            success: true,
            message: 'Mot de passe modifié avec succès'
        });
    } catch (error) {
        console.error('Change password error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Erreur lors du changement du mot de passe'
        });
    }
};

// Supprimer le compte après confirmation du mot de passe
const deleteAccount = async (req, res) => {
    const client = await pool.connect();

    try {
        const { current_password } = req.body;

        if (typeof current_password !== 'string' || !current_password) {
            return res.status(400).json({
                success: false,
                message: 'Mot de passe requis pour confirmer la suppression'
            });
        }

        const userResult = await client.query(
            `SELECT password, profile_image
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        const validPassword = await bcrypt.compare(
            current_password,
            userResult.rows[0].password
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: 'Mot de passe incorrect'
            });
        }

        await client.query('BEGIN');

        const activities = await client.query(
            `SELECT photo_url
             FROM activities
             WHERE user_id = $1`,
            [req.user.id]
        );

        await client.query(
            `DELETE FROM users WHERE id = $1`,
            [req.user.id]
        );

        await client.query('COMMIT');

        deleteStoredFile(userResult.rows[0].profile_image, 'profiles');

        for (const activity of activities.rows) {
            deleteStoredFile(activity.photo_url, 'activities');
        }

        return res.status(200).json({
            success: true,
            message: 'Compte supprimé avec succès'
        });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});

        console.error('Delete account error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur lors de la suppression du compte'
        });
    } finally {
        client.release();
    }
};

module.exports = {
    getProfile,
    updateProfile,
    requestEmailChange,
    verifyEmailChange,
    changePassword,
    deleteAccount
};
