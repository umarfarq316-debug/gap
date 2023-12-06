"use strict";
/* global request */

var Template = require("dw/util/Template");
var HashMap = require("dw/util/HashMap");
var PageRenderHelper = require("*/cartridge/experience/utilities/PageRenderHelper.js");

/**
 * Render logic for the category landing.
 *
 * @param {dw.experience.PageScriptContext} context The page script context object.
 * @param {dw.util.Map} [modelIn] Additional model values created by another cartridge. This will not be passed in by Commcerce Cloud Plattform.
 *
 * @returns {string} The markup to be displayed
 */
module.exports.render = function (context, modelIn) {
    var Resource = require("dw/web/Resource");
    var model = modelIn || new HashMap();

    var page = context.page;
    model.page = page;
    model.content = context.content;

    var content = context.content;
    var categoryId = null;
    if (content.category) {
        categoryId = content.category.ID;

        var ProductSearchModel = require("dw/catalog/ProductSearchModel");
        var searchHelper = require("*/cartridge/scripts/helpers/searchHelpers");
        var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");
        var brandHelper = require("*/cartridge/scripts/helpers/brand");
        var URLUtils = require("dw/web/URLUtils");

        if (!session.custom.brand) {
            session.custom.brand = Resource.msg("global.brand.gap", "common", null);
        }
        brandHelper.setBrandWithRequestHost();
        var apiProductSearch = new ProductSearchModel();
        var params = { cgid: categoryId };
        apiProductSearch = searchHelper.setupSearch(apiProductSearch, params);

        // we do not need to execute the search, that is handled by a component, we just need the meta tags
        pageMetaHelper.setPageMetaTags(request.pageMetaData, apiProductSearch);
        model.canonicalUrl = URLUtils.url("Search-Show", "cgid", categoryId);
    }

    // automatically register configured regions
    model.regions = PageRenderHelper.getRegionModelRegistry(page);
    model.cgid = categoryId;
    model.action = 'PageDesigner-CommerceAssets_ProductTile';

    if (PageRenderHelper.isInEditMode()) {
        var HookManager = require("dw/system/HookMgr");
        HookManager.callHook("app.experience.editmode", "editmode");
        model.resetEditPDMode = true;
    }

    model.CurrentPageMetaData = PageRenderHelper.getPageMetaData(page);

    // no pagecache setting here, this is dynamically determined by the components used within the page

    // render the page
    return new Template("experience/pages/categoryLandingPage").render(model).text;
};
