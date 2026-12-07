const TOTAL_ATV = 24;
const OPEN_MINUTES = 8 * 60 + 30;  // 08:30
const CLOSE_MINUTES = 18 * 60;     // 18:00

const TRACKS = {
  medium: {
    name: "Track 1 - Medium",
    duration: 30,
    singlePrice: 60,
    doublePrice: 60,
    rateLabel: "RM60 / ATV (1 or 2 pax same price)"
  },
  extreme: {
    name: "Track 2 - Extreme",
    duration: 60,
    singlePrice: 90,
    doublePrice: 120,
    rateLabel: "RM90 (1 pax) | RM120 (2 pax)"
  },
  superExtreme: {
    name: "Track 3 - Super Extreme",
    duration: 90,
    singlePrice: 120,
    doublePrice: 150,
    rateLabel: "RM120 (1 pax) | RM150 (2 pax)"
  }
};

const todayStr = new Date().toISOString().split("T")[0];

// Mock shared fleet bookings across ALL tracks (24 ATVs total pool)
let existingBookings = [
  { date: todayStr, trackName: "Track 1 - Medium", startTime: "09:00", endTime: "09:30", atvUsed: 6 },
  { date: todayStr, trackName: "Track 2 - Extreme", startTime: "09:15", endTime: "10:15", atvUsed: 4 },
  { date: todayStr, trackName: "Track 3 - Super Extreme", startTime: "10:30", endTime: "12:00", atvUsed: 24 }
];

let bookingState = {
  track: "medium",
  trackName: "Track 1 - Medium",
  date: todayStr,
  startTime: "09:00",
  endTime: "09:30",
  atvCount: 1,
  paxCount: 1,
  remainingAtvs: 24,
  isValidSlot: true,
  totalPrice: 60
};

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

function loadTrackFromMember1() {
  const savedData = sessionStorage.getItem("selectedTrack");
  if (!savedData) return;

  try {
    const parsed = JSON.parse(savedData);
    const nameLower = (parsed.name || "").toLowerCase();
    const durStr = String(parsed.duration || "");

    let matchedKey = "medium";
    if (nameLower.includes("super") || nameLower.includes("3") || durStr.includes("90") || durStr.includes("1.5")) {
      matchedKey = "superExtreme";
    } else if (nameLower.includes("extreme") || nameLower.includes("2") || durStr.includes("60") || durStr.includes("1 hour")) {
      matchedKey = "extreme";
    }

    bookingState.track = matchedKey;
    const dropdown = document.getElementById("preview-track");
    if (dropdown) dropdown.value = matchedKey;
  } catch (err) {
    console.error("Failed to load selectedTrack:", err);
  }
}

function getRemainingAtvs(date, startMins, endMins) {
  let overlappingUsed = 0;

  existingBookings.forEach((b) => {
    if (b.date !== date) return;
    const bStart = timeToMinutes(b.startTime);
    const bEnd = timeToMinutes(b.endTime);

    if (startMins < bEnd && endMins > bStart) {
      overlappingUsed += b.atvUsed;
    }
  });

  return Math.max(0, TOTAL_ATV - overlappingUsed);
}

function renderBusySchedule(date) {
  const list = document.getElementById("busy-list");
  if (!list) return;

  const dayBookings = existingBookings.filter((b) => b.date === date);
  if (dayBookings.length === 0) {
    list.innerHTML = "<li>No bookings yet on this date — all 24 ATVs are available.</li>";
    return;
  }

  list.innerHTML = dayBookings
    .map((b) => `<li><strong>${b.startTime} – ${b.endTime}</strong>: ${b.atvUsed} ATVs booked (${b.trackName})</li>`)
    .join("");
}

function calculatePrice(trackKey, atvCount, paxCount) {
  const track = TRACKS[trackKey];
  const doubleAtvs = Math.max(0, Math.min(atvCount, paxCount - atvCount));
  const singleAtvs = Math.max(0, atvCount - doubleAtvs);
  return (doubleAtvs * track.doublePrice) + (singleAtvs * track.singlePrice);
}

