/********************************************
 * ATV BOOKING SYSTEM
 * Backend: Google Apps Script
 * Database: Google Sheets
 ********************************************/

// SECTION 1: DATABASE CONFIGURATION

const CONFIG = {
  BOOKING_SHEET: "Bookings",
  SETTINGS_SHEET: "Settings",
  TOTAL_ATV_KEY: "TOTAL_ATV",
  OPENING_TIME_KEY: "OPENING_TIME",
  CLOSING_TIME_KEY: "CLOSING_TIME"
};

// SECTION 2: CONNECT TO GOOGLE SPREADSHEET

function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

// SECTION 3: GET SHEET BY NAME

function getSheet(sheetName) {

  const spreadsheet = getSpreadsheet();
  const sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    throw new Error("Sheet not found: " + sheetName);
  }
  return sheet;
}

// SECTION 4: READ SETTINGS

function getSetting(key) {

  const sheet = getSheet(CONFIG.SETTINGS_SHEET);
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {

    const settingName = String(data[i][0]).trim();

    if (settingName === key) {
      return data[i][1];
    }
  }
  throw new Error("Setting not found: " + key);
}

// SECTION 5: READ TIME SETTINGS

function getSettingTime(key) {
  const sheet = getSheet(CONFIG.SETTINGS_SHEET);

  // Read displayed values instead of internal Date objects
  const data = sheet.getDataRange().getDisplayValues();

  for (let i = 1; i < data.length; i++) {
    const settingName = String(data[i][0]).trim();

    if (settingName === key) {

      const value = String(data[i][1]).trim();

      const match = value.match(
        /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i
      );

      if (!match) {
        throw new Error("Invalid time setting: " + key);
      }

      let hours = Number(match[1]);
      const minutes = Number(match[2]);
      const period = match[3];

      if (minutes > 59) {
        throw new Error("Invalid minutes: " + key);
      }

      if (period) {

        if (hours < 1 || hours > 12) {
          throw new Error("Invalid hour: " + key);
        }

        if (period.toUpperCase() === "PM" && hours !== 12) {
          hours += 12;
        }

        if (period.toUpperCase() === "AM" && hours === 12) {
          hours = 0;
        }

      } else if (hours > 23) {
        throw new Error("Invalid hour: " + key);
      }

      return String(hours).padStart(2, "0") +
        ":" +
        String(minutes).padStart(2, "0");
    }
  }
  throw new Error("Setting not found: " + key);
}

// SECTION 6: VERIFY BOOKING SHEET HEADERS

function validateBookingHeaders() {

  const expectedHeaders = [
    "BookingID",
    "CustomerName",
    "WhatsApp",
    "Package",
    "BookingDate",
    "StartTime",
    "EndTime",
    "ATVQuantity",
    "Participants",
    "TotalPrice",
    "Status",
    "Timestamp"
  ];

  const sheet = getSheet(CONFIG.BOOKING_SHEET);

  const actualHeaders = sheet
    .getRange(1, 1, 1, expectedHeaders.length)
    .getDisplayValues()[0]
    .map(header => header.trim());

  for (let i = 0; i < expectedHeaders.length; i++) {

    if (actualHeaders[i] !== expectedHeaders[i]) {

      throw new Error(
        "Incorrect column " + (i + 1) +
        ". Expected: " + expectedHeaders[i] +
        ", Found: " + actualHeaders[i]
      );
    }
  }
  return true;
}

// SECTION 7: TEST DATABASE CONNECTION

function testDatabaseSetup() {

  const spreadsheet = getSpreadsheet();

  Logger.log(
    "Connected Spreadsheet: " + spreadsheet.getName()
  );

  Logger.log(
    "Bookings Sheet: " +
    getSheet(CONFIG.BOOKING_SHEET).getName()
  );

  Logger.log(
    "Settings Sheet: " +
    getSheet(CONFIG.SETTINGS_SHEET).getName()
  );

  validateBookingHeaders();

  Logger.log("Booking headers: PASSED");

  Logger.log(
    "Total ATV: " +
    getSetting(CONFIG.TOTAL_ATV_KEY)
  );

  Logger.log(
    "Opening Time: " +
    getSettingTime(CONFIG.OPENING_TIME_KEY)
  );

  Logger.log(
    "Closing Time: " +
    getSettingTime(CONFIG.CLOSING_TIME_KEY)
  );

  Logger.log("DATABASE SETUP SUCCESSFUL!");
}

// SECTION 8: PACKAGE CONFIGURATION


