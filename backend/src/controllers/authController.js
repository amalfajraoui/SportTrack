
const pool = require('../config/database');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const { sendVerificationEmail } = require('../services/emailService');

// توليد كود OTP من 6 أرقام
function generateOTP() {
    return crypto.randomInt(100000, 1000000).toString();
}

// INSCRIPTION
exports.register = async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (
            typeof full_name !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !full_name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Tous les champs sont obligatoires'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Le mot de passe doit contenir au moins 8 caractères'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            'SELECT id, email_verified FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Cet email est déjà utilisé. Essayez de vous connecter ou de demander un nouveau code.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await pool.query(
            `INSERT INTO users (full_name, email, password)
             VALUES ($1, $2, $3)
             RETURNING id, full_name, email`,
            [full_name.trim(), normalizedEmail, hashedPassword]
        );

        const user = result.rows[0];

        const code = generateOTP();
        const codeHash = await bcrypt.hash(code, 10);

        await pool.query(
            `INSERT INTO email_verification_codes
             (user_id, code_hash, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '5 minutes')`,
            [user.id, codeHash]
        );

        try {
            await sendVerificationEmail(normalizedEmail, code);
        } catch (emailError) {
            // حذف الحساب إذا فشل إرسال رسالة التحقق
            await pool.query(
                'DELETE FROM users WHERE id = $1',
                [user.id]
            );

            throw emailError;
        }

        return res.status(201).json({
            success: true,
            message: 'Un code de vérification a été envoyé à votre adresse email.',
            email: normalizedEmail
        });

    } catch (error) {
        console.error('Register error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur lors de l’inscription ou de l’envoi du code.'
        });
    }
};


