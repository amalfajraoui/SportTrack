
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
    },
});

async function sendVerificationEmail(email, code, type = 'verification') {
    const isPasswordReset = type === 'password-reset';
    const isEmailChange = type === 'email-change';

    let subject;
    let title;
    let description;
    let text;

    if (isPasswordReset) {
        subject = 'Réinitialisation du mot de passe - SportTrack';
        title = 'Réinitialisation de votre mot de passe';
        description = 'Voici votre code pour réinitialiser votre mot de passe :';
        text = `Votre code de réinitialisation SportTrack est : ${code}. Il est valable pendant 5 minutes.`;
    } else if (isEmailChange) {
        subject = 'Modification de votre adresse email - SportTrack';
        title = 'Confirmation de votre nouvelle adresse email';
        description = 'Voici votre code pour confirmer votre nouvelle adresse email :';
        text = `Votre code de confirmation SportTrack est : ${code}. Il est valable pendant 5 minutes.`;
    } else {
        subject = 'Code de vérification - SportTrack';
        title = 'Vérification de votre adresse email';
        description = 'Voici votre code de vérification :';
        text = `Votre code de vérification SportTrack est : ${code}. Il est valable pendant 5 minutes.`;
    }

    try {
        const info = await transporter.sendMail({
            from: `"SportTrack" <${process.env.EMAIL_USER}>`,
            to: email,
            subject,
            text,
            html: `
                <div style="
                    font-family: Arial, sans-serif;
                    max-width: 500px;
                    margin: auto;
                    padding: 25px;
                    background: #F1F5F9;
                    border-radius: 15px;
                ">
                    <h1 style="color: #172554; text-align: center;">
                        SportTrack
                    </h1>

                    <h2 style="color: #2563EB;">
                        ${title}
                    </h2>

                    <p>Bonjour,</p>
                    <p>${description}</p>

                    <div style="
                        background: white;
                        padding: 20px;
                        text-align: center;
                        border-radius: 10px;
                        font-size: 32px;
                        font-weight: bold;
                        letter-spacing: 8px;
                        color: #2563EB;
                    ">
                        ${code}
                    </div>

                    <p>Ce code est valable pendant 5 minutes.</p>

                    <p style="color: #64748B;">
                        Si vous n'avez pas demandé ce code,
                        ignorez cet email.
                    </p>
                </div>
            `,
        });

        console.log('Email envoyé:', info.messageId);
        return true;

    } catch (error) {
        console.error('Erreur envoi email:', error.message);
        throw new Error("Impossible d'envoyer le code par email.");
    }
}

module.exports = { sendVerificationEmail };
