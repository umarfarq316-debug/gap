"use strict";

/* global request */

var ProductMgr = require("dw/catalog/ProductMgr");
var OrderMgr = require("dw/order/OrderMgr");
var BasketMgr = require("dw/order/BasketMgr");
var CatalogMgr = require("dw/catalog/CatalogMgr");
var StringUtils = require("dw/util/StringUtils");
var UUIDUtils = require("dw/util/UUIDUtils");
var Promotion = require("dw/campaign/Promotion");
var Money = require("dw/value/Money");
var MessageDigest = require("dw/crypto/MessageDigest");
var Resource = require("dw/web/Resource");
var Logger = require("dw/system/Logger");
var ArrayList = require("dw/util/ArrayList");

var preferences = require("*/cartridge/scripts/helpers/preference");
var variationUtils = require("*/cartridge/scripts/product/variationUtils");
var ProductFactory = require("*/cartridge/scripts/factories/product");
var cookieUtil = require("*/cartridge/scripts/helpers/cookieUtils");

// Shouldn't be needed, but here for someone who requested
var encodeHttpParameterMapFlag = false;

function enc(a) {
    //  This changes the default JSON.stringify output of /" to &quot;
    if (encodeHttpParameterMapFlag) {
        return StringUtils.encodeString("" + a, StringUtils.ENCODE_TYPE_HTML);
    }
    return a;
}

// Get the product category name and ID's
function getProductCategoryInfo(product, cgid) {
    var categoryInfo = {name: "", ID: ""};

    try {
        var productCategory = null;

        if (!empty(cgid)) {
            productCategory = CatalogMgr.getCategory(cgid);

            return {
                ID: productCategory ? productCategory.ID : "",
                name: productCategory ? productCategory.displayName : ""
            };
        }

        if (product.primaryCategory != null) {
            productCategory = product.getPrimaryCategory();
        } else if (!product.isMaster() && product.getVariationModel().master != null) {
            productCategory = product.getVariationModel().master.getPrimaryCategory();
        }

        if (!empty(productCategory) && !empty(productCategory.getID())) {
            return {
                ID: productCategory.ID,
                name: productCategory.displayName
            };

        } else if (!empty(product.custom.assignedCategoryIds)) {
            var assignedCategories = new ArrayList(product.custom.assignedCategoryIds);
            var assignedCategory = CatalogMgr.getCategory(assignedCategories[0]);

            return {
                ID: assignedCategory ? assignedCategory.ID : "",
                name: assignedCategory ? assignedCategory.displayName : ""
            };
        }
    } catch (error) {
        Logger.error("Error while fetching category information: " + error.toString());
    }

    return categoryInfo;
}


/**
 * Gets the colan seperated product category hierarchy for a given product
 * @param {dw.catalog.Product} product - the product to get the category hierarchy for
 * @param {string} cgid - the category ID
 * @returns {string} the product category hierarchy
 */
function getProductCategoryHierarchy(product, cgid) {
    var categoryHierarchy = "";

    try {
        var productCategory = getProductCategoryInfo(product, cgid);

        if (!empty(productCategory.ID)) {
            var category = CatalogMgr.getCategory(productCategory.ID);
            var categories = new ArrayList();

            while (!empty(category) && Object.hasOwnProperty.call(category, "parent")) {
                if (category.parent.isRoot()) {
                    break;
                }

                if (category.isOnline()) {
                    categories.addAt(0, category);
                }

                category = category.getParent();
            }

            for (var i = 0; i < categories.size(); i++) {
                categoryHierarchy += (i != 0 ? ":"  : "") + categories[i].displayName;
            }
        }
    } catch (error) {
        Logger.error(error);
    }

    return categoryHierarchy;
}

