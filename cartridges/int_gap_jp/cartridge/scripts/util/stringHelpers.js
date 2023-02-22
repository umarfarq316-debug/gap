"use strict";

/**
 * @module stringHelpers
 * @description A set of string helper functions.
 */

var Logger = require("dw/system/Logger");

/**
 * StringBuilder constructs the new string instance
 * @constructor
 */
function StringBuilder() {
    this.value = "";
}

// method append the given string to the value
// @param {string} str - the string to append to the value
StringBuilder.prototype.append = function (str) {
    try {
        if (typeof str == "string" || typeof str == "number") {
            this.value += str;
        }
    } catch (error) {
        Logger.error(error.message);
    }

    return this;
};

// method appends the given string to the value and adds a new line
// @param {string} str - the string to append to the value
StringBuilder.prototype.appendLine = function (str) {
    try {
        if (typeof str == "string" || typeof str == "number") {
            this.value += "\n " + str;
        }
    } catch (error) {
        Logger.error(error.message);
    }

    return this;
};

// method returns the string value of the instance
StringBuilder.prototype.toString = function () {
    return this.value;
};


module.exports = {
    StringBuilder: StringBuilder
};
