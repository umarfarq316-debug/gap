"use strict";

var base = module.superModule;

base.getCustomAttribute = function (product, attr) {

    if (!empty(product.custom) && product.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return product.custom[attr];
    }
    return null;
};

base.showProductPage = function showProductPage(querystring, reqPageMetaData) {
    var URLUtils = require("dw/web/URLUtils");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");

    var params = querystring;
    var product = ProductFactory.get(params);
    var addToCartUrl = URLUtils.url("Cart-AddProduct");
    var canonicalUrl = URLUtils.url("Product-Show", "pid", product.id);
    var breadcrumbs = this.getAllBreadcrumbs(null, product.id, []).reverse();

    var template = "product/productDetails";

    if (product.productType === "bundle" && !product.template) {
        template = "product/bundleDetails";
    } else if (product.productType === "set" && !product.template) {
        template = "product/setDetails";
    } else if (product.template) {
        template = product.template;
    }

    pageMetaHelper.setPageMetaData(reqPageMetaData, product);
    pageMetaHelper.setPageMetaTags(reqPageMetaData, product);
    var schemaData = require("*/cartridge/scripts/helpers/structuredDataHelper").getProductSchema(product);

    return {
        template: template,
        product: product,
        addToCartUrl: addToCartUrl,
        resources: base.getResources(),
        breadcrumbs: breadcrumbs,
        canonicalUrl: canonicalUrl,
        schemaData: schemaData
    };
};

base.getAllBreadcrumbs = function (cgid, pid, breadcrumbs) {
    var URLUtils = require("dw/web/URLUtils");
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var Resource = require("dw/web/Resource");

    var category;
    var product;
    if (pid) {
        product = ProductMgr.getProduct(pid);
        category = product.variant
            ? product.masterProduct.primaryCategory
            : product.primaryCategory;
    } else if (cgid) {
        category = CatalogMgr.getCategory(cgid);
    }

    if (category) {
        breadcrumbs.push({
            htmlValue: category.displayName,
            url: URLUtils.url("Search-Show", "cgid", category.ID)
        });
        if (category.parent && category.parent.ID !== "root") {
            return this.getAllBreadcrumbs(category.parent.ID, null, breadcrumbs);
        }
    }

    breadcrumbs.pop();
    breadcrumbs.push({
        htmlValue: Resource.msg("breadcrumb.home", "breadcrumbs", null),
        url: URLUtils.url("Home-Show")
    });

    return breadcrumbs;
};

module.exports = base;