// Category channel ID
function getCategoryChannel(pCategoryID, dl) {
    var category;
    var pageContextType = dl.page_type ? dl.page_type : "";
    var isPdpOrPlp = (pageContextType === "Category" || pageContextType === "Product") ? true : false;

    if (pCategoryID) {
        var catID = StringUtils.decodeString(pCategoryID, StringUtils.ENCODE_TYPE_HTML);
        category = CatalogMgr.getCategory(catID);

        if (category) {
            while (category.parent != null && category.parent.parent != null && !category.parent.parent.root && !isPdpOrPlp) {
                category = category.parent;
            }
        }
    }

    return category;
}

// Product level discount
function getProductLineBrandDiscount(order) {
    var productLines = order.getAllProductLineItems().toArray(),
        lineDiscount = [], lineCouponDiscount = [], total, couponTotal,
        absVal, absCouponVal, formattedVal, formattedCouponVal;

    for (var pli of productLines) {
        var priceAdjustments = pli.getPriceAdjustments().toArray();

        total = new Money(0, order.currencyCode);
        couponTotal = new Money(0, order.currencyCode);

        for (var pa of priceAdjustments) {
            total = total.add(pa.price);
            if (pa.isBasedOnCoupon()) {
                couponTotal = couponTotal.add(pa.price);
            }
        }

        absVal = Math.abs(total.value);
        absCouponVal = Math.abs(couponTotal.value);
        formattedVal = new Money(absVal, order.currencyCode).toNumberString();
        formattedCouponVal = new Money(absCouponVal, order.currencyCode).toNumberString();
        lineDiscount.push(formattedVal);
        lineCouponDiscount.push(formattedCouponVal);
    }

    return {
        lineDiscount: lineDiscount,
        lineCouponDiscount: lineCouponDiscount
    };
}

// order level discounts
function getOrderLevelDiscounts(order) {
    var proratedTotalAmt = [];
    var proratedCouponTotalAmt = [];

    for (var i = 0; i < order.allProductLineItems.length; i++) {
        var pli = order.allProductLineItems[i];
        var proratedPromos = pli.getProratedPriceAdjustmentPrices();
        var proratedTotal = new Money(0.00, order.currencyCode);
        var proratedCouponTotal = new Money(0.00, order.currencyCode);

        // prorated prices on each line item
        var promotionEntries= proratedPromos.entrySet().toArray();
        for (var promoEntry of promotionEntries) {
            if (promoEntry.key.promotion.promotionClass == Promotion.PROMOTION_CLASS_ORDER) {
                proratedTotal = proratedTotal.add(promoEntry.value);

                if (promoEntry.key.isBasedOnCoupon()) {
                    proratedCouponTotal = proratedCouponTotal.add(promoEntry.value);
                }
            }
        }

        var absProratedVal = Math.abs(proratedTotal.value);
        var absProratedCouponVal = Math.abs(proratedCouponTotal.value);
        var formattedProratedVal = new Money(absProratedVal, order.currencyCode).toNumberString();
        var formattedProratedCouponVal = new Money(absProratedCouponVal, order.currencyCode).toNumberString();

        proratedTotalAmt.push(formattedProratedVal);
        proratedCouponTotalAmt.push(formattedProratedCouponVal);
    }

    return {
        proratedTotalAmt: proratedTotalAmt,
        proratedCouponTotalAmt: proratedCouponTotalAmt
    };
}

// products gross retail price
function getProductGrossRetailAmt(order) {
    var productLines = order.getAllProductLineItems().toArray(),
        grossRetail = [], total;

    for (var pli of productLines) {
        total = new Money(0, order.currencyCode);
        var product = pli.getProduct();
        var priceModel = product.priceModel;
        if (priceModel) {
            total = total.add(priceModel.price);
        }

        var absVal = Math.abs(total.value);
        var formattedVal = new Money(absVal, order.currencyCode).toNumberString();
        grossRetail.push(formattedVal);
    }

    return grossRetail;
}

