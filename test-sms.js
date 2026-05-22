require('dotenv').config();
const { sendSms } = require('./src/services/sms');

// Test SMS alert function
async function sendTestAlert() {
    console.log('🚨 Sending Test SMS Alert...');
    console.log('Account SID:', process.env.TWILIO_ACCOUNT_SID ? 'SET' : 'NOT SET');
    console.log('From Number:', process.env.TWILIO_FROM_NUMBER);
    
    // Test with different number format
    const testNumber = '+919346422707'; // Try with/without country code
    
    // Test alert message
    const alertMessage = `🚨 MEDICAL AI SYSTEM TEST ALERT
This is a test emergency alert from your Medical AI System.
If you receive this message, SMS is working correctly!
Time: ${new Date().toLocaleString()}
From: Medical AI System`;
    
    console.log('Sending to:', testNumber);
    console.log('Message:', alertMessage);
    
    const result = await sendSms(testNumber, alertMessage);
    
    console.log('\n📱 SMS Result:', result);
    
    if (result.ok) {
        console.log('✅ SMS Alert Sent Successfully!');
        console.log('📞 Check your phone for the message!');
    } else {
        console.log('❌ SMS Failed:', result.error);
        
        if (result.error.includes('unverified')) {
            console.log('\n💡 Solution: Verify your phone number in Twilio Console');
            console.log('🔗 Go to: https://console.twilio.com/');
            console.log('📱 Navigate: Phone Numbers > Verified Caller IDs');
        }
    }
}

sendTestAlert();
