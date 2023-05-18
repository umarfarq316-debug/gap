"use strict";

var server = require("server");

server.extend(module.superModule);

/**
 * Cart-RemoveAllProductLineItem : The Cart-RemoveProductLineItem endpoint removes a product line item from the basket
 * @name Base/Cart-RemoveAllProductLineItem
 * @function
 * @memberof Cart
 * @param {querystringparameter} - pid - the product id
 * @param {querystringparameter} - uuid - the universally unique identifier of the product object
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.get("RemoveAllProductLineItem", function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Resource = require('dw/web/Resource');
    var Transaction = require('dw/system/Transaction');
    var URLUtils = require('dw/web/URLUtils');
    var CartModel = require('*/cartridge/models/cart');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var currentBasket = BasketMgr.getCurrentBasket();
    
    if (!currentBasket) {
        res.setStatusCode(500);
        res.json({
            error: true,
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });

        return next();
    }

    var isProductLineItemFound = false;
    var toBeDeletedUUIDs = [];

    var allProductLineItems = currentBasket.getAllProductLineItems();
    for (var j = 0; j < allProductLineItems.length; j++) {
        var item = allProductLineItems[j];
        toBeDeletedUUIDs.push(item.UUID);
    }
    var isAllSaveLater = req.querystring.isAllSaveLater|| null ;

    var basketModelPlus;
    if (isAllSaveLater) {
        var pid = null;
        var qty = null;
        var updatedSaveLaterList = saveLaterHelper.updateSaveLaterList(pid, qty, req, currentBasket);
    }
    Transaction.wrap(function () {
        var productLineItems = currentBasket.getAllProductLineItems();
        var bonusProductLineItems = currentBasket.bonusLineItems;
        var mainProdItem;
        for (var i = 0; i < productLineItems.length; i++) {
            var item = productLineItems[i];
            if (bonusProductLineItems && bonusProductLineItems.length > 0) {
                for (var j = 0; j < bonusProductLineItems.length; j++) {
                    var bonusItem = bonusProductLineItems[j];
                    mainProdItem = bonusItem.getQualifyingProductLineItemForBonusProduct();
                    if (mainProdItem !== null
                        && (mainProdItem.productID === item.productID)) {
                        toBeDeletedUUIDs.push(bonusItem.UUID);
                    }
                }
            }

            var shipmentToRemove = item.shipment;
            currentBasket.removeProductLineItem(item);
            if (shipmentToRemove.productLineItems.empty && !shipmentToRemove.default) {
                currentBasket.removeShipment(shipmentToRemove);
            }
            isProductLineItemFound = true;
            continue;
        }
        basketCalculationHelpers.calculateTotals(currentBasket);
    });   

    if (isProductLineItemFound) {
        var basketModel = new CartModel(currentBasket);
        basketModelPlus = {
            basket: basketModel,
            toBeDeletedUUIDs: toBeDeletedUUIDs,
            saveLaterHtml : saveLaterHelper.getsaveLaterHtml(updatedSaveLaterList),
            emptyCartMessageHtml : saveLaterHelper.getEmptyCartHtml()
        };
        res.json(basketModelPlus);
    } else {
        res.setStatusCode(500);
        res.json({ errorMessage: Resource.msg('error.cannot.remove.product', 'cart', null) });
    }

    return next();  
});
/**
 * Cart-RemoveProductLineItem : The Cart-RemoveProductLineItem endpoint removes a product line item from the basket
 * @name Base/Cart-RemoveProductLineItem
 * @function
 * @memberof Cart
 * @param {querystringparameter} - pid - the product id
 * @param {querystringparameter} - uuid - the universally unique identifier of the product object
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */

