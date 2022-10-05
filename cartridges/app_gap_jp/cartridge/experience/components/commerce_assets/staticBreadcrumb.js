"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");

/**
 * Render logic for breadcrumb.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;
    var brandId = BrandHelper.getActiveBrandId().toUpperCase();

    model.breadcrumbObject = {
        pageName : content.pageName,
        home : Resource.msg("breadcrumb.home", "breadcrumbs", null),
        homeUrl : URLUtils.url("Home-Show")
    };
    model.brandId = brandId;
    model.id = "breadcrumbs" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/staticBreadcrumbs").render(model).text;
};
