"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var BrandHelper = require("*/cartridge/scripts/helpers/brand");
var BreadcrumbHelper = require("*/cartridge/scripts/helpers/breadcrumb");

/**
 * Render logic for breadcrumb.
 * @param {dw.experience.ComponentScriptContext} context The Component script context object.
 * @returns {string} The template to be displayed
 */
module.exports.render = function (context) {
    var model = new HashMap();
    var content = context.content;
    var brandId = BrandHelper.getActiveBrandId().toUpperCase();
    var cgid = content.categoryId;

    model.breadcrumbList = BreadcrumbHelper.getBreadcrumbList(cgid);
    model.brandId = brandId;
    model.isPageDesigner = true;
    model.id = "breadcrumbs" + brandId + context.component.getID();

    return new Template("experience/components/commerce_assets/breadcrumbs").render(model).text;
};
