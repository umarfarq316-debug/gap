"use strict";

/**
 * @namespace Product
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var pageMetaData = require("*/cartridge/scripts/middleware/pageMetaData");
var preferences = require("*/cartridge/scripts/helpers/preference");
var variationUtils = require("*/cartridge/scripts/product/variationUtils");

server.extend(module.superModule);

/**
  * Product-Show : This endpoint is called to show the details of the selected product
  * @name Base/Product-Show
  * @function
  * @memberof Product
  * @param {middleware} - cache.applyPromotionSensitiveCache
  * @param {middleware} - consentTracking.consent
  * @param {querystringparameter} - pid - Product ID
  * @param {category} - non-sensitive
  * @param {renders} - isml
  * @param {serverfunction} - get
  */
server.replace("Show", cache.applyPromotionSensitiveCache, consentTracking.consent, function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);
    var isComingFromPLP = false;
    var cid = req.querystring.cid;

    if (cid !== undefined) {
        isComingFromPLP = true;
    }
    var productType = showProductPageHelperResult.product.productType;

    if (!(showProductPageHelperResult.product.online && showProductPageHelperResult.orderable) && productType !== "set" && productType !== "bundle") {
        res.setStatusCode(404);
        res.render("error/notFound", {
            pageType: "Product"
        });
    } else {
        var pageLookupResult = productHelper.getPageDesignerProductPage(showProductPageHelperResult.product);

        if ((pageLookupResult.page && pageLookupResult.page.hasVisibilityRules()) || pageLookupResult.invisiblePage) {
            // the result may be different for another user, do not cache on this level
            // the page itself is a remote include and can still be cached
            res.cachePeriod = 0; // eslint-disable-line no-param-reassign
        }

        if (pageLookupResult.page) {
            res.page(pageLookupResult.page.ID, {}, pageLookupResult.aspectAttributes);
        } else {
            res.render(showProductPageHelperResult.template, {
                product: showProductPageHelperResult.product,
                addToCartUrl: showProductPageHelperResult.addToCartUrl,
                resources: showProductPageHelperResult.resources,
                breadcrumbs: showProductPageHelperResult.breadcrumbs,
                canonicalUrl: showProductPageHelperResult.canonicalUrl,
                schemaData: showProductPageHelperResult.schemaData,
                isComingFromPLP: isComingFromPLP
            });
        }
    }

    next();
}, pageMetaData.computedPageMetaData);

/**
 * Product-Show : In this endpoint configuration of social icons are retrieved and set in viewData
 * @name Base/Product-Show
 * @function
 * @memberof Product
 */
server.append("Show", function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var viewData = res.getViewData();
    var socialPreferences = preferences.getBrandValueFromJson("productSharingConfigs");
    viewData.carouselObjects = productHelper.getCarouselObject(req);
    viewData.socialIcons = socialPreferences;

    if (viewData.product && viewData.product.variationAttributes) {
        var variationAttributes = viewData.product.variationAttributes;

        viewData.colorSwatches = {
            groups: variationUtils.getColorAttrGroupsByPrice(viewData.product),
            selectedColor: variationAttributes ? variationAttributes.find(function (attr) {
                if (attr.attributeId === "color") {
                    return attr.values ? attr.values.find(function (value) {
                        return value.selected;
                    }) : false;
                }
            }) : ""
        };
    }

    res.setViewData(viewData);

    return next();
});

/**
 * Product-Variation : This endpoint is called when all the product variants are selected
 * @name Product-Variation
 * @function
 * @memberof Product
 */

server.append("Variation", function (req, res, next) {
    var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var carouselObjects = productHelper.getCarouselObject(req);

    var viewData = res.getViewData();
    viewData.product.carouselObjects = carouselObjects;

    if (viewData.product && viewData.product.variationAttributes) {
        viewData.product.selectedColor = viewData.product.variationAttributes.find(function (attr) {
            if (attr.attributeId === "color") {
                return attr.values.find(function (value) {
                    return value.selected;
                });
            }
        });
    }

    var marketingFlagsContext = { product: { marketingFlags: viewData.product.marketingFlags } };
    var marketingFlagsTemplate = "product/components/marketingFlags";

    viewData.product.marketingFlagsHtml = renderTemplateHelper.getRenderedHtml(
        marketingFlagsContext,
        marketingFlagsTemplate
    );

    res.setViewData(viewData);

    return next();
});

/**
 * Product-SizeChart : This endpoint is called when the "Size Chart" link on the product details page is clicked
 * @name Base/Product-SizeChart
 * @function
 * @memberof Product
 * @param {querystringparameter} - cid - Size Chart ID
 * @param {category} - non-sensitve
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace("SizeChart", function (req, res, next) {
    var productHelpers = require("*/cartridge/scripts/helpers/productHelpers");
    var content = productHelpers.getSizeChartHtml(req.querystring.cid);

    if (content) {
        res.json({
            success: true,
            content: content
        });
    } else {
        res.json({});
    }
    next();
});

/**
 * Product-GetUpdatedChart : This endpoint is called when the Dropdowns on the size chart on the product details page are selected
 * @name Base/Product-GetUpdatedChart
 * @function
 * @memberof Product
 * @param {querystringparameter} - sizeGuideJson - a json containing division and category selected on the size chart
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get("GetUpdatedChart", function (req, res, next) {
    var productHelpers = require("*/cartridge/scripts/helpers/productHelpers");
    var model = productHelpers.getUpdateChart(req);

    res.render("product/components/sizeguidechartdetails", model);
    next();
});

module.exports = server.exports();
