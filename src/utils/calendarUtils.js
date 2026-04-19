export const VENUES = ["A4 Multimedia Room", "A8 Auditorium"];

export const formatDate = (date) => {
    if (!date) return "";

    let d;
    if (typeof date === 'string') {
        // If it's an ISO string (YYYY-MM-DD...), extract the parts directly to avoid TZ shifts
        if (date.includes('T')) {
            const [year, month, day] = date.split('T')[0].split('-');
            return `${year}-${month}-${day}`;
        }
        // If it's already YYYY-MM-DD
        if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return date;
        }
        d = new Date(date);
    } else {
        d = new Date(date);
    }

    if (isNaN(d.getTime())) return "";

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

/**
 * Checks if a date is the last Sunday of the month.
 */
export const isLastSundayOfMonth = (date) => {
    const d = new Date(date);
    // Sunday is 0
    if (d.getDay() !== 0) return false;

    const month = d.getMonth();
    const nextWeek = new Date(d);
    nextWeek.setDate(d.getDate() + 7);

    // If adding 7 days changes the month, it's the last Sunday
    return nextWeek.getMonth() !== month;
};

/**
 * Checks if a date is Sinhala & Tamil New Year (April 13-14).
 */
export const isNewYearHoliday = (date) => {
    const d = new Date(date);
    const month = d.getMonth(); // 3 is April
    const day = d.getDate();
    return month === 3 && (day === 13 || day === 14);
};

/**
 * Returns the state of a date for the shared calendar shading.
 * - 'blocked' (Red): Both venues are fully booked or have pending requests.
 * - 'pending' (Yellow): Only one venue is taken (approved or pending), the other is free.
 * - 'available' (None/Default): Both venues are free.
 */
export const getCalendarState = (allEvents, date) => {
    if (isNewYearHoliday(date)) return "holiday";
    if (isLastSundayOfMonth(date)) return "maintenance";

    const formattedDate = formatDate(date);
    // Include all active booking states
    const eventsOnDay = allEvents.filter(e => formatDate(e.event_date) === formattedDate && (e.status === 'approved' || e.status === 'pending' || e.status === 'payment_required' || e.status === 'payment_uploaded' || e.status === 'admin_blocked'));

    if (eventsOnDay.length === 0) return "available";

    // Check unique venues taken
    const takenVenues = new Set();
    eventsOnDay.forEach(e => {
        if (e.venue === "Both") {
            VENUES.forEach(v => takenVenues.add(v));
        } else {
            takenVenues.add(e.venue);
        }
    });

    if (takenVenues.size >= VENUES.length) {
        return "blocked"; // All venues are occupied
    }

    return "pending"; // Only some venues are taken
};

/**
 * Checks if a specific venue is available on a given date.
 */
export const isVenueAvailable = (allEvents, date, venue) => {
    if (isNewYearHoliday(date)) return false;
    const formattedDate = formatDate(date);
    
    // A venue is "taken" if:
    // 1. There is an active request (approved, pending, or in-payment) for this specific venue
    // 2. There is an admin block for this specific venue
    // 3. There is an admin block for "Both" venues
    return !allEvents.some(e => 
        formatDate(e.event_date) === formattedDate && 
        (e.venue === venue || e.venue === "Both") && 
        ['approved', 'pending', 'payment_required', 'payment_uploaded', 'admin_blocked'].includes(e.status)
    );
};
