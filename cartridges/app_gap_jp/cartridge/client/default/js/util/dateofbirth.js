"use strict";

function DateOfBirthSelector(config) {
    var date = new Date();
    this.minAge = config.minAge;
    this.maxAge = config.maxAge || 100;
    this.currentYear = date.getFullYear();
    this.currentMonth = date.getMonth() + 1;
    this.currentDate = date.getDate();
    this.minYear = config.minYear || (this.currentYear - this.maxAge);
    this.maxYear = config.maxYear || (this.currentYear - this.minAge);
    this.maxMonth = 12;
    this.maxDays = 0;
    this.defaultSelectedYear = this.currentYear - (config.defaultAge || 16);
    this.defaultSelectedMonth = config.defaultMonth || 1;
    this.defaultSelectedDay = config.defaultDate || 1;
    this.defaultMaxMonth = 12;
    this.selectedDay = "";
    this.selectedMonth = "";
    this.selectedYear = "";
}

DateOfBirthSelector.prototype.init = function (element) {
    this.daySelect = element.find("select[name='dob-day']");
    this.monthSelect = element.find("select[name='dob-month']");
    this.yearSelect = element.find("select[name='dob-year']");
    this.selectedDateOfBirth = element.find(".selected-dob");
    this.selectedDay = this.defaultSelectedDay;
    this.selectedMonth = this.defaultSelectedMonth;
    this.selectedYear = this.defaultSelectedYear;

    this.bindEvents();
    this.renderYears();
};

DateOfBirthSelector.prototype.renderYears = function () {
    if (this.yearSelect.length === 0) {
        return;
    }

    var year = this.maxYear;
    var yearOptions = ["<option value='" + this.yearSelect.data("label") + "'>" + this.yearSelect.data("label") + "</option>"];
    while (year >= this.minYear) {
        yearOptions.push("<option value='" + year + "' >" + year + "</option>");
        year--;
    }

    this.yearSelect.append(yearOptions.join(""));
    this.yearSelect.trigger("change");
};

DateOfBirthSelector.prototype.renderMonths = function () {
    if (this.monthSelect.length === 0) {
        return;
    }
    this.monthSelect.empty();
    var monthOptions = ["<option value='" + this.monthSelect.data("label") + "'>" + this.monthSelect.data("label") + "</option>"];

    for (var i = 1; i <= this.maxMonth; i++) {
        var mm = i < 10 ? "0" + i : i;
        monthOptions.push("<option value='" + mm + "'>" + mm + "</option>");
    }

    this.monthSelect.append(monthOptions.join(""));
    this.monthSelect.trigger("change");
};

DateOfBirthSelector.prototype.renderDays = function () {
    if (this.daySelect.length === 0) {
        return;
    }

    this.daySelect.empty();
    var dayOptions = ["<option value='" + this.daySelect.data("label") + "'>" + this.daySelect.data("label") + "</option>"];

    var monthSelected = this.selectedMonth;
    if (!isNaN(monthSelected)) {
        for (var i = 1; i <= this.maxDays; i++) {
            var dd = i < 10 ? "0" + i : i;
            dayOptions.push("<option value='" + dd + "'>" + dd + "</option>");
        }
    }

    this.daySelect.append(dayOptions.join(""));
    this.daySelect.trigger("change");
};

DateOfBirthSelector.prototype.setDateOfBirth = function () {
    var $errorContainer = this.selectedDateOfBirth.siblings(".invalid-feedback");

    if (!isNaN(this.selectedYear) && !isNaN(this.selectedMonth) && !isNaN(this.selectedDay)) {
        this.selectedDateOfBirth.removeClass("is-invalid");
    } else {
        $errorContainer.empty();
        this.selectedDateOfBirth.removeClass("is-invalid");

        if (isNaN(this.selectedYear) || isNaN(this.selectedMonth) || isNaN(this.selectedDay)) {
            this.selectedDateOfBirth.addClass("is-invalid");
            $errorContainer.text(this.selectedDateOfBirth.data("missing-error"));
            return;
        }
        this.selectedDateOfBirth.val(this.selectedYear + "-" + this.selectedMonth + "-" + this.selectedDay);
    }
};

DateOfBirthSelector.prototype.bindEvents = function () {
    var self = this;

    this.daySelect.on("change blur", function () {
        self.selectedDay = this.value;
        self.setDateOfBirth();
    });

    this.monthSelect.on("change blur", function () {
        self.selectedMonth = this.value;
        self.maxDays = self.selectedYear == self.maxYear
            && this.value == self.currentMonth ? self.currentDate : self.daysInMonth[this.value];

        if (self.selectedDay && Number(self.selectedDay) > self.maxDays) {
            self.selectedDay = self.defaultSelectedDay;
        } else {
            self.selectedDay = self.selectedDay;
        }

        self.renderDays();
    });

    this.yearSelect.on("change blur", function () {
        self.selectedYear = this.value;
        self.maxMonth = this.value == self.maxYear ? self.currentMonth : self.defaultMaxMonth;

        if (self.selectedMonth && Number(self.selectedMonth) > self.maxMonth) {
            self.selectedMonth = self.maxMonth;
        } else {
            self.selectedMonth = self.selectedMonth;
        }

        self.renderMonths();
    });
};

DateOfBirthSelector.prototype.daysInMonth = {};
Object.defineProperties(DateOfBirthSelector.prototype.daysInMonth, {
    "01": {
        value: 31,
        enumerable: true
    },
    "02": {
        get: function () {
            if ($("select[name='dob-year']").val()) {
                var year = parseInt($("select[name='dob-year']").val(), 10);
                var isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
                return isLeapYear ? 29 : 28;
            }

            return 28;
        },
        enumerable: true
    },
    "03": {
        value: 31,
        enumerable: true
    },
    "04": {
        value: 30,
        enumerable: true
    },
    "05": {
        value: 31,
        enumerable: true
    },
    "06": {
        value: 30,
        enumerable: true
    },
    "07": {
        value: 31,
        enumerable: true
    },
    "08": {
        value: 31,
        enumerable: true
    },
    "09": {
        value: 30,
        enumerable: true
    },
    "10": {
        value: 31,
        enumerable: true
    },
    "11": {
        value: 30,
        enumerable: true
    },
    "12": {
        value: 31,
        enumerable: true
    }
});


$.fn.selectYourDateOfBirth = function (config) {
    var dateOfBirthSelector = new DateOfBirthSelector(config);
    dateOfBirthSelector.init($(this));

    return this;
};
