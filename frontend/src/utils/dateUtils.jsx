export function daysAgo(dateString) {
    const today = new Date();
    const listingDate = new Date(dateString);
    const timeDifference = today - listingDate;
    const daysDifference = Math.floor(timeDifference / (1000 * 60 * 60 * 24));
    return daysDifference;
}