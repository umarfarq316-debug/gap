"use strict";

/**
* Returns breadcrumbList
*
* @return {breadcrumbList}
*/
function getBreadcrumbList(cgid) {
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var URLUtils = require("dw/web/URLUtils");
    var Resource = require("dw/web/Resource");

    var currentCategory = CatalogMgr.getCategory(cgid);
    var category = currentCategory && currentCategory.online ? currentCategory : null;
    var breadcrumbCategories = [];
    var breadcrumbCategoriesLinks = []; 
    while (category && category.ID !== "root") {
        breadcrumbCategories.push(category.getDisplayName() || category.ID);
        breadcrumbCategoriesLinks.push(URLUtils.url("Search-Show", "cgid", category.ID));
        category = category.parent;
    }
    breadcrumbCategories.pop();
    breadcrumbCategoriesLinks.pop();
    breadcrumbCategories.reverse();
    breadcrumbCategoriesLinks.reverse();
    if (breadcrumbCategories.length > 0) {
        var breadcrumbList = [Resource.msg("breadcrumb.home", "breadcrumbs", null) + "||" + URLUtils.url("Home-Show")];

        for (var i = 0, length = breadcrumbCategories.length; i < length; i++) {
            breadcrumbList.push(breadcrumbCategories[i] + "||" + breadcrumbCategoriesLinks[i]);
        }
    }
    if (breadcrumbList) {
        return breadcrumbList;
    } else {
        return null ;
    }
}

function getContactUsBreadcrumbs() {
    var Resource = require("dw/web/Resource");
    var URLUtils = require("dw/web/URLUtils");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var breadcrumbs = [];

    var messageKey = brandHelper.isGAPBrand() ? "breadcrumb.gap.contactus" : "breadcrumb.br.contactus";
    breadcrumbs.push({
        htmlValue: Resource.msg(messageKey, "breadcrumbs", null)
    });

    breadcrumbs.push({
        htmlValue: Resource.msg("breadcrumb.home", "breadcrumbs", null),
        url: URLUtils.url("Home-Show", "brand", brandHelper.getActiveBrandId())
    });

    return breadcrumbs;
}

module.exports = {
    getBreadcrumbList : getBreadcrumbList,
    getContactUsBreadcrumbs : getContactUsBreadcrumbs
};
