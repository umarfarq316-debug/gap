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

/**
 * @description Sort the array by callback function
 * @param {Array} collection - Array to iterate over
 * @param {Function} callback - Callback function for each item
 *
 * @returns {Array} Sorted array
 */
function arraySort(collection, callback) {
    try {
        for (var i = 0; i < collection.length; i++) {
            for (var j = 0; j < collection.length - 1; j++) {

                if (callback(collection[j], collection[j + 1])) {
                    var temp = collection[j];

                    collection[j] = collection[j + 1];
                    collection[j + 1] = temp;
                }
            }
        }

        return collection;
    } catch (error) {
        Logger.error(error.message + ":" + error.stack);

        return collection;
    }

}

/**
 * Converts the all array elements to a uppercase string, if array element is not a string the returns the raw value
 * @param {Array} collection
 * @returns Array
 */
function toUpperCaseArray(collection) {
    if (Array.isArray(collection)) {
        try {
            for (var i=0; i < collection.length; i++) {
                collection[i] = typeof collection[i] == "string" ? collection[i].toUpperCase() :  collection[i];
            }
        } catch (error) {
            Logger.error(error.message + ":" + error.stack);

            return collection;
        }
    }
}

/**
 * Find method for dw.util.Collection subclass instance
 * @param {dw.util.Collection} collection - Collection subclass instance to find value in
 * @param {Function} match - Match function
 * @param {Object} [scope] - Optional execution scope to pass to the match function
 * @returns {Object|null} Single item from the collection
 */
// function find(collection, match, scope) {
//     var result = null;

//     if (collection) {
//         var iterator = collection.iterator();
//         while (iterator.hasNext()) {
//             var item = iterator.next();
//             if (scope ? match.call(scope, item) : match(item)) {
//                 result = item;
//                 break;
//             }
//         }
//     }

//     return result;
// }

module.exports = Object.assign((module.superModule || {}), {
    findIndex: findIndex,
    arraySort: arraySort,
    toUpperCaseArray: toUpperCaseArray
});