// shipping Options
function getShippingMethodByID(order) {
    var shipment = order.getDefaultShipment();
    var ShippingMgr = require("dw/order/ShippingMgr");
    var shippingModel = ShippingMgr.getShipmentShippingModel(shipment);
    var shippingMethodID = order.getDefaultShipment().getShippingMethodID();
    var shippingMethodsIt = shippingModel.getApplicableShippingMethods().iterator();
    while (shippingMethodsIt.hasNext())
    {
        var shippingMethod = shippingMethodsIt.next();
        if (shippingMethod.ID == shippingMethodID)
        {
            return shippingMethod;
        }
    }
}

/**
 * Returns the customer's zip code.
 *
 * @param {dw.order.Order} order - the order object
 * @return {string} the customer's zip code
 */
function getCustomerZipCode(order) {
    var shipment = order.getDefaultShipment();
    var postalCode = "";

    if (shipment) {
        var shippingAddress = shipment.getShippingAddress();
        if (shippingAddress) {
            postalCode = shippingAddress.postalCode;
        }
    }

    return postalCode;
}

/**
 * Returns the ID of the variation group that the given product belongs to.
 *
 * @param {dw.catalog.Product} product - The product to get the variation group ID for.
 * @returns {string} The ID of the variation group.
 */
function getVariationGroupID(product) {
    var variationGroupID = "";
    var variationModel = product.getVariationModel();

    if (!product || product.isMaster()) {
        return variationGroupID;
    }

    if (product.isVariationGroup()) {
        return product.getID();
    }

    var variationGroups = variationModel ? variationModel.getVariationGroups().toArray() : [];

    for (var variationGroup of variationGroups) {
        var variants = variationGroup.getVariants().toArray();
        variants.forEach(function (variant) {
            if (variant.getID() === product.getID()) {
                variationGroupID = variationGroup.getID();
                return;
            }
        });
    }

    return variationGroupID;
}

// Product info which is added to bag
function getProductData(req) {
    var product = ProductFactory.get(req.form);
    product.productQty = parseInt(req.form.quantity, 10);
    product.categories = getProductCategoryInfo(product.raw, req.querystring.cgid);
    product.masterId = product.raw.isVariant() || product.raw.isVariationGroup() ? product.raw.getMasterProduct().getID() : product.id;
    product.brandId = product.raw.brand ? product.raw.brand.toUpperCase() : "";
    product.fit = product.brand || "";

    return product;
}

