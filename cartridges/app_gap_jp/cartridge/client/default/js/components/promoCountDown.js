"use strict";


(function () {
    var { formatString } = require("../utils");

    var addLeadingZero = function (num) {
        return num >= 10 ? num : ("0" + num);
    };

    var getDate = function (dateTime) {
        return dateTime.val() != "null" ? new Date(dateTime.val()) : new Date();
    };

    var calculateTime = function (endDate) {
        var total = Date.parse(endDate) - Date.parse(new Date());
        var seconds = Math.floor((total / 1000) % 60);
        var minutes = Math.floor((total / 1000 / 60) % 60);
        var hours = Math.floor((total / (1000 * 60 * 60)) % 24);
        var days = Math.floor(total / (1000 * 60 * 60 * 24));

        return {
            total,
            days,
            hours,
            minutes,
            seconds
        };
    };

    var CountDownClock = function () {
        return {
            initialize: function () {
                $(".promotion-slot-container").each(function (index, elem) {
                    var slotContainer = $(elem);
                    var startDateTime = slotContainer.find("input[name=\"start-time\"]");
                    var endDateTime = slotContainer.find("input[name=\"end-time\"]");
                    var startDate = getDate(startDateTime);
                    var endDate = getDate(endDateTime);
                    var now = new Date();
                    if (Date.parse(now) < Date.parse(startDate) || Date.parse(now) >= Date.parse(endDate)) {
                        return;
                    }
                    if (startDateTime.length || endDateTime.length) {
                        var timerContainer = slotContainer.find(".count-down-timer");
                        timerContainer.removeClass("d-none");
                        var timeString = slotContainer.find("[name=\"timestring\"]").val();
                        var timeStringWithDays = slotContainer.find("[name=\"day-timestring\"]").val();
                        var startCountDown = setInterval(function () {
                            var timeContent = $(slotContainer).find(".timer-content");
                            var timeRemaining = calculateTime(endDate);
                            var days = timeRemaining.days;
                            var hrs = addLeadingZero(timeRemaining.hours);
                            var mins = addLeadingZero(timeRemaining.minutes);
                            var secs = addLeadingZero(timeRemaining.seconds);
                            var htmlText = days ? formatString(timeStringWithDays, days, hrs, mins, secs) :
                                formatString(timeString, hrs, mins, secs);
                            timeContent.empty().html(htmlText);
                            if (timeRemaining.total <= 0) {
                                timerContainer.addClass("d-none");
                                clearInterval(startCountDown);
                            }
                        }, 1000);
                    }
                });
            }
        };
    };

    module.exports = new CountDownClock();
}());
