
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

// Envoyer le code OTP par email
async function sendVerificationEmail(email, code) {
  try {
    const info = await transporter.sendMail({
      from: `"SportTrack" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Code de vérification - SportTrack',

      text: `Votre code de vérification SportTrack est : ${code}. Il est valable pendant 5 minutes.`,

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
            Vérification de votre adresse email
          </h2>

          <p>Bonjour,</p>

          <p>
            Voici votre code de vérification :
          </p>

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

          <p>
            Ce code est valable pendant 5 minutes.
          </p>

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
    throw new Error('Impossible d’envoyer le code de vérification.');
  }
}

module.exports = { sendVerificationEmail };