// VERIFICATION EMAIL
exports.verifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body;

        if (
            typeof email !== 'string' ||
            typeof code !== 'string' ||
            !email.trim() ||
            !/^\d{6}$/.test(code)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email ou code invalide'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const userResult = await pool.query(
            'SELECT id, email_verified FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        const user = userResult.rows[0];

        if (user.email_verified) {
            return res.status(200).json({
                success: true,
                message: 'Votre email est déjà vérifié.'
            });
        }

        const codeResult = await pool.query(
            `SELECT id, code_hash
             FROM email_verification_codes
             WHERE user_id = $1
               AND expires_at > NOW()
               AND attempts < 5
             ORDER BY created_at DESC
             LIMIT 1`,
            [user.id]
        );

        if (codeResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Code expiré ou indisponible. Demandez un nouveau code.'
            });
        }

        const verification = codeResult.rows[0];

        const isValid = await bcrypt.compare(
            code,
            verification.code_hash
        );

        if (!isValid) {
            await pool.query(
                `UPDATE email_verification_codes
                 SET attempts = attempts + 1
                 WHERE id = $1`,
                [verification.id]
            );

            return res.status(400).json({
                success: false,
                message: 'Code incorrect'
            });
        }

        await pool.query(
            'UPDATE users SET email_verified = TRUE WHERE id = $1',
            [user.id]
        );

        // Le code devient inutilisable après validation
        await pool.query(
            'DELETE FROM email_verification_codes WHERE user_id = $1',
            [user.id]
        );

        return res.status(200).json({
            success: true,
            message: 'Email vérifié avec succès. Vous pouvez maintenant vous connecter.'
        });

    } catch (error) {
        console.error('Verify email error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};


// RENVOYER UN NOUVEAU CODE
exports.resendCode = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email obligatoire'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const userResult = await pool.query(
            'SELECT id, email_verified FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur introuvable'
            });
        }

        const user = userResult.rows[0];

        if (user.email_verified) {
            return res.status(400).json({
                success: false,
                message: 'Cet email est déjà vérifié'
            });
        }

        // Attendre 60 secondes entre deux envois
        const recentResult = await pool.query(
            `SELECT created_at
             FROM email_verification_codes
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT 1`,
            [user.id]
        );

        if (recentResult.rows.length > 0) {
            const lastSent = new Date(recentResult.rows[0].created_at);
            const elapsed = Date.now() - lastSent.getTime();

            if (elapsed < 60000) {
                return res.status(429).json({
                    success: false,
                    message: 'Veuillez attendre 60 secondes avant de demander un nouveau code.'
                });
            }
        }

        // Maximum 5 envois par heure
        const countResult = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM email_verification_codes
             WHERE user_id = $1
               AND created_at > NOW() - INTERVAL '1 hour'`,
            [user.id]
        );

        if (countResult.rows[0].total >= 5) {
            return res.status(429).json({
                success: false,
                message: 'Limite de 5 codes par heure atteinte. Réessayez plus tard.'
            });
        }

        const code = generateOTP();
        const codeHash = await bcrypt.hash(code, 10);

        // Supprimer les anciens codes
        await pool.query(
            'DELETE FROM email_verification_codes WHERE user_id = $1',
            [user.id]
        );

        const insertResult = await pool.query(
            `INSERT INTO email_verification_codes
             (user_id, code_hash, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '5 minutes')
             RETURNING id`,
            [user.id, codeHash]
        );

        try {
            await sendVerificationEmail(normalizedEmail, code);
        } catch (emailError) {
            await pool.query(
                'DELETE FROM email_verification_codes WHERE id = $1',
                [insertResult.rows[0].id]
            );

            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: 'Un nouveau code a été envoyé.'
        });

    } catch (error) {
        console.error('Resend code error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Impossible d’envoyer un nouveau code.'
        });
    }
};


// CONNEXION
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email et mot de passe obligatoires'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect'
            });
        }

        const user = result.rows[0];

        const passwordIsValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordIsValid) {
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect'
            });
        }

        // منع الدخول قبل التحقق من البريد
        if (!user.email_verified) {
            return res.status(403).json({
                success: false,
                message: 'Veuillez vérifier votre adresse email avant de vous connecter.'
            });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
        );

        return res.status(200).json({
            success: true,
            message: 'Connexion réussie',
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email
            },
            token
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
    
};

// =======================================
// FORGOT PASSWORD
// =======================================

const resetOTPHash = (code) => {
    return crypto.createHash('sha256').update(code).digest('hex');
};

// 1. DEMANDER UN CODE DE RÉINITIALISATION
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (typeof email !== 'string' || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Email obligatoire'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const userResult = await pool.query(
            `SELECT id, email
             FROM users
             WHERE LOWER(email) = $1
             AND email_verified = TRUE`,
            [normalizedEmail]
        );

        // Ne pas révéler si l'adresse existe
        if (userResult.rows.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'Si cette adresse existe, un code sera envoyé.'
            });
        }

        const user = userResult.rows[0];

        // Limite de 60 secondes
        const recentCode = await pool.query(
            `SELECT id FROM password_reset_codes
             WHERE user_id = $1
             AND created_at > NOW() - INTERVAL '60 seconds'`,
            [user.id]
        );

        if (recentCode.rows.length > 0) {
            return res.status(429).json({
                success: false,
                message: 'Veuillez attendre 60 secondes.'
            });
        }

        // Maximum 5 demandes par heure
        const hourlyRequests = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM password_reset_codes
             WHERE user_id = $1
             AND created_at > NOW() - INTERVAL '1 hour'`,
            [user.id]
        );

        if (hourlyRequests.rows[0].total >= 5) {
            return res.status(429).json({
                success: false,
                message: 'Limite atteinte. Réessayez plus tard.'
            });
        }

        const code = generateOTP();
        const hashedCode = resetOTPHash(code);

        await pool.query(
            'DELETE FROM password_reset_codes WHERE user_id = $1',
            [user.id]
        );

        const insertResult = await pool.query(
            `INSERT INTO password_reset_codes
             (user_id, code_hash, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '5 minutes')
             RETURNING id`,
            [user.id, hashedCode]
        );

        try {
            await sendVerificationEmail(
                user.email,
                code,
                'password-reset'
            );
        } catch (emailError) {
            await pool.query(
                'DELETE FROM password_reset_codes WHERE id = $1',
                [insertResult.rows[0].id]
            );

            throw emailError;
        }

        return res.status(200).json({
            success: true,
            message: 'Si cette adresse existe, un code sera envoyé.'
        });

    } catch (error) {
        console.error('Forgot password error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur lors de la demande.'
        });
    }
};


