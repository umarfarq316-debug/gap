"use strict";

/**
 * @namespace Product
 */

var server = require("server");
var cache = require("*/cartridge/scripts/middleware/cache");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var pageMetaData = require("*/cartridge/scripts/middleware/pageMetaData");
var variationUtils = require("*/cartridge/scripts/product/variationUtils");
var Logger = require("dw/system/Logger");
var storefrontpreferences = require("*/cartridge/config/preferences.js");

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
server.replace("Show", consentTracking.consent, function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);
    var isComingFromPLP = false;
    var cid = req.querystring.cid;
    var isGAPBrand=require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var params = req.querystring;
    if (cid !== undefined) {
        isComingFromPLP = true;
    }
    var productType = showProductPageHelperResult.product.productType;

    if (!(showProductPageHelperResult.product.online && showProductPageHelperResult.orderable) && productType !== "set" && productType !== "bundle") {
        res.render("product/productOOS", {
            product: showProductPageHelperResult.product,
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
                isComingFromPLP: isComingFromPLP,
                isGAPBrand:isGAPBrand,
                cid: cid,
                params: params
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
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var cartHelpers = require("*/cartridge/scripts/cart/cartHelpers");
    var viewData = res.getViewData();
    var socialPreferences = preferences.getBrandValueFromJson("productSharingConfigs");
    var storeSearchEnable = preferences.getBrandValueFromJson("store_search_enable");
    viewData.carouselObjects = productHelper.getCarouselObject(req);
    viewData.socialIcons = socialPreferences;
    viewData.storeSearchEnable = storeSearchEnable ? storeSearchEnable.enable : "" ;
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

    var tzaAttributes = {};
    try {
        var product = viewData.product.raw;
        var custom = product.custom;

        tzaAttributes.canonicalUrl = makeCanonical(custom.tza_canonical);
        tzaAttributes.h1 = custom.tza_h1;
        tzaAttributes.metaTitle = custom.tza_metatitle;
        tzaAttributes.metaDescription = custom.tza_metadescription;
        tzaAttributes.noIndex = custom.tza_noindex;
        tzaAttributes.openGraph = replaceImagePlaceholders(custom.tza_opengraph, product);

        var schemaOrg = replaceImagePlaceholders(custom.tza_schema_org, product);
        schemaOrg = replaceLinkPlaceholders(schemaOrg);
        schemaOrg = replaceBreadcrumbPlaceholders(schemaOrg, product);
        schemaOrg = replacePricePlaceholders(schemaOrg, viewData.product);
        tzaAttributes.schemaOrg = schemaOrg;

    } catch (e) {
        tzaAttributes.error = e.name + " - " + e.message;
    }
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
    viewData.tzaAttributes = tzaAttributes;

    // Logs the data if the product doesn't have pricebook OR any images to display.
    if (viewData.product && viewData.product.raw && viewData.product.raw.isMaster() === false) {
        var chkProductImg = productHelper.getAllImages(viewData.product.raw, "hi-res").size();
        var alternateImages = productHelper.getCustomAttribute(viewData.product.raw.getMasterProduct(), "gapIncAlternateImages");
        if (chkProductImg === 0 && !alternateImages) {
            Logger.error("Images (hi-res) are not available for : " + viewData.product.raw);
        }
    }

    if (viewData.product.productType === "variant") {
        var ProductMgr = require("dw/catalog/ProductMgr");
        var apiProduct = ProductMgr.getProduct(viewData.product.id);        
        var variationGroups = apiProduct.getVariationModel().getVariationGroups();
        var storeProdId = null;
        
        for (var i = 0; i < variationGroups.length; i++) {
            var variationGroup = variationGroups[i];
            var variants = variationGroup.getVariants();
            for (var j = 0; j < variants.length; j++) {
                if (variants[j].getID() === viewData.product.id) {
                    storeProdId = variationGroup.ID;
                    break;
                }
            }
        }
        viewData.storeProdId = storeProdId;
    }

    if (viewData.product) {
        var comingSoon = cartHelpers.isProductComingSoon(viewData.product.id);
        viewData.isComingSoon = comingSoon ? "true" : "false";
    }

    var virtusizeEnable = preferences.getValue("virtusize_enable");
    if (virtusizeEnable) {
        var virtuSizeHelper = require("*/cartridge/scripts/helpers/virtuSizeHelper");
        var virtuSizeObj = virtuSizeHelper.getVirtuSizeObj(req, product);
        viewData.virtusizeEnable = virtusizeEnable;
        viewData.virtuSizeObj = JSON.stringify(virtuSizeObj);
        viewData.departmentTags = custom.gapIncDepartmentTags[0];     
    }

    res.setViewData(viewData);
    return next();
});

server.append("ShowQuickView", function (req, res, next) {
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var Resource = require("dw/web/Resource");
    var showProductPageHelperResult = productHelper.showProductPage(req.querystring, req.pageMetaData);
    var isBrProduct = false;
    var isGAPBrand=require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var customer = req.currentCustomer.raw; 
    var viewData = res.getViewData();
    if (viewData.product.brand == Resource.msg("global.brand.bananarepublic", "common", null)) {
        isBrProduct = true;
    }
    viewData.carouselObjects = productHelper.getCarouselObject(req);
    var variationAttributes = viewData.product.variationAttributes;
    viewData.redirect = req.querystring.cgid || "";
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
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
    viewData.product =  showProductPageHelperResult.product;
    viewData.isBrProduct = isBrProduct;
    viewData.customer = customer;
    viewData.cid = req.querystring.cgid || "";
    viewData.isGAPBrand = isGAPBrand;
    res.setViewData(viewData);
    var whishListUrl = URLUtils.url("Wishlist-RemoveProduct", "pid", viewData.product.id).toString();
    var prodUrl = whishListUrl;
    res.json({
        prodUrl : prodUrl,
    });
    next();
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
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var carouselObjects = productHelper.getCarouselObject(req);
    var isGAPBrand=require("*/cartridge/scripts/helpers/brand").isGAPBrand();
    var isShopTheLook = req.querystring.shopTheLook ? req.querystring.shopTheLook : false;

    var viewData = res.getViewData();
    var wishListProdUrl = URLUtils.url("Wishlist-RemoveProduct", "pid", viewData.product.id).toString();
    res.json({
        wishListProdUrl : wishListProdUrl,
    });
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

    var marketingFlagsContext = { product: { marketingFlags: viewData.product.marketingFlags}, isGAPBrand: isGAPBrand};
    var marketingFlagsTemplate = "product/components/marketingFlags";
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");

    //Purchase Limit
    var apiProduct = ProductMgr.getProduct(viewData.product.id);
    var cartHelpers = require("*/cartridge/scripts/cart/cartHelpers");
    var productColorID;
    if (apiProduct.ID.length == 13 || apiProduct.ID.length == 14) {
        productColorID = apiProduct.ID.length == 13 ? apiProduct.ID.substring(0, 9): apiProduct.ID.substring(0, 10);
    } else {
        productColorID = viewData.product.id;
    }
    var comingSoon = cartHelpers.isProductComingSoon(productColorID);
    viewData.isComingSoon = comingSoon;
    viewData.comingSoonMsg = require('dw/web/Resource').msgf('label.comingSoon', 'common', null);
    
    if (isShopTheLook) {
        var urlPrefix = preferences.getValue("akamaiPrefix");
        var images = viewData.product.images ? viewData.product.images["hi-res"] : [];
        var mainImage = [];
        var altered_Images = apiProduct && apiProduct.custom ? apiProduct.custom.orderOfImages : null;

        if (!empty(altered_Images)) {
            mainImage = images.map(function (alternateImage, index) {
                return {
                    absURL: urlPrefix + altered_Images[index],
                    alt: alternateImage.alt,
                    index: alternateImage.index,
                    title: alternateImage.title,
                    url: urlPrefix + altered_Images[index]
                };
            });
        }
        viewData.mainImage = mainImage[0];
    }
    viewData.shopTheLook = isShopTheLook;

    var isPLEnabled = storefrontpreferences.enablePurchaseLimit;
    viewData.isPLEnabled = isPLEnabled;
    if (viewData.product.productType === "master") {
        viewData.pdpQuantity = (isPLEnabled && !empty(viewData.product.attributes.productPageMaxQuantity)) ? viewData.product.attributes.productPageMaxQuantity : storefrontpreferences.maxOrderQty;
    } else if (viewData.product.productType === "variant" || viewData.product.productType === "variationGroup") {
        var prd = apiProduct;
        var masterProduct = ProductFactory.get({pid: prd.isMaster() ? prd.ID : prd.masterProduct.ID});
        viewData.pdpQuantity = (isPLEnabled && !empty(masterProduct.attributes.productPageMaxQuantity)) ? masterProduct.attributes.productPageMaxQuantity : storefrontpreferences.maxOrderQty;
    }

    viewData.product.marketingFlagsHtml = renderTemplateHelper.getRenderedHtml(
        marketingFlagsContext,
        marketingFlagsTemplate
    );
    if (apiProduct.variant && apiProduct.getPriceModel() && !apiProduct.getPriceModel().getPriceInfo()) {
        Logger.error("Pricebook is not available for : " + apiProduct);
    }
    viewData.productUrl = URLUtils.url('Product-Show', 'pid', viewData.product.id).relative().toString()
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

/**
 * Product-ShowStylesPopUp : This endpoint is called when the shop the look page product link clicked
 * @name Base/Product-GetUpdatedChart
 * @function
 * @memberof Product
 * @param {querystringparameter} - sizeGuideJson - a json containing division and category selected on the size chart
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get("ShowStylesPopUp", cache.applyPromotionSensitiveCache, function (req, res, next) {
    var renderTemplateHelper = require("*/cartridge/scripts/renderTemplateHelper");
    var productHelper = require("*/cartridge/scripts/helpers/productHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var isGAPBrand = require("*/cartridge/scripts/helpers/brand").isGAPBrand();

    // Collect all product IDs from query parameters
    var productIDs = Object.keys(req.querystring)
        .filter(key => key.startsWith('pid'))
        .map(key => req.querystring[key]).reverse();
    
    productIDs = productIDs.filter(function (pid) {
        return productHelper.getShopTheLookOrderableStatus(pid);
    });

    var carouselObjects = [];
    
    // Loop through all product IDs to populate the response
    var showProductPageHelperResult;
    var EnableWasPriceMarkdown;
    var colorSwatches;
    var showFallbackProductPageHelperResult;
    productIDs.forEach(function (pid, index) {
        if (index === 0) {
            showProductPageHelperResult = productHelper.showShopLookPage({ pid: pid }, req.pageMetaData);
            // First product gets detailed information
            if (showProductPageHelperResult && showProductPageHelperResult.product && showProductPageHelperResult.product.available) {
                if (showProductPageHelperResult && showProductPageHelperResult.product && showProductPageHelperResult.product.variationAttributes) {
                    colorSwatches = getColorSwatches(showProductPageHelperResult.product);
                }
            } else {
                var fallbackVariant = getFallbackVariantProduct(pid);
                if (fallbackVariant) {
                    showFallbackProductPageHelperResult = productHelper.showShopLookPage({ pid: fallbackVariant.ID }, req.pageMetaData);
                    if (showFallbackProductPageHelperResult && showFallbackProductPageHelperResult.product && showFallbackProductPageHelperResult.product.variationAttributes) {
                        colorSwatches = getColorSwatches(showFallbackProductPageHelperResult.product);
                    }
                }  
            }

            EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");

            var imageObjects = (showProductPageHelperResult && showProductPageHelperResult.product && showProductPageHelperResult.product.images) ? showProductPageHelperResult.product.images : null;
            if (imageObjects) {
                imageObjects[0].pid = pid;
                carouselObjects.push(imageObjects[0]);
            }
        } else {
            // For subsequent styles, only add the main image
            var mainImageObject = productHelper.getShopTheLookImages(pid);
            mainImageObject.pid = pid;
            carouselObjects.push(mainImageObject);
        }
    });

    this.on('route:BeforeComplete', function (req, res) { // eslint-disable-line no-shadow
        var renderedTemplate = renderTemplateHelper.getRenderedHtml({
            product: !empty(showFallbackProductPageHelperResult) ? showFallbackProductPageHelperResult.product : showProductPageHelperResult.product,
            addToCartUrl: showProductPageHelperResult.addToCartUrl.toString(),
            resources: showProductPageHelperResult.resources,
            isGAPBrand: isGAPBrand,
            colorSwatches: colorSwatches,
            EnableWasPriceMarkdown: EnableWasPriceMarkdown,
            customer: req.currentCustomer.raw,
            redirect: req.querystring.cgid,
            carouselObjects: carouselObjects,
            mainImage: showProductPageHelperResult.mainImage ? showProductPageHelperResult.mainImage : null,
            productUrl: URLUtils.url('Product-Show', 'pid', showProductPageHelperResult.product.id).relative().toString(),
            shopTheLook: true
        }, 'product/shopthelookTemplate');
        res.json({
            renderedTemplate: renderedTemplate,
            product: showProductPageHelperResult.product
        });
    });
    return next();
});

/**
 * Get information for product primary image
 * @param {string} product - Product from the API
 * @returns {String} - primary image url
 */
server.get("GetPrimaryImage", function (req, res, next) {
    var ProductMgr = require("dw/catalog/ProductMgr");
    var product = ProductMgr.getProduct(req.querystring.pid);
    var primaryImageUrl = product.getImage("hi-res") ? encodeURI(product.getImage("hi-res").getAbsURL()) : "";
    res.render("product/components/primaryImage", {
        primaryImageUrl: primaryImageUrl
    });
    next();
});

var URLUtils = require("dw/web/URLUtils");

function makeCanonical(target) {
    var canonical = null;
    if (target) {
        if (target.indexOf("https://") == 0 || target.indexOf("http://") == 0) {
            canonical = target;
        } else {
            //if canonical is not an absolute url, treat it as a product id
            canonical = URLUtils.https("Product-Show", "pid", target).toString();
        }
    }

    return canonical;
}

function replaceImagePlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /\[\[image::product::(.*?)\]\]/g ;

    var defaultImage;
    try {
        // get first available product image - small, medium, large
        var image;
        if (!image) image = product.getImage("hi-res");

        if (image) defaultImage = image.getHttpsURL().toString();

    } finally {
        if (!defaultImage) defaultImage = "imageNotFound.jpg";
    }

    return text.replace(placeholderPattern, function (match, thisImage) {
        if (thisImage) {
            if (thisImage.indexOf("/images/") != -1 && defaultImage.indexOf("/images/") != -1) {
                var imageName = thisImage.substring(thisImage.indexOf("/images"));
                var imageUrl = defaultImage.substring(0, defaultImage.indexOf("/images/"));
                return imageUrl + imageName;
            }

        }
        return defaultImage;
    });
}

function replaceLinkPlaceholders(text) {
    if (!text) return text;

    var placeholderPattern = /\[\[link::(category|product)::(.*?)\]\]/g ;

    return text.replace(placeholderPattern, function (match, objtype, objid) {
        if (objtype == "category" && objid) {
            return URLUtils.https("Search-Show", "cgid", objid).toString();
        } else if (objtype == "product" && objid) {
            return URLUtils.https("Product-Show", "pid", objid).toString();
        }

        //unknown type - clear placeholder
        return "";
    });
}

function replaceBreadcrumbPlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[breadcrumb\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var breadcrumb = {};
        var itemList = [];
        if (product) {
            itemList.push({name: product.name, url: URLUtils.https("Product-Show", "pid", product.ID).toString()});
            var category = product.variant && product.masterProduct ? product.masterProduct.primaryCategory : product.primaryCategory;
            while (category && category.ID !== "root") {
                itemList.push({ name: category.displayName, url: URLUtils.https("Search-Show", "cgid", category.ID).toString()});
                category = category.parent;
            }
        }

        if (itemList.length > 1) {
            breadcrumb["@context"] = "https://schema.org/";
            breadcrumb["@type"] = "BreadcrumbList" ;
            breadcrumb["itemListElement"] = [];

            var position = 1;
            for (var i = itemList.length - 1; i >= 0; i--) {
                var item = { "@type": "ListItem", "position":position++, "item":{"@id":itemList[i].url, "name":itemList[i].name}};
                breadcrumb["itemListElement"].push(item);
            }
        }

        return JSON.stringify(breadcrumb);
    });
}