// Returns all product line info in the lineItem container
function getProductLineItemsData(dl, productLineItems, httpParameterMap) {
    dl.product_id = [];
    dl.product_name = [];
    dl.product_brand = [];
    dl.product_size = [];
    dl.product_category = [];
    dl.product_category_id = [];
    dl.product_sku = [];
    dl.product_quantity = [];
    dl.product_cc_id  = [];
    dl.product_markdown_amount_bag = dl.product_markdown_amount_bag || [];
    dl.product_gross_merchandise_bag = dl.product_gross_merchandise_bag || [];

    for (var itemIndex = 0; itemIndex < productLineItems.length; itemIndex += 1) {
        var lineItem = productLineItems[itemIndex];
        var currentProduct = lineItem.product;

        if (currentProduct != null) {
            var productId = currentProduct.getID();

            var productModel = ProductFactory.get({ pid: productId });
            var listPrice, unitMarkdownAmount, lineMarkdownAmount;

            var priceModel = productModel.price;

            if (productModel && (dl.page_type == "MiniCart" || dl.page_type == "ShoppingBag")) {
                listPrice = new Money((priceModel.list ? priceModel.list.value : (priceModel.sales.value || 0)), session.currency.currencyCode);
                unitMarkdownAmount = listPrice.subtract(lineItem.basePrice);
                lineMarkdownAmount = unitMarkdownAmount.multiply(lineItem.quantityValue);

                dl.product_markdown_amount_bag.push("" + lineMarkdownAmount.toNumberString());
                dl.product_gross_merchandise_bag.push("" + lineItem.grossPrice.toNumberString());
            }

            if (productModel && dl.page_type == "OrderConfirmation") {
                listPrice = new Money((priceModel.list ? priceModel.list.value : (priceModel.sales.value || 0)), session.currency.currencyCode);
                unitMarkdownAmount = listPrice.subtract(lineItem.basePrice);
                lineMarkdownAmount = unitMarkdownAmount.multiply(lineItem.quantityValue);

                dl.product_markdown_amount.push("" + lineMarkdownAmount.toNumberString());
                dl.product_gross_merchandise.push("" + lineItem.grossPrice.toNumberString());
            }

            var masterId = "";
            var product_sku = "";
            if (currentProduct.isVariant() || currentProduct.isVariationGroup()) {
                masterId = currentProduct.getMasterProduct().getID();
                product_sku = currentProduct.getID();
            } else {
                masterId = currentProduct.getID();
            }

            dl.product_id.push(masterId);
            dl.product_sku.push(product_sku);
            dl.product_name.push("" + currentProduct.getName());

            //passing product_cc_id to ShoppingBag
            if (dl.page_type == "ShoppingBag") {
                var variationGroupID = getVariationGroupID(currentProduct);
                dl.product_cc_id.push(variationGroupID);
            }

            var productBrand = currentProduct.getBrand();
            dl.product_brand.push("" + (productBrand ? productBrand.toUpperCase() : ""));

            var productCategory = getProductCategoryInfo(currentProduct);
            dl.product_category.push(productCategory.name);
            dl.product_category_id.push(productCategory.ID);
            dl.product_quantity.push("" + lineItem.getQuantityValue().toString());

            var attributeValues = variationUtils.getAttributeValues(currentProduct.variationModel);
            dl.product_size.push("" + attributeValues.size.join(","));
        }
    }

    if (httpParameterMap && !empty(httpParameterMap.orderno.value) && dl.page_type == "OrderConfirmation") {
        var brand_mix = [];

        dl.product_brand = dl.product_brand.map(brand => brand + "_JP"); // Add _JP suffix as per business need

        dl.product_brand.forEach(function (brand) {
            if (brand_mix.indexOf(brand) === -1) {
                brand_mix.push(brand);
            }
        });

        dl.brand_mix = brand_mix.join(":");
    }

    return dl;
}

// Returns the all product line info for mini cart view
function getMinicartLineItemsData(basket) {
    var lines = {page_type: "MiniCart"};
    getProductLineItemsData(lines, basket.getAllProductLineItems().toArray());

    return lines;
}

// Sets the partner cookie
function setPartnerCookie(req) {
    var Site = require("dw/system/Site");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var success = false;

    if (Site.getCurrent().getCustomPreferenceValue("tealium_enabled_flag")) {
        var httpParams = req.httpParameterMap;
        var naturalSearchHit = null;

        var referrers = preferences.getBrandValueFromJson("tealium_referrers");
        var cookieData = {
            name:"PARTNER",
            maxAge: preferences.getValue("tealium_partner_cookie_maxAge"),
            domain: req.host
        };

        try {

            if (httpParams && referrers && referrers[httpParams.index]) {
                naturalSearchHit = referrers[httpParams.index].code;
            }

            if (httpParams.isParameterSubmitted("TID") ||
                httpParams.isParameterSubmitted("tid") || naturalSearchHit) {

                var tid, ap = "";
                if (httpParams.isParameterSubmitted("TID") && httpParams.get("TID").getValue())  {
                    tid = httpParams.get("TID").getValue();
                } else if (httpParams.isParameterSubmitted("tid") && httpParams.get("tid").getValue()) {
                    tid = httpParams.get("tid").getValue();
                } else {
                    tid = naturalSearchHit;
                }

                if (httpParams.isParameterSubmitted("AP")) {
                    ap = httpParams.get("AP").getValue();
                } else if (httpParams.isParameterSubmitted("ap")) {
                    ap = httpParams.get("ap").getValue();
                }

                var brandCode = BrandHelper.isGAPBrand() ? 1 : 2;
                var expDate = new Date().getTime() + 7*24*60*60*1000;
                var clickDate = new Date().getTime() + 24*60*60*1000;
                var cookieValue = [brandCode, tid, ap, expDate, clickDate];

                cookieData.value = cookieValue.join("|||");
            } else if (httpParams.get("partner").getValue()) {
                cookieData.value = httpParams.get("partner").getValue();
            }

            cookieUtil.setCookie(cookieData);

            success = true;
        } catch (error) {
            Logger.error("Unable to set partner cookie due to " + error.toString());
        }
    }

    return { success: success };
}

