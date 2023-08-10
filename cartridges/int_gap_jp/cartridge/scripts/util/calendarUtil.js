"use strict";

var Site = require("dw/system/Site");
var Calendar = require("dw/util/Calendar");

/**
* Converts a UTC date to a calendar object in the site's timezone
* @param {Date} date - the UTC date to convert
* @returns {Calendar} - the calendar object in the site's timezone
*/
function convertUTCDateToSiteCalendar(date) {
    if (date == null) {
        date = new Date();
    }
    var dateTime = date.getTime();

    if (dateTime instanceof Date) {
        dateTime = dateTime.getTime();
    }

    var offset = Site.getCurrent().getTimezoneOffset();
    var siteTimeZoneCalendar = new Calendar(new Date(dateTime + offset));

    return siteTimeZoneCalendar;
}

exports.convertUTCDateToSiteCalendar = convertUTCDateToSiteCalendar;

