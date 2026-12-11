export const getLatestDeliveryDate = (requestedDeliveryDate, today) => {
    const currentDate = today || new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDeliveryDate || "")) return currentDate;

    const requestedDate = new Date(`${requestedDeliveryDate}T00:00:00.000Z`);
    if (Number.isNaN(requestedDate.getTime()) || requestedDate.toISOString().slice(0, 10) !== requestedDeliveryDate) {
        return currentDate;
    }

    requestedDate.setUTCDate(requestedDate.getUTCDate() + 1);
    const latestRequestedDate = requestedDate.toISOString().slice(0, 10);
    return latestRequestedDate < currentDate ? "" : latestRequestedDate;
};

export const isDeliveryOverdue = (requestedDeliveryDate, today) => {
    const currentDate = today || new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDeliveryDate || "")) return false;

    const requestedDate = new Date(`${requestedDeliveryDate}T00:00:00.000Z`);
    if (Number.isNaN(requestedDate.getTime()) || requestedDate.toISOString().slice(0, 10) !== requestedDeliveryDate) {
        return false;
    }

    requestedDate.setUTCDate(requestedDate.getUTCDate() + 1);
    return requestedDate.toISOString().slice(0, 10) < currentDate;
};