function getPackageDetails(packageName) {

  const packages = {

    "Medium": {
      duration: 30,
      priceOneRider: 60,
      priceTwoRiders: 60
    },

    "Extreme": {
      duration: 60,
      priceOneRider: 90,
      priceTwoRiders: 120
    },

    "Super Extreme": {
      duration: 90,
      priceOneRider: 120,
      priceTwoRiders: 150
    }

  };

  const selectedPackage = packages[packageName];

  if (!selectedPackage) {
    throw new Error("Invalid package selected.");
  }

  return selectedPackage;
}

// SECTION 9: GENERATE UNIQUE BOOKING ID

function generateBookingID() {

  const date = Utilities.formatDate(
    new Date(),
    "Asia/Kuala_Lumpur",
    "yyyyMMdd"
  );

  const uniqueCode = Utilities.getUuid()
    .replace(/-/g, "")
    .substring(0, 6)
    .toUpperCase();

  return "ATV-" + date + "-" + uniqueCode;
}

// SECTION 10: TEST PACKAGE & BOOKING ID

function testPackageAndBookingID() {

  // Test package information
  Logger.log("===== PACKAGE TEST =====");

  const medium = getPackageDetails("Medium");
  Logger.log("Medium: " + JSON.stringify(medium));

  const extreme = getPackageDetails("Extreme");
  Logger.log("Extreme: " + JSON.stringify(extreme));

  const superExtreme = getPackageDetails("Super Extreme");
  Logger.log("Super Extreme: " + JSON.stringify(superExtreme));

  // Test Booking ID generation
  Logger.log("===== BOOKING ID TEST =====");

  const id1 = generateBookingID();
  const id2 = generateBookingID();
  const id3 = generateBookingID();

  Logger.log("Booking ID 1: " + id1);
  Logger.log("Booking ID 2: " + id2);
  Logger.log("Booking ID 3: " + id3);

  const uniqueIDs = new Set([id1, id2, id3]);

  Logger.log(
    "All IDs are unique: " +
    (uniqueIDs.size === 3)
  );
}

// SECTION 11: TIME CONVERSION

function timeToMinutes(time) {

  const value = String(time).trim().toUpperCase();

  const match = value.match(
    /^(\d{1,2}):([0-5]\d)\s*(AM|PM)?$/
  );

  if (!match) {
    throw new Error("Invalid time format: " + value);
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (match[3]) {

    if (hours < 1 || hours > 12) {
      throw new Error("Invalid time: " + value);
    }

    if (match[3] === "PM" && hours !== 12) {
      hours += 12;
    }

    if (match[3] === "AM" && hours === 12) {
      hours = 0;
    }

  } else if (hours > 23) {

    throw new Error("Invalid time: " + value);

  }
  return hours * 60 + minutes;
}

// SECTION 12: NORMALIZE BOOKING DATE

function normalizeBookingDate(date) {

  if (date instanceof Date) {

    return Utilities.formatDate(
      date,
      "Asia/Kuala_Lumpur",
      "yyyy-MM-dd"
    );
  }

  const value = String(date).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Invalid booking date.");
  }
  return value;
}

// SECTION 13: CHECK AVAILABLE ATV

