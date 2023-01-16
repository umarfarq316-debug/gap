"use strict";
/* global response */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var experienceImage = require("dw/experience/image/Image");
var ImageTransformation = require("*/cartridge/experience/utilities/ImageTransformation.js");
var JSONHelper = require("*/cartridge/scripts/helpers/json");

function exists(collection, key) {
    var filtered = collection.filter(function (item) {
        return item.indexOf(key) != -1;
    });
    return filtered.length;
}
/**
 * Render logic for the storefront.wayFinderBlock6 component.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commerce Cloud Platform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var content = context.content;
    var items = new Array();
    var keys = content.keySet().toArray();
    var processedUnits = [];
    for (var i = 1; i <= keys.length; i++) {
        if (!exists(processedUnits, i + "")) {
            var itemObject = {};
            var matches = keys.filter(function (key) {
                return key.indexOf(i + "") != -1;
            });

            if (matches.length == 0) { break; }

            matches.forEach(function (key) {
                var attr = content.get(key);
                itemObject[key.replace("" + i, "")] = attr instanceof experienceImage?  ImageTransformation.getScaledImage(attr) : attr;
                processedUnits.push(key);
            });

            if (itemObject.multiLinkUrl) {
                itemObject.multiLinkUrl = JSONHelper.parse(itemObject.multiLinkUrl);
            }

            items.push(itemObject);
        }
    }
    model.items = items;

    // instruct 24 hours relative pagecache
    var expires = new Date();
    expires.setDate(expires.getDate() + 1); // this handles overflow automatically
    response.setExpires(expires);

    return new Template("experience/components/wayfinder/wayfinderBlock6").render(model).text;
};
