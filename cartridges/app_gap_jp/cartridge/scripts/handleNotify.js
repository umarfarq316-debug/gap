"use strict";

function handleFingerprintRes(notificationData) {
  return notify(notificationData);
}

function notify(notificationData) {
  if (notificationData === null) {
    return PIPELET_NEXT;
  }
  try {
    switch (notificationData.eventCode) {
      case 'AUTHORISATION':
      case 'CHALLENGESHOPPER':
      case 'SOFTDECLINE':
        break;
      default:
        break;
    }
    return {
      success: true
    };
  } catch (e) {
    return {
      success: false,
      errorMessage: e.message
    };
  }
}

module.exports = {
  notify: notify,
  handleFingerprintRes: handleFingerprintRes
};