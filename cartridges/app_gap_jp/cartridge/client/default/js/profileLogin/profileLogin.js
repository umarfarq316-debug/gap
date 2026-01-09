"use strict";

module.exports = {
    save: function () {
        require("../util/dateofbirth");
        $(".birthday-selector").selectYourDateOfBirth({
            minAge: 16,
            minYear: 1900,
            defaultAge: 30
        });
    }
}