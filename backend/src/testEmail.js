require('dotenv').config();

const { sendVerificationEmail } = require('./services/emailService');

async function testEmail() {
  try {
    await sendVerificationEmail(
      process.env.EMAIL_USER,
      '123456'
    );

    console.log('Email de test envoyé avec succès !');
  } catch (error) {
    console.error('Échec:', error.message);
  }
}

testEmail();