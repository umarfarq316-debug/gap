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

/**
 *
 * @param {String} str
 * @returns
 */
function toCamelCase(str) {
    try {
        if (typeof str !== "string") {
            Logger.error("toCamelCase: str is not a string: " + str);
        }

        return str.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, function (match, chr) {
            return chr.toUpperCase();
        });
    } catch (error) {
        Logger.error("stringHelpers.toCamelCase: " + error.message);

        return str;
    }
}

/**
 * Inserts a value at a given index in a string.
 *
 * @param {string} str The string to insert the value into.
 * @param {number} index The index to insert the value at.
 * @param {string} value The value to insert.
 * @returns {string} The string with the value inserted.
 */
function insertAt() {
    try {
        var str = arguments[0];
        var index = arguments[1];
        var value = arguments[2];
        return str.substr(0, index) + value + str.substr(index);
    } catch (error) {
        Logger.error("stringHelpers.insertAt: " + error.message);

        return arguments[0];
    }
}

/**
 * Trims Japanese characters from a string.
 * @returns {string} The trimmed string.
 */
function trim_JP() {
    var str = arguments[0];
    try {
        if (typeof str == "string") {
            return str.replace(/[\u30a0-\u30ff\u3040-\u309f]/g, "");
        }

        return str;
    } catch (error) {
        Logger.error("stringHelpers.trim_JP: " + error.message);

        return str;
    }
}

module.exports = {
    StringBuilder: StringBuilder,
    toCamelCase: toCamelCase,
    insertAt: insertAt,
    trim_JP: trim_JP
};
