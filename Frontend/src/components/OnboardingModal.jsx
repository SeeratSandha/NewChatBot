// components/OnboardingModal.jsx

import React, { useState } from 'react';

const OnboardingModal = ({ onFinish, onSkip }) => {
  const [step, setStep] = useState(1);
  const totalSteps = 3;

  const content = {
    1: { title: "Welcome to Emotion AI Chat!", text: "This AI understands your feelings in real-time. Let's see how it works." },
    2: { title: "Real-Time Emotion Detection", text: "As you type, the AI analyzes your text for sentiment (e.g., Joy, Anger, Sadness)." },
    3: { title: "Your Private Chat History", text: "All your previous chats will be organized on the left-hand pane for easy access." },
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      onFinish(); // Calls the function to navigate to /chat
    }
  };

  return (
    <div className="onboarding-overlay">
      <div className="onboarding-modal">
        <h2>{content[step].title}</h2>
        <p>{content[step].text}</p>

        <div className="modal-controls">
          <button className="skip-btn" onClick={onSkip}>Skip Tour</button>
          
          <div className="step-indicators">
            {Array.from({ length: totalSteps }, (_, i) => (
              <span key={i} className={`indicator ${i + 1 === step ? 'active' : ''}`}></span>
            ))}
          </div>

          <button className="next-btn" onClick={handleNext}>
            {step < totalSteps ? 'Next' : 'Start Chatting'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OnboardingModal;