function getAvailableATV(date, startTime, endTime) {

  const totalATV = Number(
    getSetting(CONFIG.TOTAL_ATV_KEY)
  );

  const requestedDate = normalizeBookingDate(date);
  const requestedStart = timeToMinutes(startTime);
  const requestedEnd = timeToMinutes(endTime);

  if (
    !Number.isInteger(totalATV) ||
    totalATV < 1 ||
    requestedStart >= requestedEnd ||
    requestedEnd > 1440
  ) {
    throw new Error("Invalid availability request.");
  }

  const sheet = getSheet(CONFIG.BOOKING_SHEET);
  const lastRow = sheet.getLastRow();

  if (lastRow < 2) {
    return totalATV;
  }

  // Read booking information in bulk
  const data = sheet.getRange(
    2, 1, lastRow - 1, 12
  ).getValues();

  // Read displayed start and end times
  const timeData = sheet.getRange(
    2, 6, lastRow - 1, 2
  ).getDisplayValues();

  const events = [];

  for (let i = 0; i < data.length; i++) {

    const row = data[i];

    const bookingID = String(row[0]).trim();

    const status = String(row[10])
      .trim()
      .toLowerCase();

    // Ignore empty or inactive booking rows
    if (!bookingID) {
      continue;
    }

    if (!["pending", "confirmed"].includes(status)) {
      continue;
    }

    // Check booking date only for active bookings
    const bookingDate = normalizeBookingDate(row[4]);

    if (bookingDate !== requestedDate) {
      continue;
    }

    const quantity = Number(row[7]);

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error(
        "Invalid ATV quantity in booking row " + (i + 2)
      );
    }

    const existingStart = timeToMinutes(timeData[i][0]);
    const existingEnd = timeToMinutes(timeData[i][1]);

    if (existingStart >= existingEnd) {
      throw new Error(
        "Invalid booking time in row " + (i + 2)
      );
    }

    // Check whether the existing booking overlaps
    if (
      existingEnd <= requestedStart ||
      existingStart >= requestedEnd
    ) {
      continue;
    }

    const overlapStart = Math.max(
      existingStart,
      requestedStart
    );

    const overlapEnd = Math.min(
      existingEnd,
      requestedEnd
    );

    events.push({
      time: overlapStart,
      change: quantity
    });

    events.push({
      time: overlapEnd,
      change: -quantity
    });
  }

  // Process ending bookings before starting bookings
  events.sort((a, b) =>
    a.time - b.time || a.change - b.change
  );

  let activeATV = 0;
  let peakATV = 0;

  for (const event of events) {

    activeATV += event.change;

    peakATV = Math.max(
      peakATV,
      activeATV
    );
  }

  return Math.max(0, totalATV - peakATV);
}

function testATVAvailability() {

  const result = getAvailableATV(
    "2026-12-10",
    "09:00",
    "09:30"
  );

  Logger.log("===== ATV AVAILABILITY TEST =====");
  Logger.log("Total ATV: 24");
  Logger.log("Available ATV: " + result);
  Logger.log("Availability test completed.");
}

function testOverlappingAvailability() {

  const result = getAvailableATV(
    "2026-12-10",
    "09:15",
    "09:45"
  );

  Logger.log("===== OVERLAPPING TEST =====");
  Logger.log("Existing booking: 09:00 - 09:30");
  Logger.log("Requested slot: 09:15 - 09:45");
  Logger.log("Expected available ATV: 22");
  Logger.log("Actual available ATV: " + result);

  if (result === 22) {
    Logger.log("OVERLAPPING TEST: PASSED");
  } else {
    Logger.log("OVERLAPPING TEST: FAILED");
  }
}

function suggestAlternativeSlots(
  date,
  requestedStartTime,
  packageName,
  requestedQuantity
) {

  const packageDetails = getPackageDetails(packageName);
  const duration = packageDetails.duration;

  const quantity = Number(requestedQuantity);

  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Invalid ATV quantity.");
  }

  const requestedStart = timeToMinutes(requestedStartTime);

  const openingTime = timeToMinutes(
    getSettingTime(CONFIG.OPENING_TIME_KEY)
  );

  const closingTime = timeToMinutes(
    getSettingTime(CONFIG.CLOSING_TIME_KEY)
  );

  const suggestions = [];

  for (
    let start = openingTime;
    start + duration <= closingTime;
    start += 30
  ) {

    // Exclude the originally requested time
    if (start === requestedStart) {
      continue;
    }

    const end = start + duration;

    const startTime =
      String(Math.floor(start / 60)).padStart(2, "0") +
      ":" +
      String(start % 60).padStart(2, "0");

    const endTime =
      String(Math.floor(end / 60)).padStart(2, "0") +
      ":" +
      String(end % 60).padStart(2, "0");

    const availableATV = getAvailableATV(
      date,
      startTime,
      endTime
    );

    if (availableATV >= quantity) {

      suggestions.push({
        startTime: startTime,
        endTime: endTime,
        availableATV: availableATV
      });
    }
  }

  // Return up to five alternative slots
  return suggestions.slice(0, 5);
}

function testAlternativeSlots() {

  const result = suggestAlternativeSlots(
    "2026-12-10",
    "09:00",
    "Medium",
    3
  );

  Logger.log("===== ALTERNATIVE SLOT TEST =====");
  Logger.log(JSON.stringify(result, null, 2));

  if (result.length > 0) {
    Logger.log("Alternative slots found: " + result.length);
  } else {
    Logger.log("No alternative slots found.");
  }
}

// SECTION 14: SAVE CUSTOMER BOOKING

