"use strict";

var ProductVariationModel = require("dw/catalog/ProductVariationModel");

var base = module.superModule;
var Logger = require("dw/system/Logger");
var Site = require("dw/system/Site");
var JSONHelper = require("*/cartridge/scripts/helpers/json");
var preferences = require("*/cartridge/scripts/helpers/preference");

// pref
var defaultVariationPref = preferences.getValue("defaultVariationValues");
var defaultVariationValues = JSONHelper.parse(defaultVariationPref);

base.getCustomAttribute = function (product, attr) {
    if (!empty(product.custom) && product.custom.hasOwnProperty(attr)) { //eslint-disable-line
        return product.custom[attr];
    }

    return null;
};

// to get the carouselObject when if we have the video custom attribute or else it will be images
base.getCarouselObject = function (req) {
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var ProductMgr = require("dw/catalog/ProductMgr");

    var urlPrefix = preferences.getValue("akamaiPrefix");
    var params = req.querystring;
    var product = ProductFactory.get(params);
    var apiProduct = ProductMgr.getProduct(product.id);
    var images = product.images ? product.images["hi-res"] : [];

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

base.getResources = function getResources() {
    var Resource = require("dw/web/Resource");

    return {
        info_selectforstock: Resource.msg("info.selectforstock", "product",
            "Select Styles for Availability"),
        assistiveSelectedText: Resource.msg("msg.assistive.selected.text", "common", null),
        shopTheLookViewProductDetailsLinkText: Resource.msg("shoplook.popup.viewdetails", "product", null),
    };
};

base.getShopTheLookImages = function (pid) {
    var ProductFactory = require("*/cartridge/scripts/factories/shopLookImage"); 
    var params = {};
    params.pid = pid;
    var images = ProductFactory.get(params);
    return images;
};

base.showProductPage = function showProductPage(querystring, reqPageMetaData) {
    var URLUtils = require("dw/web/URLUtils");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductFactory = require("*/cartridge/scripts/factories/product");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");

    var params = querystring;
    var product = ProductFactory.get(params);

    if (product.productType === "variant" || product.productType === "variationGroup") {
        var prd = ProductMgr.getProduct(params.pid);
        var masterProduct = ProductFactory.get({pid: prd.isMaster() ? prd.ID : prd.masterProduct.ID});

        if (masterProduct && masterProduct.price && masterProduct.price.type === "range") {
            product.rangePrice = masterProduct.price;
        }
    }

    var addToCartUrl = URLUtils.url("Cart-AddProduct");
    var canonicalUrl = URLUtils.url("Product-Show", "pid", product.id);
    var breadcrumbs = this.getAllBreadcrumbs(params.cid, product.id, []).reverse();
    var orderable = this.getOrderableStatus(product.id);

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
        schemaData: schemaData,
        orderable: orderable
    };
};

base.showShopLookPage = function showShopLookPage(querystring, reqPageMetaData) {
    var URLUtils = require("dw/web/URLUtils");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductFactory = require("*/cartridge/scripts/factories/shopTheLook");
    var pageMetaHelper = require("*/cartridge/scripts/helpers/pageMetaHelper");

    var params = querystring;
    var ShopLookproduct = ProductFactory.get(params);

    var addToCartUrl = URLUtils.url("Cart-AddProduct");

    return {
        product: ShopLookproduct.product,
        mainImage: ShopLookproduct.mainImage,
        addToCartUrl: addToCartUrl,
        resources: base.getResources()
    };
};

