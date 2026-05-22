require('dotenv').config();
console.log('OPENAI_API_KEY:', process.env.OPENAI_API_KEY ? 'SET' : 'NOT SET');
console.log('OPENAI_BASE_URL:', process.env.OPENAI_BASE_URL);
console.log('OPENAI_MODEL:', process.env.OPENAI_MODEL);

// Test AI service
const { chatCompletion } = require('./src/services/ai');

async function testAI() {
  try {
    const response = await chatCompletion([
      { role: 'user', content: 'Hello, can you help me?' }
    ]);
    console.log('AI Response:', response);
  } catch (error) {
    console.error('AI Error:', error.message);
  }
}

testAI();