function saveBooking(booking) {

  const lock = LockService.getScriptLock();

  lock.waitLock(30000);

  try {
    // 1. Validate booking data
    if (!booking || typeof booking !== "object") {
      throw new Error("Invalid booking information.");
    }

    const customerName = String(
      booking.customerName || ""
    ).trim();

    const whatsapp = String(
      booking.whatsapp || ""
    ).trim();

    const packageName = String(
      booking.packageName || ""
    ).trim();

    const bookingDate = normalizeBookingDate(
      booking.bookingDate
    );

    const startTime = String(
      booking.startTime || ""
    ).trim();

    const atvQuantity = Number(
      booking.atvQuantity
    );

    const participants = Number(
      booking.participants
    );

    const paymentMethod = String(
      booking.paymentMethod || "Cash"
    ).trim();

    if (!customerName) {
      throw new Error("Customer name is required.");
    }

    if (!/^[+\d][\d\s-]{7,19}$/.test(whatsapp)) {
      throw new Error("Invalid WhatsApp number.");
    }

    if (
      !Number.isInteger(atvQuantity) ||
      atvQuantity < 1 ||
      atvQuantity > 24
    ) {
      throw new Error("Invalid ATV quantity.");
    }

    if (
      !Number.isInteger(participants) ||
      participants < 1
    ) {
      throw new Error("Invalid participant quantity.");
    }

    if (
      participants < atvQuantity ||
      participants > atvQuantity * 2
    ) {
      throw new Error(
        "Each ATV must have between 1 and 2 riders."
  );
}

    if (!["Cash", "QR"].includes(paymentMethod)) {
      throw new Error("Invalid payment method.");
    }

    // 2. Get package information
    const packageDetails = getPackageDetails(
      packageName
    );

    const duration = packageDetails.duration;

    // 3. Calculate end time
    const startMinutes = timeToMinutes(startTime);
    if (
      startMinutes === null ||
      !Number.isInteger(startMinutes)
    ) {
      throw new Error("Invalid booking start time.");
    }

    const endMinutes = startMinutes + duration;

    const openingTime = timeToMinutes(
      getSettingTime(CONFIG.OPENING_TIME_KEY)
    );

    const closingTime = timeToMinutes(
      getSettingTime(CONFIG.CLOSING_TIME_KEY)
    );

    if (
      startMinutes < openingTime ||
      endMinutes > closingTime
    ) {
      throw new Error(
        "Booking is outside operating hours."
      );
    }

    if (startMinutes % 30 !== 0) {
      throw new Error(
        "Booking must start at a 30-minute interval."
      );
    }

    const endTime =
      String(Math.floor(endMinutes / 60)).padStart(2, "0") +
      ":" +
      String(endMinutes % 60).padStart(2, "0");

    // 4. Check ATV availability
    const availableATV = getAvailableATV(
      bookingDate,
      startTime,
      endTime
    );

    if (atvQuantity > availableATV) {
      throw new Error(
        "Not enough ATVs available. Remaining: " +
        availableATV
      );
    }

    // 5. Calculate total price
    // Calculate rider allocation
    const doubleATVs = Math.min(
      atvQuantity,
      participants - atvQuantity
    );

    const singleATVs = atvQuantity - doubleATVs;

    // Calculate price according to package and rider allocation
    const totalPrice =
      (singleATVs * packageDetails.priceOneRider) +
      (doubleATVs * packageDetails.priceTwoRiders);

    // 6. Generate Unique Booking ID
    const bookingID = generateBookingID();

    // 7. Prepare booking data
    const sheet = getSheet(CONFIG.BOOKING_SHEET);

    const bookingData = [

      bookingID,
      customerName,
      whatsapp,
      packageName,
      bookingDate,
      startTime,
      endTime,
      atvQuantity,
      participants,
      totalPrice,
      "Pending",
      new Date()

    ];

    // 8. Save to Google Sheets
    const nextRow = sheet.getLastRow() + 1;

    sheet.getRange(
      nextRow,
      1,
      1,
      bookingData.length
    ).setValues([bookingData]);

    // Ensure the booking is written before releasing the lock
    SpreadsheetApp.flush();

    // 9. Return booking confirmation
    return {

      success: true,
      message: "Booking saved successfully.",
      bookingID: bookingID,
      endTime: endTime,
      totalPrice: totalPrice,
      status: "Pending"

    };
  } finally {

    lock.releaseLock();
  }
}

// SECTION 15: TEST SAVE BOOKING