// 2. VÉRIFIER LE CODE OTP
exports.verifyResetCode = async (req, res) => {
    try {
        const { email, code } = req.body;

        if (
            typeof email !== 'string' ||
            typeof code !== 'string' ||
            !email.trim() ||
            !/^\d{6}$/.test(code)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email ou code invalide.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const result = await pool.query(
            `SELECT pr.id, pr.code_hash, pr.attempts
             FROM password_reset_codes pr
             INNER JOIN users u ON u.id = pr.user_id
             WHERE LOWER(u.email) = $1
             AND u.email_verified = TRUE
             AND pr.expires_at > NOW()
             ORDER BY pr.id DESC
             LIMIT 1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Code invalide ou expiré.'
            });
        }

        const record = result.rows[0];

        if (record.attempts >= 5) {
            await pool.query(
                'DELETE FROM password_reset_codes WHERE id = $1',
                [record.id]
            );

            return res.status(429).json({
                success: false,
                message: 'Trop de tentatives. Demandez un nouveau code.'
            });
        }

        const hashedCode = resetOTPHash(code);

        if (hashedCode !== record.code_hash) {
            await pool.query(
                `UPDATE password_reset_codes
                 SET attempts = attempts + 1
                 WHERE id = $1`,
                [record.id]
            );

            return res.status(400).json({
                success: false,
                message: 'Code incorrect.'
            });
        }

        // Jeton temporaire valable 5 minutes
        const resetToken = jwt.sign(
            {
                resetId: record.id,
                purpose: 'password-reset'
            },
            process.env.JWT_SECRET,
            { expiresIn: '5m' }
        );

        return res.status(200).json({
            success: true,
            message: 'Code vérifié avec succès.',
            resetToken
        });

    } catch (error) {
        console.error('Verify reset code error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur.'
        });
    }
};


// 3. RÉINITIALISER LE MOT DE PASSE
exports.resetPassword = async (req, res) => {
    let client;

    try {
        const { resetToken, newPassword } = req.body;

        if (
            typeof resetToken !== 'string' ||
            typeof newPassword !== 'string'
        ) {
            return res.status(400).json({
                success: false,
                message: 'Informations obligatoires.'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Le mot de passe doit contenir au moins 8 caractères.'
            });
        }

        let decoded;

        try {
            decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({
                success: false,
                message: 'Session expirée. Recommencez la procédure.'
            });
        }

        if (
            decoded.purpose !== 'password-reset' ||
            !Number.isInteger(decoded.resetId)
        ) {
            return res.status(401).json({
                success: false,
                message: 'Jeton invalide.'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');

        const resetResult = await client.query(
            `SELECT pr.id, pr.user_id
             FROM password_reset_codes pr
             INNER JOIN users u ON u.id = pr.user_id
             WHERE pr.id = $1
             AND pr.expires_at > NOW()
             AND pr.attempts < 5
             AND u.email_verified = TRUE
             FOR UPDATE OF pr`,
            [decoded.resetId]
        );

        if (resetResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(400).json({
                success: false,
                message: 'Code expiré ou déjà utilisé.'
            });
        }

        const userId = resetResult.rows[0].user_id;

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await client.query(
            `UPDATE users
             SET password = $1,
                 updated_at = NOW()
             WHERE id = $2`,
            [hashedPassword, userId]
        );

        // Le code et son jeton deviennent inutilisables
        await client.query(
            'DELETE FROM password_reset_codes WHERE user_id = $1',
            [userId]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Mot de passe réinitialisé avec succès. Connectez-vous.'
        });

    } catch (error) {
        if (client) {
            await client.query('ROLLBACK');
        }

        console.error('Reset password error:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur lors de la réinitialisation.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};