base.getAllBreadcrumbs = function (cgid, pid, breadcrumbs) {
    var URLUtils = require("dw/web/URLUtils");
    var CatalogMgr = require("dw/catalog/CatalogMgr");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var Resource = require("dw/web/Resource");

    var category;
    var product;
    if (cgid) {
        category = CatalogMgr.getCategory(cgid);
    } else if (pid) {
        product = ProductMgr.getProduct(pid);
        category = product.variant
            ? product.masterProduct.primaryCategory
            : product.primaryCategory;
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

base.getShopTheLookOrderableStatus = function (productID) {
    var flag = true;
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductAvailabilityModel = require("dw/catalog/ProductAvailabilityModel");

    var product = ProductMgr.getProduct(productID);
    if (!product) {
        return false;
    }
    var productMaster = product.master ? product : product.getVariationModel().getMaster();
    var availabilityStatus = productMaster ? productMaster.availabilityModel.availabilityStatus : product.availabilityModel.availabilityStatus;

    if (availabilityStatus && availabilityStatus == ProductAvailabilityModel.AVAILABILITY_STATUS_NOT_AVAILABLE) {
        flag = true;
    }

    return flag;
};

base.getOrderableStatus = function (productID) {
    var flag = true;
    var ProductMgr = require("dw/catalog/ProductMgr");
    var ProductAvailabilityModel = require("dw/catalog/ProductAvailabilityModel");

    var product = ProductMgr.getProduct(productID);
    if (!product) {
        return false;
    }
    var productMaster = product.master ? product : product.getVariationModel().getMaster();
    var availabilityStatus = productMaster ? productMaster.availabilityModel.availabilityStatus : product.availabilityModel.availabilityStatus;

    if (availabilityStatus && availabilityStatus == ProductAvailabilityModel.AVAILABILITY_STATUS_NOT_AVAILABLE) {
        flag = false;
    }

    return flag;
};

base.getAllImages = function (product, type) {
    var images = product.getImages(type);

    if (images.length == 0 && product.master)  {
        var variants = product.getVariants();
        if (!empty(variants)) {
            images = variants[0].getImages(type);
        }
        if (images.length == 0) {
            var product_variants = product.getVariants().iterator();
            while (product_variants.hasNext()) {
                var variant = product_variants.next();
                images = variant.getImages(type);
                if (images.length >= 1) {
                    break;
                }
            }
        }
    }

    // Get alternate images from master product, if product has less than one image or one image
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

        // If more than one images are available for the current product-variation-group, then return those images
        if (currentVariationGroup && currentVariationGroup.getImages(type).length > 1) {
            images = currentVariationGroup.getImages(type);
        } else {
            // Else, fallback to alternate images
            var Resource = require("dw/web/Resource");
            var alternateImages;

            var maxAlternateImages = preferences.getValue("maxAlternateImagesPDP") || Number(Resource.msg("pdp.alternate.images.limit", "product", null));

            // Get the alternate images from the product-variation-group if there is any
            if (currentVariationGroup) {
                alternateImages = base.getCustomAttribute(currentVariationGroup, "gapIncAlternateImages");
            }

            // Generate the objects for alternate images
            if (alternateImages && alternateImages.length > 0) {
                var urlPrefix = preferences.getValue("akamaiPrefix");

                alternateImages = alternateImages.map(function (alternateImage) {
                    return {
                        alt: product.selectedVariant ? product.selectedVariant.name : product.master.name,
                        URL: urlPrefix + alternateImage,
                        title: product.selectedVariant ? product.selectedVariant.name : product.master.name,
                        absURL: urlPrefix + alternateImage
                    };
                });

                images = images.concat(alternateImages.slice(0, maxAlternateImages));
            }
        }
    }

    return images;
};

base.getShopLookImages = function (product, type) {
    var images = product.getImages(type);

    if (images.length == 0) {
        var product_variants = product.getVariants().iterator();
        while (product_variants.hasNext()) {
            var variant = product_variants.next();
            var availabilityStatus = variant.availabilityModel ? variant.availabilityModel.availabilityStatus : '';
            if (availabilityStatus === "IN_STOCK") {
                images = variant.getImages(type);
                if (images.length >= 1) {
                    break;
                }
            }
        }
    }

    // Get alternate images from master product, if product has less than one image or one image
    if (images.length < 1) {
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

        // If more than one images are available for the current product-variation-group, then return those images
        if (currentVariationGroup && currentVariationGroup.getImages(type).length > 1) {
            images = currentVariationGroup.getImages(type);
        } else {
            // Else, fallback to alternate images
            var Resource = require("dw/web/Resource");
            var alternateImages;

            // Get the alternate images from the product-variation-group if there is any
            if (currentVariationGroup) {
                alternateImages = base.getCustomAttribute(currentVariationGroup, "gapIncAlternateImages");
            }

            // Generate the objects for alternate images
            if (alternateImages && alternateImages.length > 0) {
                var urlPrefix = preferences.getValue("akamaiPrefix");

                alternateImages = alternateImages.map(function (alternateImage) {
                    return {
                        alt: product.selectedVariant ? product.selectedVariant.name : product.master.name,
                        URL: urlPrefix + alternateImage,
                        title: product.selectedVariant ? product.selectedVariant.name : product.master.name,
                        absURL: urlPrefix + alternateImage
                    };
                });

                images = images.concat(alternateImages.slice(0, 1));
            }
        }
    }

    return images;
};

function getDefaultSizeGuide() {
    var CUSTOM_OBJECT_SIZE_GUIDE = "SizeGuide";
    var GAP_CUSTOM_OBJECT_DEFAULT = "GapSizeChartDefault";
    var BR_CUSTOM_OBJECT_DEFAULT = "BrSizeChartDefault";
    var CustomObjectMgr = require("dw/object/CustomObjectMgr");
    var sizeGuide, sizeChartJSON, sizeChartVariables;
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var activeBrand = BrandHelper.getActiveBrandId();

    try {
        // default json
        if (activeBrand && activeBrand == "br") {
            sizeGuide = CustomObjectMgr.getCustomObject(CUSTOM_OBJECT_SIZE_GUIDE, BR_CUSTOM_OBJECT_DEFAULT);
        } else {
            sizeGuide = CustomObjectMgr.getCustomObject(CUSTOM_OBJECT_SIZE_GUIDE, GAP_CUSTOM_OBJECT_DEFAULT);
        }
        if (!empty(sizeGuide) && sizeGuide.custom.sizeChartJSON) {
            sizeChartJSON = sizeGuide.custom.sizeChartJSON;
            sizeChartVariables = sizeGuide.custom.sizeChartVariables;
        }
    } catch (error) {
        Logger.error("Error while getting default size guide");
    }

    return {
        sizeChartJSON: sizeChartJSON,
        sizeChartVariables: sizeChartVariables
    };
}
base.getSizeChartHtml = function (sizeChartId) {
    var Template = require("dw/util/Template");
    var HashMap = require("dw/util/HashMap");
    var Resource = require("dw/web/Resource");
    var URLUtils = require("dw/web/URLUtils");
    var CustomObjectMgr = require("dw/object/CustomObjectMgr");
    var CUSTOM_OBJECT_SIZE_GUIDE = "SizeGuide";
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var activeBrand = BrandHelper.getActiveBrandId();
    var content = "";
    var defaultSizeGuide = {};
    var model = new HashMap();
    var sizeChartJSON, sizeChartVariables, sizeGuide, SizeGuideDropDown = {};

    if (!sizeChartId) {
        Logger.error("Error - size guide id is empty");
        return content;
    }

    try {
        SizeGuideDropDown = preferenceHelper.getBrandValueFromJson("SizeGuideDropDown");
        sizeGuide = CustomObjectMgr.getCustomObject(CUSTOM_OBJECT_SIZE_GUIDE, sizeChartId);
        if (!empty(sizeGuide) && sizeGuide.custom.sizeChartJSON) {
            sizeChartJSON = sizeGuide.custom.sizeChartJSON;
            sizeChartVariables = sizeGuide.custom.sizeChartVariables;

        } else {
            defaultSizeGuide = getDefaultSizeGuide();
            sizeChartJSON = defaultSizeGuide.sizeChartJSON;
            sizeChartVariables = defaultSizeGuide.sizeChartVariables;
        }
    } catch (e) {
        Logger.error("SizeGuide:Get():error while doing GetSizeChart for Size {0}. Error: {1} ", sizeChartId, e.message);
        // default json
        defaultSizeGuide = getDefaultSizeGuide();
        sizeChartJSON = defaultSizeGuide.sizeChartJSON;
        sizeChartVariables = defaultSizeGuide.sizeChartVariables;
    }
    model.sizeChartJSON = sizeChartJSON ? JSONHelper.parse(sizeChartJSON) : {};
    model.sizeChartVariables = sizeChartVariables ? JSONHelper.parse(sizeChartVariables) : {};
    model.SizeGuideDropDown = SizeGuideDropDown;
    model.activeBrand = activeBrand ? activeBrand : Resource.msg("global.brand.gap", "common", null); //session.custom.currentSite
    model.getUpdatedSizeChartLink = URLUtils.url("Product-GetUpdatedChart").toString();

    return new Template("product/components/sizeguidedata").render(model).text;
};

base.getUpdateChart = function (req) {
    var sizeGuideJson = req.querystring.sizeGuideJson;
    var sizeGuideJsonParse = JSONHelper.parse(sizeGuideJson);
    var sizeChartJSON = "";
    var model = {};
    var defaultSizeGuide = {};
    try {
        var CustomObjectMgr = require("dw/object/CustomObjectMgr");
        var CUSTOM_OBJECT_SIZE_GUIDE = "SizeGuide";
        var sizeGuides = CustomObjectMgr.getAllCustomObjects(CUSTOM_OBJECT_SIZE_GUIDE);
        var sizeGuide = "";
        var sizeChartVariables = "";
        var sizeChartVariablesParse = {};
        while (sizeGuides.hasNext()) {
            sizeGuide = sizeGuides.next();
            sizeChartVariables = sizeGuide.custom.sizeChartVariables;
            if (sizeChartVariables) {
                sizeChartVariablesParse = JSONHelper.parse(sizeChartVariables);
                if (sizeChartVariablesParse.division === sizeGuideJsonParse.division && sizeChartVariablesParse.category === sizeGuideJsonParse.category) {
                    sizeChartJSON = sizeGuide.custom.sizeChartJSON;
                    break;
                }
            }
        }
        sizeGuides.close();
        if (sizeChartJSON == null || empty(sizeChartJSON)) {
            defaultSizeGuide = getDefaultSizeGuide();
            sizeChartJSON = defaultSizeGuide.sizeChartJSON;
        }
    }
    catch (e) {
        Logger.error("parse error: {0}", sizeGuide.custom.sizeChartNumID);
        Logger.error("SizeGuide:GetUpdatedChart():error while doing GetUpdatedChart for Size {0}, Stack {1}", e.message, e.stack);
        defaultSizeGuide = getDefaultSizeGuide();
        sizeChartJSON = defaultSizeGuide.sizeChartJSON;
    }
    model.sizeChartJSON = sizeChartJSON ? JSONHelper.parse(sizeChartJSON) : {};
    return model;
};

base.getWishlistProducts = function (req) {
    var productListHelper = require("*/cartridge/scripts/productList/productListHelpers");
    var collections = require("*/cartridge/scripts/util/collections");
    var list = productListHelper.getCurrentOrNewList(req.currentCustomer.raw, { type: 10 });
    var wishlistItems = [];

    collections.forEach(list.items, function (item) {
        wishlistItems.push(item.productID);
    });

    return JSON.stringify(wishlistItems);
};

base.sortedVariationAttributes = function (variationAttributes) {
    var Resource = require("dw/web/Resource");

    var variationAttrOrder = preferences.getValue("variationAttrOrder") || Resource.msg("product.variation.attributes.order", "product", null);
    var variationAttrArrayID = variationAttrOrder.split(",");

    //Filter out 'Not applicable'
    variationAttributes = variationAttributes.filter(function (variationAttribute) {
        var variationAttributeDisplayValue = variationAttribute.displayValue || "";
        if (!empty(defaultVariationValues) && !empty(defaultVariationValues[variationAttribute.attributeId])) {
            var attrValues = defaultVariationValues[variationAttribute.attributeId].toString().replace(/ /g, "").toLowerCase();
        }
        variationAttributeDisplayValue = variationAttributeDisplayValue.replace(/ /g, "").toLowerCase();
        return !(variationAttributeDisplayValue.match(attrValues));
    });

    //Sort attribute values
    variationAttributes.sort(function (a, b) {
        if (variationAttrArrayID.indexOf(a.id) > variationAttrArrayID.indexOf(b.id)) {
            return 1;
        }
        return -1;
    });

    return variationAttributes;
};

base.sortedSwatches = function (swatches) {

    //Sorting swatch values
    swatches.sort(function (a, b) {
        // Check both a and b are of type number, before sorting
        if (!Number.isNaN(a.id) && !Number.isNaN(b.id) && Number(a.id) > Number(b.id)) {
            return 1;
        }
        return -1;
    });

    return swatches;
};

base.sortedSizeFiltersOnPLP = function (sizeFilters) {

    var sizeFiltersOrder = preferences.getValue("sizeAttributeOrder") || "";
    var sizeFiltersArray = sizeFiltersOrder.split(",");

    //If size filters are not empty in prefs, then sort them by values
    if (sizeFiltersArray.length > 0) {
        sizeFilters.sort(function (a, b) {
            if (sizeFiltersArray.indexOf(a.value) > sizeFiltersArray.indexOf(b.value)) {
                return 1;
            }
            return -1;
        });
    }

    return sizeFilters.filter(function (filter) {
        return !!filter.value;
    });
};

base.generateBrandSpecificProductUrl = function (lineItem) {
    var URLUtils = require("dw/web/URLUtils");
    var Resource = require("dw/web/Resource");

    var enableBrandSwitchByHostname = Site.current.preferences.custom.enableBrandSwitchByHostname;
    var gapHostName = Site.current.preferences.custom.gapHostName;
    var brHostName = Site.current.preferences.custom.brHostName;
    var gapBrandName = Resource.msg("global.brand.gap", "common", null);
    var url = URLUtils.url("Product-Show", "pid", lineItem.id);

    if (!enableBrandSwitchByHostname) {
        url.append("brand", lineItem.brand);
    }

    var brandUrl;
    if (lineItem.brand == gapBrandName) {
        brandUrl =  URLUtils.sessionRedirect(gapHostName, url).toString();
    } else {
        brandUrl =  URLUtils.sessionRedirect(brHostName, url).toString();
    }

    return brandUrl;
};

/**
 *  @description
 *  Returns the product variation value for the given attribute
 *  If the attribute is whitelisted, returns empty string, If the attribute is not whitelisted, returns the variation value
 *
 * @param {dw.catalog.Product} product
 * @param {String} attr
 * @returns {String} variationValue
 */
base.getProductVariationValue = function (product, attr) {
    var variationModel = product.getVariationModel();
    var variationAttr = !empty(variationModel) ? variationModel.getProductVariationAttribute(attr) : null;
    var selectedValueOrNull = !empty(variationAttr) ? variationModel.getSelectedValue(variationAttr) : null;
    var variationValue = selectedValueOrNull ? selectedValueOrNull.displayValue : (this.getCustomAttribute(product, attr) || "");

    if (!empty(defaultVariationValues) && !empty(defaultVariationValues[attr])) {
        variationValue = defaultVariationValues[attr].indexOf(variationValue.toLowerCase()) == -1 ? variationValue : "";
    }

    return variationValue;
};

/**
 * If a product is master and only have one variant for a given attribute - auto select it
 * @param {dw.catalog.Product} apiProduct - Product from the API
 * @param {Object} params - Parameters passed by querystring
 *
 * @returns {Object} - Object with selected parameters
 */
function normalizeSelectedAttributes(apiProduct, params) {
    var collections = require("*/cartridge/scripts/util/collections");
    if (!apiProduct.master) {
        return params.variables;
    }

    var variables = params.variables || {};
    if (apiProduct.variationModel) {
        collections.forEach(apiProduct.variationModel.productVariationAttributes, function (attribute) {
            var allValues = apiProduct.variationModel.getAllValues(attribute);
            if (allValues.length === 1) {
                variables[attribute.ID] = {
                    id: apiProduct.ID,
                    value: allValues.get(0).ID
                };
            }
        });
    }

    return Object.keys(variables) ? variables : null;
}

/**
 * Get information for model creation
 * @param {dw.catalog.Product} apiProduct - Product from the API
 * @param {Object} params - Parameters passed by querystring
 *
 * @returns {Object} - Config object
 */
base.getConfig = function (apiProduct, params) {
    var collections = require("*/cartridge/scripts/util/collections");
    var variables = normalizeSelectedAttributes(apiProduct, params);
    var variationModel = base.getVariationModel(apiProduct, variables);
    if (variationModel) {
        apiProduct = variationModel.selectedVariant || collections.find(variationModel.variationGroups, function (variation) {
            if (variables && variables.color && variation.ID ===  variables.color.value) {
                apiProduct = variation;
            }
        }) || apiProduct; // eslint-disable-line
    }
    var PromotionMgr = require("dw/campaign/PromotionMgr");
    var promotions = PromotionMgr.activeCustomerPromotions.getProductPromotions(apiProduct);
    var optionsModel = base.getCurrentOptionModel(apiProduct.optionModel, params.options);
    var options = {
        variationModel: variationModel,
        options: params.options,
        optionModel: optionsModel,
        promotions: promotions,
        quantity: params.quantity,
        variables: variables,
        apiProduct: apiProduct,
        productType: base.getProductType(apiProduct)
    };

    return options;
};

/**
 *  @description
 *  Returns the product recommendations for the given product
 * 
 * @param {dw.catalog.Product} product
 * @returns {List} productRecList
 */
base.getProductRecommendations = function (productID) {
    var ProductMgr = require("dw/catalog/ProductMgr");
    var cartHelpers = require("*/cartridge/scripts/cart/cartHelpers");
    var ArrayList = require("dw/util/ArrayList");
    var productObject = ProductMgr.getProduct(productID);
    var PDPRecommendations = productObject.getRecommendations();
    var productRecList = new ArrayList();
    for (var i = 0; i < PDPRecommendations.length; i++) {
        var productRec = PDPRecommendations[i];
        var productObj = productRec.recommendedItem.master || productRec.recommendedItem.variationGroup ? productRec.recommendedItem : productRec.recommendedItem.masterProduct;
        var isProductInStock = cartHelpers.isProductInStock(productObj.ID);
        if (isProductInStock) {
            productRecList.add(productObj.ID);
        }
    }
    return productRecList;
};

module.exports = base;
