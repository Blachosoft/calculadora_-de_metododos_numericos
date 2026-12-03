import React from 'react';
import { CalculatorLayout } from '../components/calculator/CalculatorLayout';


export const CalculatorPage: React.FC = () => {
    // We can pass the hook values down to the layout if we refactor CalculatorLayout to accept props.
    // Wait, I will refactor CalculatorLayout slightly to accept these props.
    return (
        <div style={{ padding: 0, margin: 0 }}>
            {/* For now, just render layout. I will inject the hook internally in CalculatorLayout or pass as props */}
            <CalculatorLayout />
        </div>
    );
};
