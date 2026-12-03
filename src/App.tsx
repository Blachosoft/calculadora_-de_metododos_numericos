import React from 'react';
import { CalculatorPage } from './presentation/pages/CalculatorPage';
import { LanguageProvider } from './shared/i18n/LanguageContext';
import { ThemeProvider } from './shared/theme/ThemeContext';
import './index.css';

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <div className="app-root">
          <CalculatorPage />
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default App;
