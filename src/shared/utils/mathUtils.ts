export const formatNumber = (num: number | undefined): string => {
    if (num === undefined || isNaN(num)) return '-';
    if (!isFinite(num)) return num.toString();
    if (Math.abs(num) > 1e12 || (Math.abs(num) < 1e-6 && num !== 0)) {
        return num.toExponential(6);
    }
    return num.toFixed(6);
};

const SUPERSCRIPT_DIGITS: Record<string, string> = {
    '⁰': '0',
    '¹': '1',
    '²': '2',
    '³': '3',
    '⁴': '4',
    '⁵': '5',
    '⁶': '6',
    '⁷': '7',
    '⁸': '8',
    '⁹': '9'
};

export const normalizeExpression = (value: string): string => {
    let normalized = value
        .replace(/[−–—]/g, '-')
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (superscript) =>
            `^${[...superscript].map((digit) => SUPERSCRIPT_DIGITS[digit]).join('')}`
        );

    // Compatibilidad para ln(...) -> log(...) entendible por mathjs
    normalized = normalized.replace(/\bln\s*\(/g, 'log(');

    const equalsIndex = normalized.indexOf('=');
    if (equalsIndex >= 0) {
        const left = normalized.slice(0, equalsIndex).trim();
        const right = normalized.slice(equalsIndex + 1).trim();
        if (right === '') {
            return normalized;
        }
        normalized = right === '0' ? left : `${left} - (${right})`;
    }

    return normalized.replace(/\b([a-zA-Z])(\d+)\b/g, '$1^$2');
};
