
function selectTrack(trackName, duration, price) {

    // Store selected track information
    const track = {
        name: trackName,
        distance: distance,
        duration: duration,
        price: price
    };

    // Save selected track in browser session
    sessionStorage.setItem(
        "selectedTrack",
        JSON.stringify(track)
    );

    // Display selected track information
    alert(
        "Track Selected Successfully!\n\n" +
        "Track: " + trackName +
        "\nDistance: " + distance +
        "\nDuration: " + duration +
        "\nPrice: RM " + price + " per ATV"
    );

}