function replacePricePlaceholders(text, product) {
    if (!text) return text;

    var placeholderPattern = /"?\[\[current_price\]\]"?/g ;

    return text.replace(placeholderPattern, function () {
        var price = "";

        if (product.price.sales) price = product.price.sales.decimalPrice;
        else if (product.price.list) price = product.price.list.decimalPrice;

        return price;
    });
}

function getColorSwatches(product) {
    var variationAttributes = product.variationAttributes;

    return {
        groups: variationUtils.getColorAttrGroupsByPrice(product),
        selectedColor: variationAttributes ? variationAttributes.find(function (attr) {
            return attr.attributeId === "color" && attr.values && attr.values.find(function (value) {
                return value.selected;
            });
        }) : ""
    };
}

function getFallbackVariantProduct(pid) {
    var ProductMgr = require("dw/catalog/ProductMgr");
    var fallbackVariant = null;
    var productData = ProductMgr.getProduct(pid);
    if (!productData.isMaster() && !productData.isVariationGroup()) return null;

    var masterProduct = productData.masterProduct;
    if (masterProduct.variationGroups.length > 0) {
        for (var j = 0; j < masterProduct.variationGroups.length; j++) {
            var variationGroupProduct = masterProduct.variationGroups[j];
            if (variationGroupProduct.availabilityModel.inStock) {
                fallbackVariant = variationGroupProduct;
                break;
            }
        }
    }

    return fallbackVariant; 
}

module.exports = server.exports();
