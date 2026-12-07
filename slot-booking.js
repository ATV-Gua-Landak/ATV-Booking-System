// 1. Base Configuration (24 ATVs total, operating hours 8:30 AM - 6:00 PM)
const TOTAL_ATV = 24;

const TRACKS = {
  medium: { name: "Track 1 (Medium)", duration: 30, singlePrice: 60, doublePrice: null },
  extreme: { name: "Track 2 (Extreme)", duration: 60, singlePrice: 90, doublePrice: 120 },
  superExtreme: { name: "Track 3 (Super Extreme)", duration: 90, singlePrice: 120, doublePrice: 150 }
};

const TIME_SLOTS = [
  "08:30", "09:30", "10:30", "11:30",
  "13:30", "14:30", "15:30", "16:30", "17:30"
];

// Mock existing bookings (to be connected with Google Sheets backend)
let bookedSlots = {
  "10:30": 24, // Fully booked (disabled grey button)
  "15:30": 20  // 4 ATVs remaining
};

// Current user selection state (accessible for Member 4 summary & WhatsApp integration)
let bookingState = {
  track: "medium",
  trackName: "Track 1 (Medium)",
  date: new Date().toISOString().split("T")[0],
  atvCount: 1,
  paxCount: 1,
  timeSlot: null,
  endTime: "-",
  totalPrice: 60
};

// 2. Match Track Selected from Member 1's sessionStorage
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
    bookingState.trackName = TRACKS[matchedKey].name;

    const dropdown = document.getElementById("preview-track");
    if (dropdown) dropdown.value = matchedKey;
  } catch (err) {
    console.error("Failed to read selectedTrack from sessionStorage:", err);
  }
}

// 3. Calculate Automatic End Time
function calculateEndTime(startTime, durationMins) {
  if (!startTime) return "-";
  const [hours, mins] = startTime.split(":").map(Number);
  const totalMins = hours * 60 + mins + durationMins;
  const endH = String(Math.floor(totalMins / 60) % 24).padStart(2, "0");
  const endM = String(totalMins % 60).padStart(2, "0");
  return `${endH}:${endM}`;
}

// 4. Calculate Estimated Total Price
function calculatePrice(trackKey, atvCount, paxCount) {
  const track = TRACKS[trackKey];
  if (!track.doublePrice) {
    return track.singlePrice * Math.max(atvCount, paxCount);
  }
  const doubleAtvs = Math.max(0, Math.min(atvCount, paxCount - atvCount));
  const singleAtvs = Math.max(0, atvCount - doubleAtvs);
  return (doubleAtvs * track.doublePrice) + (singleAtvs * track.singlePrice);
}

// 5. Render Time Slot Buttons & Remaining ATV Availability
function renderSlots() {
  const slotContainer = document.getElementById("slot-list");
  if (!slotContainer) return;

  slotContainer.innerHTML = TIME_SLOTS.map((slot) => {
    const booked = bookedSlots[slot] || 0;
    const remaining = Math.max(0, TOTAL_ATV - booked);
    const isFull = remaining < bookingState.atvCount;

    if (isFull && bookingState.timeSlot === slot) {
      bookingState.timeSlot = null;
    }

    return `
      <button type="button" 
        class="slot-btn ${bookingState.timeSlot === slot ? "selected" : ""}" 
        ${isFull ? "disabled" : ""} 
        onclick="selectSlot('${slot}')">
        ${slot}
        <span>${isFull ? "Full" : remaining + " ATVs left"}</span>
      </button>
    `;
  }).join("");
}

// 6. Update Time & Price Display UI (Also saves to sessionStorage for Member 4)
function updateBookingUI() {
  const track = TRACKS[bookingState.track];
  bookingState.trackName = track.name;
  bookingState.endTime = calculateEndTime(bookingState.timeSlot, track.duration);
  bookingState.totalPrice = calculatePrice(bookingState.track, bookingState.atvCount, bookingState.paxCount);

  document.getElementById("end-time-display").textContent = bookingState.timeSlot
    ? `${bookingState.timeSlot} - ${bookingState.endTime}`
    : "-";
  document.getElementById("total-price-display").textContent = `RM ${bookingState.totalPrice}`;

  const paxNote = document.getElementById("pax-note");
  if (paxNote) {
    if (!track.doublePrice && bookingState.paxCount > bookingState.atvCount) {
      paxNote.textContent = "Note: Track 1 (Medium) allows 1 rider per ATV only.";
    } else if (track.doublePrice && bookingState.paxCount > bookingState.atvCount) {
      paxNote.textContent = "Add-on 2-passenger rate applied for ATVs shared by 2 riders.";
    } else {
      paxNote.textContent = "1 rider per ATV unit.";
    }
  }

  // Save full slot details in sessionStorage for Member 4
  sessionStorage.setItem("bookingDetails", JSON.stringify(bookingState));
}

// 7. User Input Handlers
function selectTrack(trackKey) {
  if (TRACKS[trackKey]) {
    bookingState.track = trackKey;
    updateBookingUI();
  }
}

function selectSlot(slot) {
  bookingState.timeSlot = slot;
  renderSlots();
  updateBookingUI();
}

document.addEventListener("DOMContentLoaded", () => {
  loadTrackFromMember1();

  const dateInput = document.getElementById("booking-date");
  const atvInput = document.getElementById("atv-count");
  const paxInput = document.getElementById("pax-count");

  dateInput.value = bookingState.date;
  dateInput.min = bookingState.date;

  dateInput.addEventListener("change", (e) => {
    bookingState.date = e.target.value;
    renderSlots();
    updateBookingUI();
  });

  atvInput.addEventListener("input", (e) => {
    bookingState.atvCount = parseInt(e.target.value, 10) || 1;
    renderSlots();
    updateBookingUI();
  });

  paxInput.addEventListener("input", (e) => {
    bookingState.paxCount = parseInt(e.target.value, 10) || 1;
    updateBookingUI();
  });

  renderSlots();
  updateBookingUI();
});
