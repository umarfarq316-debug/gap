"use strict";

var ProductVariationModel = require("dw/catalog/ProductVariationModel");

var base = module.superModule;

// Range price calculation for variation products
function getRangePrice(product) {
    var RangePrice = require("*/cartridge/models/price/range");
    var rangePrice;
    var priceModel;

    if (product.master || product.variationGroup) {
        priceModel = product.getPriceModel();
    } else if (product.variant) {
        priceModel = product.masterProduct.getPriceModel();
    }

    if (priceModel && priceModel.priceRange) {
        rangePrice = new RangePrice(priceModel.minPrice, priceModel.maxPrice);
    }

    return rangePrice;
}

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
    var product = ProductFactory.get(params);
    var apiProduct = ProductMgr.getProduct(product.id);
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
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");

    var params = querystring;
    var product = ProductMgr.getProduct(params.pid);
    var rangePrice = getRangePrice(product);

    if (product && product.variationModel) {
        let selectedVariant = product.variationModel.getSelectedVariant() || product.variationModel.getDefaultVariant();

        if (selectedVariant) {
            params.pid = selectedVariant.ID;
        }
    }

    product = ProductFactory.get(params);

    if (rangePrice) {
        product.rangePrice = rangePrice;
    }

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

base.getAllImages = function (product, type) {
    var images = product.getImages(type);

    //Get alternate images from master product, if product has less than one image or one image
    if (images.length <= 1) {
        var ProductMgr = require("dw/catalog/ProductMgr");
        var object = require("*/cartridge/scripts/util/object");
        var currentVariationGroup;
        var selectedColor;

        if (product instanceof ProductVariationModel && !object.safeGet(product, "variant")) {
            var colorAttribute = product.getProductVariationAttribute("color");
            selectedColor = colorAttribute ? product.getSelectedValue(colorAttribute) : null;
        }

        if (selectedColor && selectedColor.ID) {
            currentVariationGroup = ProductMgr.getProduct(selectedColor.ID);
        }

        //If more than one images are available for the current product-variation-group, then return those images
        if (currentVariationGroup && currentVariationGroup.getImages(type) <= 1) {
            images = currentVariationGroup.getImages(type);
        }
        //Else, Fallback to master product's images
        else {
            var preferences = require("*/cartridge/scripts/helpers/preference");
            var masterProduct = object.safeGet(product, "master");

            if (masterProduct) {
                var Resource = require("dw/web/Resource");
                var maxAlternateImages = preferences.getValue("maxAlternateImagesPDP")
                    || Number(Resource.msg("pdp.alternate.images.limit", "product", null));
                images = images.concat(masterProduct.getImages(type).slice(0, maxAlternateImages));
            }
        }
    }

    return images;
};

module.exports = base;
