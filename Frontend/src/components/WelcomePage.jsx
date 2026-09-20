import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import OnboardingModal from './OnboardingModal';

function WelcomePage() {
  const navigate = useNavigate();
  const [showOnboarding, setShowOnboarding] = useState(true);

  // Called after survey is saved — receives recommended model from Firebase
  const handleFinish = (recommendedModel) => {
    navigate("/chat", { state: { recommendedModel } });
  };

  // If user skips, just go to chat with default model
  const handleSkip = () => {
    navigate("/chat", { state: { recommendedModel: 'gpt-4' } });
  };

  if (showOnboarding) {
    return (
      <OnboardingModal
        onFinish={handleFinish}
        onSkip={handleSkip}
      />
    );
  }

  return (
    <div className="welcome">
      <h1>Welcome to Emotion AI Chat</h1>
      <p>Chat with an AI that detects your emotions in real-time.</p>
      <button onClick={() => navigate("/chat")}>Start Chatting</button>
    </div>
  );
}

export default WelcomePage;