document.addEventListener("DOMContentLoaded", () => {
  const dateInput = document.getElementById("booking-date");
  const atvInput = document.getElementById("atv-count");
  const paxInput = document.getElementById("pax-count");

  dateInput.value = bookingState.date;
  dateInput.min = bookingState.date;

  dateInput.addEventListener("change", (e) => {
    bookingState.date = e.target.value;
    renderSlots();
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
