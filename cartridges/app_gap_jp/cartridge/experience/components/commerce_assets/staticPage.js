"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var Calendar = require("dw/util/Calendar");
var StringUtils = require("dw/util/StringUtils");
var Logger = require("dw/system/Logger");
var Resource = require("dw/web/Resource");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");

/**
 * Render logic for Article Layout.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;
    var brandId = BrandHelper.getActiveBrandId();
    var dateString = null;

    if (content.lastModifiedDate) {
        var dateArray = content.lastModifiedDate.split("/");

        if (dateArray.length != 3) {
            Logger.error("Static page Invalid date format. Component ID: {0}", context.component.getID());
        } else {
            var calendar = new Calendar();
            calendar.set(dateArray[0], dateArray[1] - 1, dateArray[2]);
            dateString = StringUtils.formatCalendar(calendar, Resource.msg("last.update.date.format", "common", "yyyy/MM/dd"));
        }
    }

    var headerStyle = "";

    if (content.headerBackGroundColor && content.headerTextColor) {
        headerStyle = "background-color: " + content.headerBackGroundColor + "; color: " + content.headerTextColor + ";";
    } else if (content.headerBackGroundColor) {
        headerStyle = "background-color: " + content.headerBackGroundColor + ";";
    } else if (content.headerTextColor) {
        headerStyle = "color: " + content.headerTextColor + ";";
    }

    model.id = "static-page" + brandId + context.component.getID();
    model.header = content.header || null;
    model.headerStyle = headerStyle;
    model.lastModifiedDate = dateString;
    model.bodyText = content.bodyText || null;
    model.textAllignment = content.textAllignment || "left";
    model.cssFile = content.cssFile ? content.cssFile.getURL() : null;
    model.jsFile = content.jsFile ? content.jsFile.getURL() : null;
    model.contentAssetId = content.contentAssetId ? content.contentAssetId : null;

    return new Template("experience/components/commerce_assets/staticPage").render(model).text;
};