function updateBookingUI() {
  const track = TRACKS[bookingState.track];
  bookingState.trackName = track.name;

  document.getElementById("rate-badge").textContent = track.rateLabel;
  renderBusySchedule(bookingState.date);

  // All tracks allow 1 to 2 riders per ATV unit
  const paxInput = document.getElementById("pax-count");
  const maxAllowedPax = bookingState.atvCount * 2;
  paxInput.min = bookingState.atvCount;
  paxInput.max = maxAllowedPax;

  if (bookingState.paxCount < bookingState.atvCount) {
    bookingState.paxCount = bookingState.atvCount;
    paxInput.value = bookingState.paxCount;
  } else if (bookingState.paxCount > maxAllowedPax) {
    bookingState.paxCount = maxAllowedPax;
    paxInput.value = bookingState.paxCount;
  }

  // Time & shared 24-ATV calculation
  const startMins = timeToMinutes(bookingState.startTime);
  const banner = document.getElementById("availability-banner");
  const endTimeDisplay = document.getElementById("end-time-display");
  const proceedBtn = document.getElementById("proceed-btn");

  if (startMins !== null) {
    const endMins = startMins + track.duration;
    bookingState.endTime = minutesToTime(endMins);
    bookingState.remainingAtvs = getRemainingAtvs(bookingState.date, startMins, endMins);

    if (startMins < OPEN_MINUTES || endMins > CLOSE_MINUTES) {
      bookingState.isValidSlot = false;
      endTimeDisplay.textContent = `${bookingState.startTime} → ${bookingState.endTime} (Past 6:00 PM)`;
      banner.className = "status-banner status-error";
      banner.textContent = `Operating hours are 8:30 AM – 6:00 PM. Please select an earlier start time for ${track.name}.`;
    } else if (bookingState.atvCount > bookingState.remainingAtvs) {
      bookingState.isValidSlot = false;
      endTimeDisplay.textContent = `${bookingState.startTime} → ${bookingState.endTime}`;
      banner.className = "status-banner status-error";
      banner.textContent = `Not enough ATVs available across all tracks for ${bookingState.startTime}–${bookingState.endTime}. Only ${bookingState.remainingAtvs} of ${TOTAL_ATV} ATVs left.`;
    } else {
      bookingState.isValidSlot = true;
      endTimeDisplay.textContent = `${bookingState.startTime} → ${bookingState.endTime} (${track.duration} mins)`;
      banner.className = "status-banner status-ok";
      banner.textContent = `Available: ${bookingState.remainingAtvs} of ${TOTAL_ATV} ATVs remaining across all tracks for ${bookingState.startTime}–${bookingState.endTime}.`;
    }
  }

  proceedBtn.disabled = !bookingState.isValidSlot;

  // Price & rider breakdown
  bookingState.totalPrice = calculatePrice(bookingState.track, bookingState.atvCount, bookingState.paxCount);
  document.getElementById("total-price-display").textContent = `RM ${bookingState.totalPrice}`;

  const paxNote = document.getElementById("pax-note");
  const doubleAtvs = Math.max(0, Math.min(bookingState.atvCount, bookingState.paxCount - bookingState.atvCount));
  const singleAtvs = bookingState.atvCount - doubleAtvs;

  if (bookingState.track === "medium") {
    paxNote.textContent = `${bookingState.atvCount} ATV(s) × RM60 (${bookingState.paxCount} pax — same rate for 1 or 2 riders)`;
  } else {
    paxNote.textContent = `${singleAtvs} single ATV (RM${track.singlePrice}) + ${doubleAtvs} 2-rider ATV (RM${track.doublePrice})`;
  }

  sessionStorage.setItem("bookingDetails", JSON.stringify(bookingState));
}

document.addEventListener("DOMContentLoaded", () => {
  loadTrackFromMember1();

  const trackSelect = document.getElementById("preview-track");
  const dateInput = document.getElementById("booking-date");
  const timeInput = document.getElementById("start-time");
  const atvInput = document.getElementById("atv-count");
  const paxInput = document.getElementById("pax-count");
  const proceedBtn = document.getElementById("proceed-btn");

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

  proceedBtn.addEventListener("click", () => {
    if (!bookingState.isValidSlot) return;
    sessionStorage.setItem("bookingDetails", JSON.stringify(bookingState));
    alert(
      `Slot Confirmed!\n\n` +
      `Track: ${bookingState.trackName}\n` +
      `Date: ${bookingState.date}\n` +
      `Time: ${bookingState.startTime} - ${bookingState.endTime}\n` +
      `ATVs: ${bookingState.atvCount} unit(s) | Pax: ${bookingState.paxCount}\n` +
      `Total: RM ${bookingState.totalPrice}\n\n` +
      `(Ready to link to Member 3's Customer Form page)`
    );
  });

  updateBookingUI();
});
