"use strict";

var Logger = require("dw/system/Logger");

/**
 * FindIndex method for dw.util.Collection and Array subclass instance
 * @param {dw.util.Collection | Array} collection - Collection subclass instance to iterate over
 * @param {Function} callback - Callback function for each item
 * @returns {Number} Index of the matching element or -1 if none found
 */
function findIndex(collection, callback) {
    if (typeof callback !== "function") {
        Logger.error(callback + " is not a function");
    }

    try {
        var iterator = Object.hasOwnProperty.call(collection, "iterator")
            ? collection.toArray()
            : collection;

        var index = -1;
        var item = null;
        for (var i=0; i < iterator.length; i++) {
            item = iterator[i];
            if (callback(item, collection)) {
                index = i;
                break;
            }
        }

        return index;
    } catch (error) {
        Logger.error(error.message + ":" + error.stack);

        return -1;
    }
}

module.exports = Object.assign((module.superModule || {}), {
    findIndex: findIndex
});