server.append("RemoveProductLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var isSaveLater = req.querystring.isSaveLater;
    var toastMessage = Resource.msg("product.removed.toast", "cart", null);
    var saveLaterToast = Resource.msg("add.to.save.later.list", "cart", null);
    var emptyCartDescription = Resource.msg("info.cart.empty.description", "cart", null);
    var BasketMgr = require("dw/order/BasketMgr");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var CartModel = require("*/cartridge/models/cart");
    var StringUtils = require("dw/util/StringUtils");
    
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var basketModel = new CartModel(currentBasket);
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    res.json({
        message:toastMessage,
        isSaveLater : isSaveLater,
        saveLaterToast : saveLaterToast,
        emptyCartDescription: emptyCartDescription,
        success: true,
        basket: basketModel,
        freeShippingAmount : freeShippingAmount,
        freeShippingAmountFormatted : StringUtils.formatInteger(freeShippingAmount)
    });

    return next();
});

server.prepend("Show", function (req, res, next) {
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var BasketMgr = require("dw/order/BasketMgr");
    var Site = require("dw/system/Site");
    cartHelper.setShippingMethod();
    var currentBasket = BasketMgr.getCurrentBasket();
    var viewData = res.getViewData();
    if (currentBasket) {
        var currentDate = new Date();
        var basketLifeTime = Site.getCurrent().getCustomPreferenceValue("basketLifeTime");
        viewData.isAllSaveLater = currentBasket.lastModified < new Date(currentDate.setMinutes(currentDate.getMinutes() - basketLifeTime)) ? true : false;
        viewData.isLineItemAvailable = currentBasket.getAllProductLineItems().length > 0 ? true : false;
    }
    res.setViewData(viewData);
    return next();
});

server.append("Show", function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var URLUtils = require("dw/web/URLUtils");

    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    seoHelper.getSeoPageTitle(req.pageMetaData, "cart.show");

    var viewData = res.getViewData();

    var currentBasket = BasketMgr.getCurrentBasket();
    var addToCartUrl = URLUtils.url("Cart-AddProduct");
    var removeSaveLaterUrl = URLUtils.url("Cart-RemoveSaveLater");
    var freeShippingAmount;
    var saveLaterObjects = saveLaterHelper.getSaveLaterObject(req);

    var Site = require("dw/system/Site");
    var metrixUrlPref = Site.current.getCustomPreferenceValue("onlineMertixPrefix");
    var orgJson = preferences.getBrandValueFromJson("fullStoryScriptSettings");
    var sessionID = session.sessionID;

    viewData.saveLaterObjects = saveLaterObjects ;
    viewData.addToCartUrl = addToCartUrl;
    viewData.removeSaveLaterUrl = removeSaveLaterUrl;
    viewData.showFreeShippingInfo = preferences.getBrandValueFromJson("displayFreeShippingInfo");
    viewData.marketingBannerContentID = brandHelper.getContentId("cart-membership-marketing-banner");
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
    viewData.promoCalloutLength = preferences.getValueFromBrandSpecificJson("promoCalloutLength") || 34;
    viewData.orgID = orgJson.org_id;
    viewData.sessionID = sessionID;
    viewData.metrixUrlPref = metrixUrlPref;

    if (currentBasket) {
        if (currentBasket.adjustedMerchandizeTotalGrossPrice.available) {
            viewData.merchandizeTotalPrice = parseInt(currentBasket.adjustedMerchandizeTotalGrossPrice.value, 10);
            freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
            viewData.freeShippingAmount = freeShippingAmount;
            viewData.shippingPrice = parseInt(currentBasket.adjustedShippingTotalPrice.value, 10);
        }
        res.setViewData(viewData);
    }

    return next();
});

/**
 * Cart-AddCoupon : The Cart-AddCoupon endpoint is responsible for adding a coupon to a basket
 * @name Base/Cart-AddCoupon
 * @function
 * @memberof Cart
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */

