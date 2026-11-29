
const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

function getPhotoUrl(req) {
    if (!req.file) return null;

    return `/uploads/activities/${req.file.filename}`;
}

function deletePhoto(photoUrl) {
    if (!photoUrl) return;

    const filename = path.basename(photoUrl);

    const filePath = path.join(
        process.cwd(),
        'uploads',
        'activities',
        filename
    );

    if (fs.existsSync(filePath)) {
        fs.unlink(filePath, (error) => {
            if (error) {
                console.error('Delete photo:', error.message);
            }
        });
    }
}

// ===================================
// 1. AJOUTER UNE ACTIVITE
// ===================================
exports.createActivity = async (req, res) => {
    try {
        const {
            activity_type_id,
            activity_date,
            duration,
            distance,
            calories,
            comment
        } = req.body;

        if (!activity_type_id || !activity_date || !duration) {
            return res.status(400).json({
                success: false,
                message: 'Type, date et durée sont obligatoires'
            });
        }

        if (
            !Number.isInteger(Number(activity_type_id)) ||
            Number(activity_type_id) <= 0 ||
            !Number.isInteger(Number(duration)) ||
            Number(duration) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: 'Type ou durée invalide'
            });
        }

        if (
            distance !== undefined &&
            distance !== null &&
            distance !== '' &&
            (!Number.isFinite(Number(distance)) || Number(distance) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Distance invalide'
            });
        }

        if (
            calories !== undefined &&
            calories !== null &&
            calories !== '' &&
            (!Number.isInteger(Number(calories)) || Number(calories) < 0)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Calories invalides'
            });
        }

        const typeExists = await pool.query(
            'SELECT id FROM activity_types WHERE id = $1',
            [activity_type_id]
        );

        if (typeExists.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Type d’activité inexistant'
            });
        }

        const photo_url = getPhotoUrl(req);

        const result = await pool.query(
            `INSERT INTO activities
            (user_id, activity_type_id, activity_date,
             duration, distance, calories, comment, photo_url)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING *`,
            [
                req.user.id,
                activity_type_id,
                activity_date,
                duration,
                distance === '' || distance == null ? null : distance,
                calories === '' || calories == null ? null : calories,
                comment || null,
                photo_url
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Activité ajoutée avec succès',
            activity: result.rows[0]
        });

    } catch (error) {
        console.error('Create activity:', error.message);

        if (req.file) deletePhoto(getPhotoUrl(req));

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};


// ===================================
// 2. AFFICHER LES ACTIVITES
// ===================================
exports.getActivities = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                a.*,
                t.name AS activity_type
             FROM activities a
             JOIN activity_types t
                ON a.activity_type_id = t.id
             WHERE a.user_id = $1
             ORDER BY a.activity_date DESC`,
            [req.user.id]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            activities: result.rows
        });

    } catch (error) {
        console.error('Get activities:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};


// ===================================
// 3. MODIFIER UNE ACTIVITE
// ===================================
exports.updateActivity = async (req, res) => {
    try {
        const { id } = req.params;

        const {
            activity_type_id,
            activity_date,
            duration,
            distance,
            calories,
            comment,
            remove_photo
        } = req.body;

        const oldActivity = await pool.query(
            `SELECT photo_url FROM activities
             WHERE id = $1 AND user_id = $2`,
            [id, req.user.id]
        );

        if (oldActivity.rows.length === 0) {
            if (req.file) deletePhoto(getPhotoUrl(req));

            return res.status(404).json({
                success: false,
                message: 'Activité introuvable'
            });
        }

        let photoUrl = oldActivity.rows[0].photo_url;

        if (req.file) {
            photoUrl = getPhotoUrl(req);
        } else if (remove_photo === 'true' || remove_photo === true) {
            photoUrl = null;
        }

        const result = await pool.query(
            `UPDATE activities
             SET
                activity_type_id = COALESCE($1, activity_type_id),
                activity_date = COALESCE($2, activity_date),
                duration = COALESCE($3, duration),
                distance = CASE
                    WHEN $4::boolean THEN $5
                    ELSE distance
                END,
                calories = CASE
                    WHEN $6::boolean THEN $7
                    ELSE calories
                END,
                comment = CASE
                    WHEN $8::boolean THEN $9
                    ELSE comment
                END,
                photo_url = $10,
                updated_at = CURRENT_TIMESTAMP
             WHERE id = $11 AND user_id = $12
             RETURNING *`,
            [
                activity_type_id || null,
                activity_date || null,
                duration || null,
                distance !== undefined,
                distance === '' || distance == null ? null : distance,
                calories !== undefined,
                calories === '' || calories == null ? null : calories,
                comment !== undefined,
                comment,
                photoUrl,
                id,
                req.user.id
            ]
        );

        const newPhotoUploaded = Boolean(req.file);
        const photoRemoved = remove_photo === 'true' || remove_photo === true;

        if ((newPhotoUploaded || photoRemoved) &&
            oldActivity.rows[0].photo_url) {
            deletePhoto(oldActivity.rows[0].photo_url);
        }

        return res.status(200).json({
            success: true,
            message: 'Activité modifiée avec succès',
            activity: result.rows[0]
        });

    } catch (error) {
        console.error('Update activity:', error.message);

        if (req.file) deletePhoto(getPhotoUrl(req));

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};


// ===================================
// 4. SUPPRIMER UNE ACTIVITE
// ===================================
exports.deleteActivity = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `DELETE FROM activities
             WHERE id = $1 AND user_id = $2
             RETURNING id, photo_url`,
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Activité introuvable'
            });
        }

        deletePhoto(result.rows[0].photo_url);

        return res.status(200).json({
            success: true,
            message: 'Activité supprimée avec succès'
        });

    } catch (error) {
        console.error('Delete activity:', error.message);

        return res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};
