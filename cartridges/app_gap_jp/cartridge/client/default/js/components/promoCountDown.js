"use strict";


(function () {
    var { formatString } = require("../utils");

    var slotContainer = $(".promotion-slot-container");
    var startDateTime = $("input[name=\"start-time\"]");
    var endDateTime = $("input[name=\"end-time\"]");

    var addLeadingZero = function (num) {
        return num >= 10 ? num : ("0" + num);
    };

    var CountDownClock = function () {
        return {
            initialize: function () {
                var startDate = this.getStartDate();
                var endDate = this.getEndDate();
                var now = new Date();
                if (Date.parse(now) < Date.parse(startDate) || Date.parse(now) >= Date.parse(endDate)) {
                    return;
                }

                if (slotContainer.length && (startDateTime.length || endDateTime.length)) {
                    var timerContainer = $(".count-down-timer").removeClass("d-none");
                    var timeString = $("[name=\"timestring\"]").val();
                    var timeStringWithDays = $("[name=\"day-timestring\"]").val();
                    var startCountDown = setInterval(() => {
                        var timeRemaining = this.calculateTime(endDate);
                        var days = timeRemaining.days;
                        var hrs = addLeadingZero(timeRemaining.hours);
                        var mins = addLeadingZero(timeRemaining.minutes);
                        var secs = addLeadingZero(timeRemaining.seconds);
                        var htmlText = days ? formatString(timeStringWithDays, days, hrs, mins, secs)
                            : formatString(timeString, hrs, mins, secs);
                        $(".timer-content").empty().html(htmlText);
                        if (timeRemaining.total <= 0) {
                            timerContainer.addClass("d-none");
                            clearInterval(startCountDown);
                        }
                    }, 1000);
                }
            },
            getStartDate: function () {
                var slotStartDate = startDateTime.val();
                return slotStartDate != "null" ? new Date(slotStartDate) : new Date();
            },

            getEndDate: function () {
                return endDateTime.val() != "null" ? new Date(endDateTime.val()) : new Date();
            },

            calculateTime: function (endDate) {
                var total = Date.parse(endDate) - Date.parse(new Date());
                var seconds = Math.floor((total/1000) % 60);
                var minutes = Math.floor((total/1000/60) % 60);
                var hours = Math.floor((total/(1000*60*60)) % 24);
                var days = Math.floor(total/(1000*60*60*24));

                return {
                    total, days, hours, minutes, seconds
                };
            }
        };
    };

    module.exports = new CountDownClock();
}());
