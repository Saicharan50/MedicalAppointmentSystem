const CRITICAL = [
  'chest pain',
  'crushing pain',
  'cannot breathe',
  "can't breathe",
  'difficulty breathing',
  'shortness of breath',
  'unconscious',
  'passed out',
  'fainting',
  'severe bleeding',
  'blood loss',
  'stroke',
  'face drooping',
  'slurred speech',
  'suicide',
  'kill myself',
  'overdose',
  'severe allergic',
  'anaphylaxis',
  'throat closing',
  'heart attack',
  'cardiac arrest',
  'severe chest',
  'tightness in chest',
  'cannot move',
  'paralyzed',
  'confusion',
  'disoriented',
  'dizzy',
  'lightheaded',
  'blurred vision',
  'vision loss',
  'numbness',
  'tingling',
  'weakness',
  'severe pain',
  'excruciating pain',
  'unbearable pain',
  'emergency',
  'call 911',
  'call ambulance',
  'need help',
  'cant breathe',
  'choking',
  'vomiting blood',
  'coughing blood',
  'blackout',
  'collapsed',
  'falling',
  'seizure',
  'convulsion',
  'overheating',
  'heat stroke',
  'hypothermia',
  'unresponsive',
  'difficulty speaking',
  'trouble speaking',
  'sudden confusion',
  'memory loss',
  'balance problems',
  'coordination problems',
  'rapid heartbeat',
  'irregular heartbeat',
  'palpitations',
  'severe dizziness',
  'fainting spell',
  'loss of consciousness',
  'breathing problems',
  'respiratory distress',
  'labored breathing',
  'gasping for air',
  'wheezing',
  'struggling to breathe'
];

const MODERATE = [
  'high fever',
  'persistent fever',
  'severe headache',
  'sudden weakness',
  'paralysis',
  'severe abdominal pain',
  'migraine',
  'nausea',
  'vomiting',
  'diarrhea',
  'dehydration',
  'moderate pain',
  'worsening symptoms',
  'concerning',
  'worried',
  'scared',
  'anxious',
  'panic',
  'hyperventilating',
  'rapid breathing',
  'sweating',
  'chills',
  'fatigue',
  'exhaustion',
  'weakness',
  'lightheadedness',
  'dizzy spells'
];

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function analyzeEmergencyText(text) {
  const n = normalize(text);
  if (!n) return { level: 'none', matched: [] };

  const criticalHits = CRITICAL.filter((kw) => n.includes(kw));
  if (criticalHits.length) return { level: 'critical', matched: criticalHits };

  const modHits = MODERATE.filter((kw) => n.includes(kw));
  if (modHits.length) return { level: 'moderate', matched: modHits };

  return { level: 'none', matched: [] };
}

module.exports = { analyzeEmergencyText, CRITICAL, MODERATE };
