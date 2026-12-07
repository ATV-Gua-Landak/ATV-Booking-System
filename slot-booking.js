// 1. Base Configuration (24 ATVs shared across all tracks, operating hours 8:30 AM - 6:00 PM)
const TOTAL_ATV = 24;
const OPEN_MINUTES = 8 * 60 + 30;  // 08:30 (510 mins)
const CLOSE_MINUTES = 18 * 60;     // 18:00 (1080 mins)

const TRACKS = {
  medium: { name: "Track 1 (Medium)", duration: 30, singlePrice: 60, doublePrice: null },
  extreme: { name: "Track 2 (Extreme)", duration: 60, singlePrice: 90, doublePrice: 120 },
  superExtreme: { name: "Track 3 (Super Extreme)", duration: 90, singlePrice: 120, doublePrice: 150 }
};

// Mock existing bookings across ALL tracks (to be connected with Google Sheets backend)
let existingBookings = [
  { date: new Date().toISOString().split("T")[0], track: "medium", startTime: "09:00", endTime: "09:30", atvUsed: 6 },
  { date: new Date().toISOString().split("T")[0], track: "extreme", startTime: "09:15", endTime: "10:15", atvUsed: 4 },
  { date: new Date().toISOString().split("T")[0], track: "superExtreme", startTime: "10:30", endTime: "12:00", atvUsed: 24 }
];

// Current user selection state (saved to sessionStorage for Member 4)
let bookingState = {
  track: "medium",
  trackName: "Track 1 (Medium)",
  date: new Date().toISOString().split("T")[0],
  startTime: "09:00",
  endTime: "09:30",
  atvCount: 1,
  paxCount: 1,
  remainingAtvs: 24,
  isValidSlot: true,
  totalPrice: 60
};

