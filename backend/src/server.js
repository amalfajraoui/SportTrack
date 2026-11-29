require('dotenv').config();

const app = require('./app');
const pool = require('./config/database');

const PORT = process.env.PORT || 5001;

async function startServer() {
    try {
        // Vérifier la connexion PostgreSQL
        await pool.query('SELECT 1');

        console.log('Connexion PostgreSQL réussie !');

        app.listen(PORT, () => {
            console.log(`SportTrack API démarrée sur http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Erreur de démarrage:', error.message);
        process.exit(1);
    }
}

startServer();