export const PRICE_PER_KILOGRAM = 50;

export const calculateParcelPrice = (weight) => {
    const numericWeight = Number(weight);
    if (!Number.isFinite(numericWeight) || numericWeight <= 0) return 0;
    return Math.round(numericWeight * PRICE_PER_KILOGRAM * 100) / 100;
};
