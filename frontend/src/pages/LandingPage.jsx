import React from 'react';
import HeroSection from '../components/HeroSection';
import HowItWorks from '../components/HowItWorks';
import PreservationPrinciples from '../components/PreservationPrinciples';
import AboutSection from '../components/AboutSection';

export default function LandingPage({ onOpenWorkspace }) {
  const handleExploreHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main id="main-content" className="space-y-4">
      {/* Hero Section */}
      <HeroSection
        onOpenWorkspace={onOpenWorkspace}
        onExploreHowItWorks={handleExploreHowItWorks}
      />

      {/* 4 Stages: How It Works */}
      <HowItWorks onOpenWorkspace={onOpenWorkspace} />

      {/* Ethical Epigraphical Principles */}
      <PreservationPrinciples />

      {/* About & Historical Legacy */}
      <AboutSection />
    </main>
  );
}
