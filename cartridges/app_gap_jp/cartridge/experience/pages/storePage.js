"use strict";

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");
var URLUtils = require("dw/web/URLUtils");

/**
 * Render logic for the storepage.
 *
 * @param {dw.experience.PageScriptContext} context The page script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var model = modelIn || new HashMap();
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    brandHelper.setBrandInPageDesigner(context); //sets the brand in session custom attibute

    var page = context.page;
    model.page = page;
    model.content = context.content;
    model.isHome = page ? page.ID.includes("homepage") : false;

    // automatically register configured regions
    model.regions = PageRenderHelper.getRegionModelRegistry(page);

    if (context.renderParameters) {
        var action = require("*/cartridge/scripts/helpers/json").parse(context.renderParameters)["action"];
        model.action = action;
        if (!model.isHome) {
            model.isHome = action == "Home-Show" || action == "Default-Start";
        }
    }

    if (PageRenderHelper.isInEditMode()) {
        var HookManager = require("dw/system/HookMgr");
        HookManager.callHook("app.experience.editmode", "editmode");
        model.resetEditPDMode = true;
    }

    model.CurrentPageMetaData = PageRenderHelper.getPageMetaData(page);
    model.canonicalUrl = model.isHome ?  URLUtils.https("Home-Show").toString() : URLUtils.https(action).toString();

    // no pagecache setting here, this is dynamically determined by the components used within the page

    // render the page
    return new Template("experience/pages/storePage").render(model).text;
};