server.append("AddCoupon", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var BasketMgr = require("dw/order/BasketMgr");
    var Transaction = require("dw/system/Transaction");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var StringUtils = require("dw/util/StringUtils");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    viewData.freeShippingAmountFormatted = StringUtils.formatInteger(freeShippingAmount);
    viewData.freeShippingAmount = freeShippingAmount;

    viewData.promoLabel = Resource.msg("label.item.promo", "cart", null);

    if (!viewData.error) {
        var error = false ;
        var errorMessage ;
        currentBasket.couponLineItems.toArray().forEach(couponLineItem => {
            if (!couponLineItem.applied) {
                error = true;
                errorMessage = Resource.msg("error.unable.to.add.coupon", "cart", null);
                Transaction.wrap(function () {
                    return currentBasket.removeCouponLineItem(couponLineItem);
                });
            }
        });

        if (error) {
            res.json({
                error: error,
                errorMessage: errorMessage
            });
            return next();
        }
    }

    return next();
});


server.append("RemoveCouponLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var BasketMgr = require("dw/order/BasketMgr");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var StringUtils = require("dw/util/StringUtils");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    viewData.freeShippingAmountFormatted = StringUtils.formatInteger(freeShippingAmount);
    viewData.freeShippingAmount = freeShippingAmount;
    var toastMessage = Resource.msg("remove.coupon.toast", "cart", null);
    viewData.promoLabel = Resource.msg("label.item.promo", "cart", null);

    if (!viewData.error && !viewData.errorMessage) {
        viewData.toastMessage = toastMessage;
    }

    return next();
});
/**
 * Cart-RemoveProductLineItem : The Cart-RemoveProductLineItem endpoint removes a product line item from the basket
 * @name Base/Cart-RemoveProductLineItem
 * @function
 * @memberof Cart
 * @param {querystringparameter} - pid - the product id
 * @param {querystringparameter} - uuid - the universally unique identifier of the product object
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.prepend("RemoveProductLineItem", function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var isSaveLater = req.querystring.isSaveLater|| null ;

    if (isSaveLater) {
        var currentBasket = BasketMgr.getCurrentBasket();
        if (req.querystring.pid && req.querystring.uuid) {
            var productLineItems = currentBasket.getAllProductLineItems(req.querystring.pid);
            for (var i = 0; i < productLineItems.length; i++) {
                var item = productLineItems[i];
                var quantity = item.quantityValue;
                var pid = item.productID;
                var updatedSaveLaterList = saveLaterHelper.updateSaveLaterList(pid, quantity, req);
            }
        }
        res.json({
            saveLaterHtml : saveLaterHelper.getsaveLaterHtml(updatedSaveLaterList),
            emptyCartMessageHtml : saveLaterHelper.getEmptyCartHtml()
        });
    }

    return next();
});

/**
 * Cart-AddProduct : The Cart-MiniCart endpoint is responsible for displaying the cart icon in the header with the number of items in the current basket
 * @name Base/Cart-AddProduct
 * @function
 * @memberof Cart
 * @param {httpparameter} - pid - product ID
 * @param {httpparameter} - quantity - quantity of product
 * @param {httpparameter} - options - list of product options
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.append("AddProduct", function (req, res, next) {
    var tealiumHelper = require("*/cartridge/scripts/helpers/tealiumHelper");
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var isSaveLater = req.form.isSaveLater ;
    var Resource = require("dw/web/Resource");
    var formatMoney = require("dw/util/StringUtils").formatMoney;
    var BasketMgr = require("dw/order/BasketMgr");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var prodPrice = require("*/cartridge/scripts/factories/price");
    var totalQuantity;    
    var currentBasket = BasketMgr.getCurrentBasket();
    if (currentBasket) {
        totalQuantity = currentBasket.productQuantityTotal;
    }

    var prod = ProductMgr.getProduct(req.form.pid);
    var priceModel = prod.priceModel;
    var listPrice = prodPrice.getListPrice(priceModel);
    var salePrice = priceModel.price;
    var tealiumProduct = tealiumHelper.getProductData(req);
    var productColor = null;
    for (var i = 0; i < tealiumProduct.variationAttributes.length; i++) {
        var element = tealiumProduct.variationAttributes[i];
        if (element.id == "color") {
            productColor = element.displayValue;
        }
    }
    var formatListPrice = formatMoney(listPrice);
    var formatSalePrice = formatMoney(salePrice);
    var prodListPrce = null;
    if (formatSalePrice < formatListPrice) {
        prodListPrce = formatListPrice;
    } 

    var viewData = res.getViewData();
    viewData.tealiumProduct = tealiumProduct;
    viewData.wishlistMessge = Resource.msg("wishlist.to.cart.add", "cart", null);
    viewData.prodName = tealiumProduct.productName ? tealiumProduct.productName : "";
    viewData.prodColor = productColor ? productColor : "";
    viewData.prodSize = tealiumProduct.sizeWithLengthAttribute ? tealiumProduct.sizeWithLengthAttribute : "";
    viewData.prodQty = tealiumProduct.productQty ? tealiumProduct.productQty : "";
    viewData.prodPrice = formatSalePrice ? formatSalePrice : "";
    viewData.prodListPrice = prodListPrce ? prodListPrce : "";
    viewData.imageUrl = tealiumProduct.images["hi-res"][0] ? tealiumProduct.images["hi-res"][0].absURL : "";
    viewData.totalQuantity = totalQuantity;
    res.setViewData(viewData);

    if (isSaveLater == "true") {
        var saveLaterList = saveLaterHelper.deleteProduct(req.form.pid, req);
        var saveLaterHtml = saveLaterHelper.getsaveLaterHtml(saveLaterList);

        res.json({
            productLineItemHtml : saveLaterHelper.getCartLineItemHtml(),
            saveLaterHtml : saveLaterHtml,
            cartSummaryHtml : saveLaterHelper.getCartSummaryHtml(saveLaterList)
        });
    }

    return next();
});


