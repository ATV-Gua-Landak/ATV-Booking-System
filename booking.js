
const translations = {
    en: {
        language: "Language",
        title: "ATV Booking System",
        subtitle: "Book Your Adventure!",
        track: "Select Track",
        chooseTrack: "Choose Track",
        date: "Select Date",
        atv: "Number of ATVs",
        participants: "Number of Participants",
        time: "Select Time Slot",
        chooseTime: "Choose Time",
        calculate: "Calculate Booking",
        summary: "Booking Estimate",
        remaining: "Remaining ATVs: ",
        full: "Fully Booked",
        selectTime: "Please select a time slot",
        endTime: "End Time: ",
        totalPrice: "Total Price: RM",
        error: "Please complete all booking details.",
        unavailable: "Not enough ATVs available in this time slot."
    },

    ms: {
        language: "Bahasa",
        title: "Sistem Tempahan ATV",
        subtitle: "Tempah Pengembaraan Anda!",
        track: "Pilih Trek",
        chooseTrack: "Pilih Trek",
        date: "Pilih Tarikh",
        atv: "Bilangan ATV",
        participants: "Bilangan Peserta",
        time: "Pilih Slot Masa",
        chooseTime: "Pilih Masa",
        calculate: "Kira Tempahan",
        summary: "Anggaran Tempahan",
        remaining: "Baki ATV: ",
        full: "Slot Penuh",
        selectTime: "Sila pilih slot masa",
        endTime: "Masa Tamat: ",
        totalPrice: "Jumlah Harga: RM",
        error: "Sila lengkapkan semua maklumat tempahan.",
        unavailable: "Bilangan ATV tidak mencukupi untuk slot masa ini."
    }
};

// Track information (sample data)
const tracks = {
    trackA: { duration: 60, price: 50 },
    trackB: { duration: 90, price: 70 },
    trackC: { duration: 120, price: 100 }
};

// Sample ATV availability
const availability = {
    "09:00": 24,
    "10:00": 20,
    "11:00": 12,
    "14:00": 0
};

// Current language
let currentLanguage = "en";

// Get translation
function translate(key) {
    return translations[currentLanguage][key];
}

// Change language
document.getElementById("language").addEventListener("change", function() {

    currentLanguage = this.value;

    // Translate all elements
    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.dataset.i18n;
        element.textContent = translate(key);
    });

    updateAvailability();
    updateResultLabels();
});

// Display availability
function updateAvailability() {

    const time = document.getElementById("time").value;
    const message = document.getElementById("availability");

    if (!time) {
        message.textContent = translate("selectTime");
        message.style.color = "";
        return;
    }

    const remaining = availability[time];

    if (remaining === 0) {
        message.textContent = translate("full");
        message.style.color = "red";
    } else {
        message.textContent = translate("remaining") + remaining;
        message.style.color = "green";
    }
}

// Time slot selection
document.getElementById("time").addEventListener("change", function() {
    updateAvailability();
});

// Store calculation results
let bookingResult = null;

// Display translated result labels
function updateResultLabels() {

    if (bookingResult) {
        document.getElementById("endTime").textContent =
            translate("endTime") + bookingResult.endTime;

        document.getElementById("totalPrice").textContent =
            translate("totalPrice") + bookingResult.total;
    }
}

// Calculate booking
function calculateBooking() {

    const track = document.getElementById("track").value;
    const date = document.getElementById("date").value;
    const atv = Number(document.getElementById("atv").value);
    const participants = Number(document.getElementById("participants").value);
    const time = document.getElementById("time").value;

    if (!track || !date || !time ||
        !Number.isInteger(atv) || atv < 1 || atv > 24 ||
        !Number.isInteger(participants) || participants < 1) {

        alert(translate("error"));
        return;
    }

    const remaining = availability[time];

    if (atv > remaining) {
        alert(translate("unavailable"));
        return;
    }

    const duration = tracks[track].duration;
    const price = tracks[track].price;

    const [hours, minutes] = time.split(":").map(Number);

    const startDate = new Date();
    startDate.setHours(hours, minutes, 0, 0);

    const endDate = new Date(
        startDate.getTime() + duration * 60000
    );

    const endTime = endDate.toLocaleTimeString(
        currentLanguage === "ms" ? "ms-MY" : "en-US",
        {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        }
    );

    const total = atv * price;

    bookingResult = {
        endTime: endTime,
        total: total
    };

    updateResultLabels();
}
