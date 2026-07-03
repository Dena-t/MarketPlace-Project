export const formatCurrency = (amount, locale = 'en-US', currency = 'CAD') => {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currency,
    }).format(amount);
};