function testSaveBooking() {

  const testBooking = {

    customerName: "TEST CUSTOMER",
    whatsapp: "0123456789",
    packageName: "Medium",
    bookingDate: "2026-12-10",
    startTime: "09:00",
    atvQuantity: 2,
    participants: 2,
    paymentMethod: "Cash"

  };

  const result = saveBooking(testBooking);

  Logger.log(
    JSON.stringify(result, null, 2)
  );
}

function testMixedRiderPricing() {
  const packageDetails = getPackageDetails("Extreme");

  const atvQuantity = 2;
  const participants = 3;

  const doubleATVs = Math.min(atvQuantity, participants - atvQuantity);
  const singleATVs = atvQuantity - doubleATVs;

  const totalPrice =
    (singleATVs * packageDetails.priceOneRider) +
    (doubleATVs * packageDetails.priceTwoRiders);

  Logger.log("Single-rider ATVs: " + singleATVs);
  Logger.log("Double-rider ATVs: " + doubleATVs);
  Logger.log("Total price: RM" + totalPrice);

  if (totalPrice !== 210) {
    throw new Error("Mixed-rider pricing test failed.");
  }

  Logger.log("MIXED-RIDER PRICING TEST: PASSED");
}

function testParticipantValidation() {
  const atvQuantity = 2;

  const validCases = [2, 3, 4];
  const invalidCases = [1, 5];

  validCases.forEach(participants => {
    if (
      participants < atvQuantity ||
      participants > atvQuantity * 2
    ) {
      throw new Error("Valid participant test failed: " + participants);
    }
  });

  invalidCases.forEach(participants => {
    if (
      participants >= atvQuantity &&
      participants <= atvQuantity * 2
    ) {
      throw new Error("Invalid participant test failed: " + participants);
    }
  });

  Logger.log("PARTICIPANT VALIDATION TEST: PASSED");
}

// checks whether the API is running
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({
      success: true,
      message: "ATV Booking System API is running."
    }))
    .setMimeType(ContentService.MimeType.JSON);
}


function doPost(e) {
  try {
    const requestData = JSON.parse(e.postData.contents);

    // Save booking
    if (requestData.action === "saveBooking") {
      const result = saveBooking(requestData.booking);

      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          data: result
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Check ATV availability
    if (requestData.action === "checkAvailability") {
      const availableATV = getAvailableATV(
        requestData.date,
        requestData.startTime,
        requestData.endTime
      );

      return ContentService
        .createTextOutput(JSON.stringify({
          success: true,
          availableATV: availableATV
        }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        message: "Invalid action."
      }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({
        success: false,
        message: error.message
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function testBookingAPI() {

  const webAppUrl = "https://script.google.com/macros/s/AKfycbyjTT7ngOJnybyEQGvy2mk07dqCq5882kBI8XaKpaOAMtsHzGO8JSUemi9ltW-EcuHe/exec";

  const payload = {
    action: "saveBooking",
    booking: {
      customerName: "API TEST CUSTOMER",
      whatsapp: "0123456789",
      packageName: "Extreme",
      bookingDate: "2026-12-10",
      startTime: "09:00",
      atvQuantity: 2,
      participants: 3,
      paymentMethod: "Cash"
    }
  };

  const response = UrlFetchApp.fetch(webAppUrl, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  Logger.log("HTTP Response: " + response.getResponseCode());
  Logger.log("API Response: " + response.getContentText());
}


function testAllPackagePrices() {
  const tests = [
    ["Medium", 60, 60],
    ["Extreme", 90, 120],
    ["Super Extreme", 120, 150]
  ];

  tests.forEach(([name, oneRider, twoRiders]) => {
    const details = getPackageDetails(name);

    if (
      details.priceOneRider !== oneRider ||
      details.priceTwoRiders !== twoRiders
    ) {
      throw new Error("Price test failed for " + name);
    }

    Logger.log(
      name + ": 1 rider = RM" + details.priceOneRider +
      ", 2 riders = RM" + details.priceTwoRiders
    );
  });

  Logger.log("ALL PACKAGE PRICE TESTS PASSED!");
}


function testAvailabilityAPI() {
  const payload = {
    action: "checkAvailability",
    date: "2026-12-10",
    startTime: "09:00",
    endTime: "09:30"
  };

  const response = UrlFetchApp.fetch(
    "https://script.google.com/macros/s/AKfycbyjTT7ngOJnybyEQGvy2mk07dqCq5882kBI8XaKpaOAMtsHzGO8JSUemi9ltW-EcuHe/exec",
    {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    }
  );

  Logger.log(response.getContentText());
}
