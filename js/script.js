function selectTrack(trackName, distance, duration, price) {
  // Fallback if HTML only passed 3 arguments (trackName, duration, price)
  if (arguments.length === 3) {
    price = duration;
    duration = distance;
    distance = trackName.includes("1") ? "3 KM" : trackName.includes("2") ? "6 KM" : "8-9 KM";
  }

  // Store selected track information
  const track = {
    name: trackName,
    distance: distance,
    duration: duration,
    price: price
  };

  // Save selected track in browser session
  sessionStorage.setItem("selectedTrack", JSON.stringify(track));

  // Display selected track information
  alert(
    "Track Selected Successfully!\n\n" +
    "Track: " + trackName +
    "\nDistance: " + distance +
    "\nDuration: " + duration +
    "\nPrice: RM " + price + " per ATV"
  );

  // Redirect to slot-booking page
  window.location.href = "slot-booking.html";
}
