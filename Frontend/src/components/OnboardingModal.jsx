import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

const steps = [
  {
    id: 'role',
    title: "Welcome! What's your role?",
    subtitle: "This helps us recommend the best AI model for you.",
    options: ['Student', 'Developer', 'Researcher', 'Professional', 'Just Exploring']
  },
  {
    id: 'domains',
    title: "What will you mostly ask about?",
    subtitle: "Pick all that apply.",
    options: ['Math', 'Science', 'Coding', 'Writing', 'General Knowledge'],
    multi: true
  },
  {
    id: 'experience',
    title: "Your experience with AI tools?",
    subtitle: "Be honest — it helps us tailor the experience.",
    options: ['Beginner', 'Intermediate', 'Expert']
  },
  {
    id: 'goal',
    title: "What's your main goal?",
    subtitle: "We'll optimize your recommendations around this.",
    options: ['Learning', 'Work', 'Research', 'Exploration']
  }
];

function recommendModel(surveyData) {
  const domains = surveyData.domains || [];
  if (domains.includes('Math') || domains.includes('Coding')) return 'gpt-4';
  if (domains.includes('Science') || domains.includes('Research')) return 'claude';
  if (surveyData.experience === 'Beginner') return 'gpt-3.5';
  return 'gpt-4';
}

const OnboardingModal = ({ onFinish, onSkip }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  const current = steps[step];

  const handleSelect = (option) => {
    if (current.multi) {
      const prev = answers[current.id] || [];
      const updated = prev.includes(option)
        ? prev.filter(o => o !== option)
        : [...prev, option];
      setAnswers({ ...answers, [current.id]: updated });
    } else {
      setAnswers({ ...answers, [current.id]: option });
    }
  };

  const isSelected = (option) => {
    if (current.multi) return (answers[current.id] || []).includes(option);
    return answers[current.id] === option;
  };

  const canNext = current.multi
    ? (answers[current.id] || []).length > 0
    : !!answers[current.id];

  const handleNext = async () => {
    if (step < steps.length - 1) {
      setStep(step + 1);
    } else {
      // Last step — save to Firebase
      setSaving(true);
      try {
        const user = auth.currentUser;
        const recommended = recommendModel(answers);
        await setDoc(doc(db, 'users', user.uid), {
          surveyData: answers,
          recommendedModel: recommended,
          surveyCompleted: true,
          createdAt: serverTimestamp()
        });
        onFinish(recommended);
      } catch (err) {
        console.error('Error saving survey:', err);
        onFinish('gpt-4'); // fallback
      }
      setSaving(false);
    }
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">

        {/* Progress bar */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '24px' }}>
          {steps.map((_, i) => (
            <div key={i} style={{
              flex: 1, height: '4px', borderRadius: '2px',
              background: i <= step ? '#7A8D76' : '#e0e0e0',
              transition: 'background 0.3s'
            }} />
          ))}
        </div>

        <h2>{current.title}</h2>
        <p style={{ color: '#888', marginBottom: '20px' }}>{current.subtitle}</p>

        {/* Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '28px' }}>
          {current.options.map(option => (
            <button
              key={option}
              onClick={() => handleSelect(option)}
              style={{
                padding: '12px 16px',
                borderRadius: '10px',
                border: isSelected(option) ? '2px solid #7A8D76' : '2px solid #e0e0e0',
                background: isSelected(option) ? '#E9EEE8' : 'white',
                color: isSelected(option) ? '#7A8D76' : '#333',
                fontWeight: isSelected(option) ? '600' : '400',
                cursor: 'pointer',
                textAlign: 'left',
                fontSize: '15px',
                transition: 'all 0.2s'
              }}
            >
              {option}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="modal-controls">
          <button className="skip-btn" onClick={onSkip}>Skip</button>
          <div className="step-indicators">
            {steps.map((_, i) => (
              <span key={i} className={`indicator ${i === step ? 'active' : ''}`} />
            ))}
          </div>
          <button
            className="next-btn"
            onClick={handleNext}
            disabled={!canNext || saving}
          >
            {saving ? 'Saving...' : step < steps.length - 1 ? 'Next' : 'Start Chatting'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default OnboardingModal;