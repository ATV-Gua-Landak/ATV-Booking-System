function selectTrack(trackName, distance, duration, price) {
  if (arguments.length === 3) {
    price = duration;
    duration = distance;
    distance = trackName.includes("1") ? "3 KM" : trackName.includes("2") ? "6 KM" : "8-9 KM";
  }

  const track = {
    name: trackName,
    distance: distance,
    duration: duration,
    price: price
  };

  sessionStorage.setItem("selectedTrack", JSON.stringify(track));

  let trackCode = "medium";
  if (trackName.toLowerCase().includes("super") || trackName.includes("3") || Number(price) === 120) {
    trackCode = "superExtreme";
  } else if (trackName.toLowerCase().includes("extreme") || trackName.includes("2") || Number(price) === 90) {
    trackCode = "extreme";
  }

  window.location.href = `slot-booking.html?track=${trackCode}`;
}
