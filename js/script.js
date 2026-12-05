
function selectTrack(trackName, duration, price) {

    // Store selected track information
    const track = {
        name: trackName,
        duration: duration,
        price: price
    };

    // Save track information in browser session
    sessionStorage.setItem(
        "selectedTrack",
        JSON.stringify(track)
    );

    // Display selected track information
    alert(
        "You selected: " + trackName +
        "\nDuration: " + duration + " minutes" +
        "\nPrice: RM " + price + " per ATV"
    );

}