// Constructs the data layer to be sent to utag
function buildDataLayer(httpParameterMap) {
    var dl = {};
    var order;
    var pageCategoryId;
    var product, currentProduct, productId, productSet;
    var customer;
    var productLineItems = null;
    var searchTerm, searchResultsCount;
    var attributeValues;
    var category;
    var productCategoryID;
    var productBrand;
    var pageTitle;

    try {
        var b = httpParameterMap;
        var brandPreferences = preferences.getBrandValueFromJson("brandSpecificTealiumPreferences");
        var brandCode = (brandPreferences && brandPreferences.id) ? brandPreferences.id : "";
        dl.business_unit_id = (brandPreferences && brandPreferences.businessUnitID) ? brandPreferences.businessUnitID : "";
        dl.page_name = brandCode + ":browse";
        dl.page_type = "" + enc(httpParameterMap.pagecontexttype);
        dl.sfcc = "true";

        pageTitle = (httpParameterMap.pagecontexttitle && httpParameterMap.pagecontexttitle.value !== "null") ? ("" + enc(httpParameterMap.pagecontexttitle)) : dl.page_type;
        // Setting to null when value is an empty string
        productId = "" + httpParameterMap.productid.value || null;
        pageCategoryId = !empty(httpParameterMap.pagecgid.value) ? httpParameterMap.pagecgid.value : null;
        searchResultsCount = "" + httpParameterMap.searchresultscount.value || null;
        searchTerm = "" + httpParameterMap.searchterm.value || null;

        if (dl.page_type === "Home") {
            dl.page_name = dl.page_name + ":" + dl.page_type;
            dl.channel = brandCode + ":home";
        }

        if (dl.page_type === "Profile") {
            dl.page_name = dl.page_name + ":" + dl.page_type;
            if (pageTitle !== dl.page_type) {
                dl.page_name += ":" + pageTitle;
            }
            dl.channel = brandCode + ":profile";
        }

        if (dl.page_type === "Error_Page") {
            dl.page_name = dl.page_name + ":" + pageTitle;
            dl.channel = brandCode + ":" + pageTitle;
        }

        // cookies
        var dl_locale = "";
        var c_locale = cookieUtil.getCookie("locale");
        var r_locale = request.getLocale();
        if (!empty(c_locale)) {
            if (c_locale.value == r_locale) {
                dl_locale = c_locale.value;
            }
        }

        if (empty(dl_locale)) {
            cookieUtil.setCookie({name: "locale", value: r_locale});
            dl_locale = r_locale;
        }

        if (empty(session.custom.entryBrand) || empty(request.httpReferer)) {
            var brandValue = brandPreferences["entry_brand"];
            session.custom.entryBrand = brandValue;
        }

        var shopperID = cookieUtil.getCookie("unknownShopperId");
        if (empty(shopperID)) {
            shopperID = { value: UUIDUtils.createUUID() };
            cookieUtil.setCookie({name: "unknownShopperId", value: shopperID.value});
        }

        dl.language_code = dl_locale;
        dl.locale = dl_locale;
        dl.entry_brand = session.custom.entryBrand;
        dl.unknown_shopper_id = shopperID.value;

        //ABseg
        //PARTNER

        // dl.ABSeg = "";
        // dl.PARTNER = "";

        customer = session.getCustomer();
        var basket = BasketMgr.getCurrentBasket();

        var digest = new MessageDigest(MessageDigest.DIGEST_SHA_256);
        if (customer.registered && customer.authenticated) {
            dl.hashed_customer_email =  digest.digest(customer.getProfile().getEmail());
        } else if (basket && basket.getCustomerEmail()) {
            dl.hashed_customer_email =  digest.digest(basket.getCustomerEmail());
        }

        dl.customer_uuid = "";
        if (customer.authenticated && !customer.getExternalProfiles().isEmpty()) {
            dl.customer_uuid = customer.getExternalProfiles()[0].externalID;
        }

        if (httpParameterMap.contentsearchresultscount.value != null && productId != null && pageCategoryId == null) {
            dl.search_results = "" + enc(httpParameterMap.contentsearchresultscount.value);
            dl.page_type = "content search";
        }

        if (searchResultsCount != null && productId == null && pageCategoryId == null) {
            dl.internal_search_results = enc(searchResultsCount);
            dl.page_type = "Search";
            dl.channel = brandCode + ":" + dl.page_type;
            dl.page_name = dl.page_name + ":" + dl.page_type;
        }

        if (pageCategoryId != null && productId == null) {
            dl.page_type = "Category";
            category = getCategoryChannel(pageCategoryId, dl);
            var categoryName = category ? category.displayName : "";

            dl.channel = brandCode + (categoryName ? ":" + categoryName : "");
            dl.category_id = enc(pageCategoryId);
            dl.page_name = dl.page_name + ":" + dl.page_type;
            dl.category_name = enc(categoryName);
        }

        if (searchTerm != null) {
            dl.internal_search_keyword = brandCode + ":" + enc(searchTerm);
        }

        if (productId != null) {
            var masterId = "";
            product = ProductMgr.getProduct(productId);

            if (product != null) {
                dl.page_name = dl.page_name + ":" + getProductCategoryHierarchy(product, pageCategoryId);

                if (product.isProduct()) {
                    var productCategory = getProductCategoryInfo(product, pageCategoryId);
                    category = getCategoryChannel((pageCategoryId ? pageCategoryId : productCategoryID), dl);
                    dl.channel = brandCode + (category ? ":" + category.displayName : "");

                    if (product.isVariant() ||  product.isVariationGroup()) {
                        masterId = product.getMasterProduct().getID();
                    } else {
                        masterId = product.getID();
                    }

                    productBrand = product.getBrand();
                    // Product values always an array, even when just one item in there
                    dl.product_id = ["" + masterId];
                    dl.product_cc_id  = ["" + getVariationGroupID(product)];
                    dl.product_name = ["" + product.getName()];
                    dl.product_brand = ["" + (productBrand ? productBrand.toUpperCase() : "")];

                    if (pageCategoryId != null) {
                        dl.product_category = [category ? category.displayName : ""];
                        dl.product_category_id = [pageCategoryId];
                    } else {
                        dl.product_category = [productCategory.name];
                        dl.product_category_id = [productCategory.ID];
                    }

                    attributeValues = variationUtils.getAttributeValues(product.variationModel);
                    dl.product_size = ["" + attributeValues.size.join(",")];
                } else { // If not a product then it is a product set
                    productSet = product.getProductSetProducts();
                    dl.product_id = [];
                    dl.product_name = [];
                    dl.product_brand = [];
                    dl.product_category = [];
                    dl.product_category_id = [];
                    dl.product_size = [];

                    for (var index = 0; index < productSet.length; index += 1) {
                        currentProduct = productSet[index];
                        dl.product_id.push("" + currentProduct.getID());
                        dl.product_name.push("" + currentProduct.getName());

                        productBrand = currentProduct.getBrand();
                        dl.product_brand.push("" + (productBrand ? productBrand.toUpperCase() : ""));

                        if (pageCategoryId != null) {
                            category = getCategoryChannel(pageCategoryId, dl);
                            dl.product_category.push(category ? category.displayName : "");
                            dl.product_category_id.push(pageCategoryId);
                        } else {
                            var productSetCategory = getProductCategoryInfo(product);
                            dl.product_category.push(productSetCategory.name);
                            dl.product_category_id.push(productSetCategory.ID);
                        }

                        attributeValues = variationUtils.getAttributeValues(currentProduct.variationModel);
                        dl.product_size.push("" + attributeValues.size.join(","));
                    }
                }
            }
        }

        if (!empty(httpParameterMap.orderno.value) && dl.page_type == "OrderConfirmation") {
            order = OrderMgr.getOrder(httpParameterMap.orderno.value);
            productLineItems = order.getProductLineItems();

            var hasPickup = false;
            var hasShip = false;

            try {
                var plis = order.getAllProductLineItems().toArray();

                plis.forEach(function (pli) {
                    var ft = (pli.custom && pli.custom.fulfillmentType)
                        ? String(pli.custom.fulfillmentType).toLowerCase()
                        : 'ship';

                    if (ft === 'pickup') {
                        hasPickup = true;
                    } else {
                        hasShip = true;
                    }
                });

            } catch (e) {
                hasShip = true; // safe fallback
            }

            // Apply NA standardized values
            if (hasPickup && !hasShip) {
                dl.bopis_enabled = "true";
                dl.bopis_order_type = "pickupitemsOnly";
            } else if (hasPickup && hasShip) {
                dl.bopis_enabled = "true";
                dl.bopis_order_type = "shipAndPickup";
            } else {
                dl.bopis_enabled = "false";
                dl.bopis_order_type = "shipitemsOnly";
            }

            // Set Tealium DL fields
            dl.page_name = dl.page_name = Resource.msgf("tealium.pagename.checkout.step.confirmation", "common", null, brandCode);
            dl.channel = brandCode + ":" + dl.page_type;
            dl.checkout_brand = brandPreferences["entry_brand"];

            dl.checkout_type = "Undecided"; // Used for checkout login/register page
            if (customer != null && (customer.authenticated || customer.externallyAuthenticated)) {
                if (customer.orderHistory.orderCount < 2) {
                    dl.checkout_type="New Customer";
                } else {
                    dl.checkout_type="Returning Customer";
                }
            } else if (session.privacy.isGuestCheckout) {
                dl.checkout_type="Guest customer";
            }

            dl.order_id = "" + httpParameterMap.orderno;
            dl.order_tax = ((order.getTotalTax()) ? order.getTotalTax().getValue().toFixed(2):"");
            dl.order_shipping = order.getAdjustedShippingTotalNetPrice().getValue().toFixed(2);
            dl.order_payment_type = (order.getPaymentInstruments().length > 0) ? order.getPaymentInstruments()[0].getPaymentMethod() : "none";
            dl.order_total = (order.getAdjustedMerchandizeTotalGrossPrice().getValue() + order.getAdjustedShippingTotalNetPrice().getValue() + order.getShippingTotalTax().getValue()).toFixed(2);
            dl.order_gift_wrap = "";
            dl.order_gross_merchandise = order.getMerchandizeTotalGrossPrice().value;

            if (httpParameterMap.paymenttype) {
                if (httpParameterMap.paymenttype.value !== "dw_apple_pay") {
                    dl.order_payment_type = "GapCard:" + httpParameterMap.paymenttype;
                } else {
                    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
                    var activeBrand = BrandHelper.getActiveBrandId();
                    var cardType = "Unknown";           
                    if (order.paymentInstruments && order.paymentInstruments.length > 0 && order.paymentInstruments[0].creditCardType) {
                        cardType = order.paymentInstruments[0].creditCardType;
                    }            
                    var cardTypeMappingPref = preferences.getValue("cardTypeMap");
                    var cardTypeMapping = {};
                    if (cardTypeMappingPref) {
                        try {
                            cardTypeMapping = JSON.parse(cardTypeMappingPref);
                        } catch (e) {
                            cardTypeMapping = {};
                        }
                    }
                    var formattedCardType = cardTypeMapping[cardType] || cardType;
                    var brand = "";
                    if (formattedCardType === "MasterCard") {
                        if (activeBrand === "gap") {
                            brand = "Gap";
                        } else {
                            brand = "Banana Republic";
                        }
                    }
                    dl.order_payment_type = formattedCardType + (brand ? (":" + brand) : "") + ":ApplePay";
                }
            }
            dl.product_markdown_amount = [];
            dl.product_gross_merchandise = [];
            var orderLevelDiscounts = getOrderLevelDiscounts(order);
            var lineLevelDisocunts = getProductLineBrandDiscount(order);

            dl.product_gross_retail = getProductGrossRetailAmt(order);
            dl.order_plcc_level_discount = orderLevelDiscounts.proratedCouponTotalAmt;
            dl.product_order_level_discount = orderLevelDiscounts.proratedTotalAmt;
            dl.product_line_and_brand_discount = lineLevelDisocunts.lineDiscount;
            // dl.product_plcc_level_discount = lineLevelDisocunts.lineCouponDiscount;
            // dl.product_pwp_level_discount = [];

            var shippingOptions = getShippingMethodByID(order);
            dl.shipping_options = shippingOptions ? (shippingOptions.description || shippingOptions.displayName) : "";
            dl.customer_shipping_zip = getCustomerZipCode(order);
        }

        if ((dl.page_type == "Checkout" || dl.page_type == "ShoppingBag") && productId == null) {

            if (dl.page_type == "ShoppingBag") {
                dl.channel = brandCode + ":buy";
                dl.page_name = dl.page_name + ":" + dl.page_type;

                dl.product_markdown_amount_bag = [];
                dl.product_gross_merchandise_bag = [];
            }

            if (dl.page_type == "Checkout") {
                var checkoutStep = httpParameterMap.checkoutstep.value;
                dl.channel = brandCode + ":checkout";
                dl.page_name = Resource.msgf("tealium.pagename.checkout.step." + checkoutStep, "common", null, brandCode);
                if (checkoutStep == "shipping" && !session.custom.firstViewTriggered) {
                    dl.event_name = "checkout";
                    session.custom.firstViewTriggered = true;
                } else if (checkoutStep == "customer" && !session.custom.firstViewTriggered) {
                    dl.event_name = "checkout";
                    session.custom.firstViewTriggered = true;
                }
            }

            if (basket != null) {
                productLineItems = basket.getProductLineItems();
            }
        }

        if (productLineItems != null && productLineItems.length > 0) {
            getProductLineItemsData(dl, productLineItems, httpParameterMap);

        }

        if (dl.page_type == "CustomerService") {
            dl.page_name = dl.page_name + ":" + dl.page_type;
            dl.channel = brandCode + ":" + dl.page_type;
        }

        if (httpParameterMap.error_message && httpParameterMap.error_message.value) {
            dl.error_message = httpParameterMap.error_message.value;
        } else if (dl.page_type === "Error_Page") {
            dl.error_message = Resource.msg("page.not.found.error", "error", null);
        } else {
            dl.error_message = "";
        }

    } catch (e) {
        dl.error_message = [e.message, e.lineNumber];
    }

    return dl;
}

module.exports = {
    buildDataLayer: buildDataLayer,
    getProductData: getProductData,
    getMinicartLineItemsData: getMinicartLineItemsData,
    setPartnerCookie: setPartnerCookie,
    getVariationGroupID: getVariationGroupID
};