// 2. Helper: Convert "HH:MM" to minutes from midnight & back
function timeToMinutes(timeStr) {
  if (!timeStr || !timeStr.includes(":")) return null;
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

function minutesToTime(totalMins) {
  const h = String(Math.floor(totalMins / 60) % 24).padStart(2, "0");
  const m = String(totalMins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

// 3. Load Track Selected from Member 1's sessionStorage
function loadTrackFromMember1() {
  const savedData = sessionStorage.getItem("selectedTrack");
  if (!savedData) return;

  try {
    const parsed = JSON.parse(savedData);
    const nameLower = (parsed.name || "").toLowerCase();
    const durStr = String(parsed.duration || "");

    let matchedKey = "medium";
    if (nameLower.includes("super") || nameLower.includes("3") || durStr.includes("90") || durStr.includes("1.30") || durStr.includes("1.5")) {
      matchedKey = "superExtreme";
    } else if (nameLower.includes("extreme") || nameLower.includes("2") || durStr.includes("60") || durStr.includes("1 hour")) {
      matchedKey = "extreme";
    }

    bookingState.track = matchedKey;
    const dropdown = document.getElementById("preview-track");
    if (dropdown) dropdown.value = matchedKey;
  } catch (err) {
    console.error("Failed to read selectedTrack:", err);
  }
}

// 4. Calculate Remaining ATVs Across ALL Tracks for Overlapping Time Window
function getRemainingAtvs(date, startMins, endMins) {
  let overlappingUsed = 0;

  existingBookings.forEach((b) => {
    if (b.date !== date) return;
    const bStart = timeToMinutes(b.startTime);
    const bEnd = timeToMinutes(b.endTime);

    // Check if booking time intervals overlap
    if (startMins < bEnd && endMins > bStart) {
      overlappingUsed += b.atvUsed;
    }
  });

  return Math.max(0, TOTAL_ATV - overlappingUsed);
}

// 5. Calculate Exact Price Based on Track, ATVs, and Pax
function calculatePrice(trackKey, atvCount, paxCount) {
  const track = TRACKS[trackKey];

  // Track 1: 1 rider per ATV only (RM60/ATV)
  if (!track.doublePrice) {
    return track.singlePrice * atvCount;
  }

  // Track 2 & Track 3: Up to 2 riders per ATV
  const doubleAtvs = Math.max(0, Math.min(atvCount, paxCount - atvCount));
  const singleAtvs = Math.max(0, atvCount - doubleAtvs);
  return (doubleAtvs * track.doublePrice) + (singleAtvs * track.singlePrice);
}

// 6. Master UI & Calculation Update
function updateBookingUI() {
  const track = TRACKS[bookingState.track];
  bookingState.trackName = track.name;

  // Enforce logical participant limits based on selected track & ATV count
  const paxInput = document.getElementById("pax-count");
  const maxAllowedPax = track.doublePrice ? bookingState.atvCount * 2 : bookingState.atvCount;
  paxInput.min = bookingState.atvCount;
  paxInput.max = maxAllowedPax;

  if (bookingState.paxCount < bookingState.atvCount) {
    bookingState.paxCount = bookingState.atvCount;
    paxInput.value = bookingState.paxCount;
  } else if (bookingState.paxCount > maxAllowedPax) {
    bookingState.paxCount = maxAllowedPax;
    paxInput.value = bookingState.paxCount;
  }

  // Calculate start & end time
  const startMins = timeToMinutes(bookingState.startTime);
  const banner = document.getElementById("availability-banner");
  const endTimeDisplay = document.getElementById("end-time-display");

  if (startMins !== null) {
    const endMins = startMins + track.duration;
    bookingState.endTime = minutesToTime(endMins);
    bookingState.remainingAtvs = getRemainingAtvs(bookingState.date, startMins, endMins);

    // Validate operating hours (8:30 AM - 6:00 PM) & shared 24 ATV pool
    if (startMins < OPEN_MINUTES || endMins > CLOSE_MINUTES) {
      bookingState.isValidSlot = false;
      endTimeDisplay.textContent = `${bookingState.startTime} - ${bookingState.endTime} (Exceeds 6:00 PM)`;
      banner.style.background = "#fee2e2";
      banner.style.color = "#991b1b";
      banner.textContent = `Operating hours are 8:30 AM - 6:00 PM. Please choose an earlier start time for ${track.name}.`;
    } else if (bookingState.atvCount > bookingState.remainingAtvs) {
      bookingState.isValidSlot = false;
      endTimeDisplay.textContent = `${bookingState.startTime} - ${bookingState.endTime}`;
      banner.style.background = "#fee2e2";
      banner.style.color = "#991b1b";
      banner.textContent = `Insufficient ATVs across all tracks for ${bookingState.startTime} - ${bookingState.endTime}. Only ${bookingState.remainingAtvs} of ${TOTAL_ATV} ATVs remaining.`;
    } else {
      bookingState.isValidSlot = true;
      endTimeDisplay.textContent = `${bookingState.startTime} - ${bookingState.endTime}`;
      banner.style.background = "#e8f5e9";
      banner.style.color = "#1b5e20";
      banner.textContent = `Available: ${bookingState.remainingAtvs} of ${TOTAL_ATV} ATVs remaining across all tracks for ${bookingState.startTime} - ${bookingState.endTime}.`;
    }
  }

  // Calculate & display accurate total price
  bookingState.totalPrice = calculatePrice(bookingState.track, bookingState.atvCount, bookingState.paxCount);
  document.getElementById("total-price-display").textContent = `RM ${bookingState.totalPrice}`;

  // Update participant hint text
  const paxNote = document.getElementById("pax-note");
  if (!track.doublePrice) {
    paxNote.textContent = `Track 1 (Medium) allows 1 rider per ATV only (${bookingState.atvCount} ATV = ${bookingState.paxCount} pax).`;
  } else {
    const doubleAtvs = Math.max(0, Math.min(bookingState.atvCount, bookingState.paxCount - bookingState.atvCount));
    const singleAtvs = bookingState.atvCount - doubleAtvs;
    paxNote.textContent = `${singleAtvs} single-rider ATV (RM${track.singlePrice}) + ${doubleAtvs} 2-rider ATV (RM${track.doublePrice}).`;
  }

  // Save updated state in sessionStorage for Member 4
  sessionStorage.setItem("bookingDetails", JSON.stringify(bookingState));
}

// 7. Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  loadTrackFromMember1();

  const trackSelect = document.getElementById("preview-track");
  const dateInput = document.getElementById("booking-date");
  const timeInput = document.getElementById("start-time");
  const atvInput = document.getElementById("atv-count");
  const paxInput = document.getElementById("pax-count");

  // Sync dropdown value to state immediately
  bookingState.track = trackSelect.value;

  dateInput.value = bookingState.date;
  dateInput.min = bookingState.date;

  trackSelect.addEventListener("change", (e) => {
    bookingState.track = e.target.value;
    updateBookingUI();
  });

  dateInput.addEventListener("change", (e) => {
    bookingState.date = e.target.value;
    updateBookingUI();
  });

  timeInput.addEventListener("change", (e) => {
    bookingState.startTime = e.target.value;
    updateBookingUI();
  });

  atvInput.addEventListener("input", (e) => {
    let val = parseInt(e.target.value, 10) || 1;
    if (val > TOTAL_ATV) val = TOTAL_ATV;
    if (val < 1) val = 1;
    bookingState.atvCount = val;
    updateBookingUI();
  });

  paxInput.addEventListener("input", (e) => {
    bookingState.paxCount = parseInt(e.target.value, 10) || 1;
    updateBookingUI();
  });

  updateBookingUI();
});