/**
 * Cart-RemoveSaveLater : to remove the save later item from the the list
 * @name Base/Cart-RemoveSaveLater
 * @function
 * @memberof Cart
 * @param {httpparameter} - pid - product ID
 * @param {httpparameter} - quantity - quantity of product
 * @param {httpparameter} - options - list of product options
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.post("RemoveSaveLater", function (req, res, next) {
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var Resource = require("dw/web/Resource");

    var pid = req.form.pid  ;
    var toastMessage = Resource.msg("item.removed.toast", "cart", null);
    var saveLaterList = saveLaterHelper.deleteProduct(pid, req);
    var saveLaterHtml = saveLaterHelper.getsaveLaterHtml(saveLaterList);
    var errorToast = Resource.msg("remove.items.error", "cart", null);

    if (saveLaterList && saveLaterHtml) {
        res.json({
            success:true,
            toastMessage:toastMessage,
            saveLaterHtml : saveLaterHtml,
            cartSummaryHtml : saveLaterHelper.getCartSummaryHtml(saveLaterList),
            errorToast : errorToast
        });
    } else {
        res.json({
            success: false,
            errorToast : errorToast
        });
    }


    return next();
});

/**
 * Appends the MiniCartShow view data with the EnableWasPriceMarkdown preference
 * @param {dw.system.Request} req - The request object
 * @param {dw.system.Response} res - The response object
 * @param {dw.system.Next} next - The next function
 * @returns {dw.system.Next} The next function
 */
server.append("MiniCartShow", function (req, res, next) {
    var preferences = require("*/cartridge/scripts/helpers/preference");

    var viewData = res.getViewData();
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
    res.setViewData(viewData);

    return next();
});

/**
 * Cart-UpdateQuantity : The Cart-UpdateQuantity endpoint handles updating the quantity of a product line item in the basket
 * @name Base/Cart-UpdateQuantity
 * @function
 * @memberof Cart
 * @param {querystringparameter} - pid - the product id
 * @param {querystringparameter} - quantity - the quantity to be updated for the line item
 * @param {querystringparameter} -  uuid - the universally unique identifier of the product object
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.append("UpdateQuantity", function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var StringUtils = require("dw/util/StringUtils");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    viewData.freeShippingAmountFormatted = StringUtils.formatInteger(freeShippingAmount);
    viewData.freeShippingAmount = freeShippingAmount;
    return next();
});

module.exports = server.exports();
