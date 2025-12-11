"use strict";

/**
 * Compares the category of the product in cart with collaboration category IDs from preferences, whether both category are collaboration
 */
function isCollabCategory(lineItem) {
    var collabCategory = false;
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var collabCatIds = preferences.getValue("collabCategoryIds");
    if (collabCatIds) {
        var collabCatArrID = collabCatIds.split(",");
        if (!empty(collabCatIds)) {
            if (collabCatArrID.indexOf(lineItem.catID) > -1) {
                collabCategory = true;
            }
        } 
    }
    
    return collabCategory;
}

exports.isCollabCategory = isCollabCategory;
