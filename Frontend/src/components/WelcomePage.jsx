// components/WelcomePage.jsx

import React, { useState } from 'react';
import { useNavigate } from "react-router-dom";
import OnboardingModal from './OnboardingModal'; // <-- Import the new modal

function WelcomePage() {
  const navigate = useNavigate();
  // State to control the visibility of the onboarding modal
  const [showOnboarding, setShowOnboarding] = useState(true); 

  const handleStartChat = () => {
    navigate("/login");
  };

  // If the user hasn't seen the tour, show the modal
  if (showOnboarding) {
    return (
      <OnboardingModal 
        onFinish={handleStartChat} // Start chat after tour
        onSkip={() => setShowOnboarding(false)} // Hide modal if skipped
      />
    );
  }

  // Once the modal is skipped or finished, show the main welcome screen
  return (
    <div className="welcome">
      <h1>Welcome to Emotion AI Chat</h1>
      <p>Chat with an AI that detects your emotions in real-time.</p>
      <button onClick={handleStartChat}>Start Chatting</button>
    </div>
  );
}

export default WelcomePage;