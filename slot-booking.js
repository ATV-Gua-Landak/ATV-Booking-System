document.getElementById("end-time-display").textContent = bookingState.timeSlot
    ? ${bookingState.timeSlot} - ${bookingState.endTime}
    : "-";
  document.getElementById("total-price-display").textContent = RM ${bookingState.totalPrice};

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

  // Save full slot details in sessionStorage so Member 4 can read it easily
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
