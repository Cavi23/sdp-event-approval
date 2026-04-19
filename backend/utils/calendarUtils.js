const VENUES = ["A4 Multimedia Room", "A8 Auditorium"];

const formatDate = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

/**
 * Returns deterministic mock events for global calendar consistency.
 * This ensures every dashboard sees the same "blocked" and "pending" dates.
 */
const getDeterministicMockEvents = () => {
    const mockEvents = [];
    const now = new Date();

    // Generate for current month AND next month
    for (let monthOffset = 0; monthOffset <= 1; monthOffset++) {
        const year = now.getFullYear();
        const month = now.getMonth() + monthOffset;
        const adjustedYear = month > 11 ? year + 1 : year;
        const adjustedMonth = month > 11 ? month - 12 : month;

        // Use a simple deterministic seed based on year+month
        const seed = adjustedYear * 100 + adjustedMonth;

        const seededRand = (n) => {
            const x = Math.sin(seed + n) * 10000;
            return x - Math.floor(x);
        };

        // 5 blocked days (both venues)
        for (let i = 0; i < 5; i++) {
            const day = Math.floor(seededRand(i * 3) * 26) + 2;
            const dateStr = formatDate(new Date(adjustedYear, adjustedMonth, day));
            VENUES.forEach(venue => {
                mockEvents.push({
                    id: `mock-blocked-${adjustedYear}-${adjustedMonth}-${day}-${venue}`,
                    title: "Booked",
                    event_date: dateStr,
                    venue: venue,
                    status: 'approved'
                });
            });
        }

        // 5 pending days (one venue)
        for (let i = 0; i < 5; i++) {
            const day = Math.floor(seededRand(i * 5 + 100) * 26) + 2;
            const dateStr = formatDate(new Date(adjustedYear, adjustedMonth, day));
            const venue = VENUES[Math.floor(seededRand(i * 11 + 200) * VENUES.length)];
            mockEvents.push({
                id: `mock-pending-${adjustedYear}-${adjustedMonth}-${day}-${venue}`,
                title: "Partial",
                event_date: dateStr,
                venue: venue,
                status: 'pending'
            });
        }
    }

    return mockEvents;
};

module.exports = { getDeterministicMockEvents };
