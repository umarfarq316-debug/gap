"use strict";

/**
 * Compares the category of the product in cart with collaboration category IDs from preferences, whether both category are collaboration
 */
function isCollabCategory(lineItem) {
    var collabCategory = false;
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var collabCatIds = preferences.getBrandValueFromJson("collabCatIds");
    
    if (!empty(collabCatIds)) {
        var collabCatArr = Object.values(collabCatIds);     
        if (collabCatArr.indexOf(lineItem.catID) > -1) {
            collabCategory = true;
        }
    } 
    
    return collabCategory;
}

exports.isCollabCategory = isCollabCategory;
