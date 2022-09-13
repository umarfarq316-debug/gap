"use strict";

var base = module.superModule;

base.getCustomAttribute = function (product, attr) {

    if (!empty(product.custom) && product.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return product.custom[attr];
    }
    return null;
};
// to get the carouselObject when if we have the video custom attribute or else it will be images 
base.getCarouselObject = function (req) {
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var Site = require("dw/system/Site");
    var ProductMgr = require("dw/catalog/ProductMgr");

    var urlPrefix = Site.getCurrent().getCustomPreferenceValue("akamaiPrefix");
    var params = req.querystring;
    var apiProduct = ProductMgr.getProduct(params.pid);
    var product = ProductFactory.get(params);
    var images = product.images["hi-res"];

    var carouselObjectList= [];
    if (apiProduct && apiProduct.custom.gapIncVideoURL) {
        var videoUrl =  urlPrefix + apiProduct.custom.gapIncVideoURL;
        var carouselObject ={};

        for (let i = 0; i < images.length+1; i++) {
            if (i == 0) {
                carouselObject = images[i];
                carouselObject.isVideo = false ;
                carouselObjectList.push(images[i]);
            } else if (i == 1) {
                carouselObject = {
                    absUrl: videoUrl,
                    alt: apiProduct.name,
                    index: i.toString(),
                    title: apiProduct.name,
                    url: videoUrl,
                    isVideo: true
                };
                carouselObjectList.push(carouselObject);
            } else {
                carouselObject = images[i-1];
                var index = parseInt(carouselObject.index, 10) + 1;
                carouselObject.index = index.toString();
                carouselObject.isVideo = false;
                carouselObjectList.push(carouselObject);
            }
        }
    } else {
        carouselObjectList = images ;
    }

    return carouselObjectList;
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
