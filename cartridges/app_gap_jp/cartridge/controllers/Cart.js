"use strict";

var server = require("server");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");

server.extend(module.superModule);

server.get("RemoveAllAnonymousLineItem", function (req, res, next) {
    try {
        var URLUtils = require('dw/web/URLUtils');
        var isAllSaveLater = req.querystring.isAllSaveLater|| null ;
        var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
        var basketModelPlus;
        if (isAllSaveLater) {
            var pid = null;
            var qty = null;
            var currentBasket = null;
            var anonymousListHelper = require("*/cartridge/scripts/helpers/anonymousListHelper");
            var lineItems = anonymousListHelper.convertAnonymousListStringToItems(req.currentCustomer);
            var updatedSaveLaterList = saveLaterHelper.updateSaveLaterList(pid, qty, req, currentBasket, lineItems);
            anonymousListHelper.deleteAnonymousListForCustomer(req.currentCustomer);
        }
        basketModelPlus = {
            anonymousLineItems : lineItems,
            saveLaterHtml : saveLaterHelper.getsaveLaterHtml(updatedSaveLaterList),
            emptyCartMessageHtml : saveLaterHelper.getEmptyCartHtml()
        };
        res.json(basketModelPlus);
        return next(); 
    } catch (error) {
        res.setStatusCode(500);
        res.json({
            error: true,
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });
        return next();      
    } 
});
server.post('BlackBoxId', function (req, res, next) {
    var blackboxValue = JSON.parse(req.body); // Fetch blackbox value from request body
    blackboxValue = blackboxValue.blackboxdeviceid;// Fetch blackbox value from request body
    if (blackboxValue) {
        var BasketMgr = require('dw/order/BasketMgr');
        var currentBasket = BasketMgr.getCurrentBasket();
        if (currentBasket) {
            require('dw/system/Transaction').wrap(function () {
                currentBasket.custom.blackboxdeviceid = blackboxValue;
            });
            res.json({
                success: true,
                message: 'value found'
            });
        } else {
            res.json({
                success: true,
                message: 'currentBasket.custom.blackboxdeviceid attribute doesnt exists in Basket '
            });
        }
    } else {
        res.json({
            success: false,
            message: 'No blackbox value received'
        });
    }
    next();
});


server.get('SetFulfillmentType', server.middleware.https, function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var URLUtils  = require('dw/web/URLUtils');
    var Transaction = require('dw/system/Transaction');

    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var cartHelpers = require('*/cartridge/scripts/cart/cartHelpers');

    var basket = BasketMgr.getCurrentBasket();
    var pliUUID = req.querystring.pliUUID;
    var type    = (req.querystring.type || '').toLowerCase();
    var storeId = req.querystring.storeId || '';
    var brand = (req.querystring.brand || '').toLowerCase();
    var shippingMethodSet = false;

    if (!basket || !pliUUID || (type !== 'ship' && type !== 'pickup')) {
        res.redirect(URLUtils.url('Cart-Show'));
        return next();
    }

    var target = basket.getAllProductLineItems().toArray().find(function (p) {
        return String(p.UUID) === pliUUID;
    });

    if (target) {
        Transaction.wrap(function () {
            if (type === 'pickup') {
                var storeId = basket.getDefaultShipment() && basket.getDefaultShipment().custom.fromStoreId;
                if (storeId) {
                    target.custom.fulfillmentType = 'pickup';
                    target.custom.storeId = String(storeId);
                } else {
                    // no store selected yet → ship
                    target.custom.fulfillmentType = 'ship';
                    target.custom.storeId = null;
                }
            } else {
                target.custom.fulfillmentType = 'ship';
                target.custom.storeId = null;

                if (!shippingMethodSet) {
                    cartHelpers.setShippingMethod();
                    shippingMethodSet = true;
                }
            }

            // Clear basket store/brand if no pickup items remain
            // invHelper.clearSelectionIfNoPickup(basket);
            // Rebuild shipments so pickup PLIs live in the pickup shipment and get the 'express' method
            // invHelper.ensureShipments(basket);
            cartHelpers.syncShipmentsForBopis(basket);
            //just in case, recalculate basket
            basketCalculationHelpers.calculateTotals(basket);
        });
    }

    var shippingPrice = 0;
    if (basket.adjustedMerchandizeTotalGrossPrice.available) {
        var merchandizeTotalPrice = parseInt(basket.adjustedMerchandizeTotalGrossPrice.value, 10);
        var freeShippingAmount = basket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
        var Flag = invHelper.getBopisFlags(basket);
        if (Flag.purePickup) {
            shippingPrice = 0;
        } else {
            if (merchandizeTotalPrice < freeShippingAmount) {
                shippingPrice = parseInt(basket.adjustedShippingTotalPrice.value, 10);
            } else {
                shippingPrice = 0;
            }
        }
    }

    if (!empty(storeId && !empty(brand))) {
        var summary = invHelper.checkBasketInventory(storeId, brand);
        summary = !empty(summary) ? summary : null;
        res.json({
            summary: encodeURIComponent(JSON.stringify(summary)),
            shippingPrice: shippingPrice,
            totalPrice: basket.adjustedMerchandizeTotalGrossPrice.value + shippingPrice
        });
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
    var anonymousListHelper = require("*/cartridge/scripts/helpers/anonymousListHelper");
    var invHelper  = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var currentBasket = BasketMgr.getCurrentBasket();
    anonymousListHelper.updateAnonymousListForCustomer(req, currentBasket);
    cartHelper.setShippingMethod();
    
    // Clear selected pickup store if no pickup items remain
    invHelper.clearSelectionIfNoPickup(currentBasket);
    cartHelper.syncShipmentsForBopis(currentBasket);

    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var basketModel = new CartModel(currentBasket);
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    var storeId = req.querystring.storeId || '';
    var brand   = (req.querystring.brand || '').toLowerCase();
    if (!empty(storeId && !empty(brand))) {
        var summary = invHelper.checkBasketInventory(storeId, brand, false);
        if (summary && summary.ok) {
            invHelper.applyBopisAvailabilityToPLIs(currentBasket, summary, {mode: 'remove', targetUUID: req.querystring.uuid});
        }
    }
    res.json({
        message:toastMessage,
        isSaveLater : isSaveLater,
        saveLaterToast : saveLaterToast,
        emptyCartDescription: emptyCartDescription,
        success: true,
        basket: basketModel,
        freeShippingAmount : freeShippingAmount,
        freeShippingAmountFormatted : StringUtils.formatInteger(freeShippingAmount),
        summary : summary
    });

    return next();
});

server.prepend("Show", function (req, res, next) {
    if (req.httpMethod === "POST") {
        res.setStatusCode(200);
        res.json({ success: true });
        this.emit("route:Complete", req, res);
        return;
    }
    var Resource = require("dw/web/Resource");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var JSONHelper = require("*/cartridge/scripts/helpers/json");
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var anonymousListHelper = require("*/cartridge/scripts/helpers/anonymousListHelper");
    var anonymousList = anonymousListHelper.getAnonymousListForCustomer(req.currentCustomer);
    var BasketMgr = require("dw/order/BasketMgr");
    var currentBasket = BasketMgr.getCurrentBasket();
    // 1) Make sure shipments follow line-item fulfillment (pure / mixed / pure ship)
    cartHelper.syncShipmentsForBopis(currentBasket);

    var bopisHelper = require("*/cartridge/scripts/helpers/bopisInventoryHelper");
    var flags = bopisHelper.getBopisFlags(currentBasket);
    if (flags.pureShip) {
        // normal GAP/BR order – OK to set standardShipping / standardShippingBR
        cartHelper.setShippingMethod();
    }
    if (session.custom.couponLineItemValid === false) {
        session.custom.couponLineItemValid = true;
    }
    var viewData = res.getViewData();
    viewData.flags = flags;

    if (currentBasket && currentBasket.couponLineItems.length) {
        cartHelper.removeInvalidCouponLineItem(currentBasket, viewData);
    }
    viewData.isAllSaveLater = !empty(anonymousList) ? true : false;
    viewData.isLineItemAvailable = false;
    var paymentApiAttributes = JSONHelper.parse(preferences.getValue("paymentApiAttributes"));
    var ACIFraudScript = paymentApiAttributes && paymentApiAttributes.ACIFraudScript ? paymentApiAttributes.ACIFraudScript : Resource.msg("checkout.ACIFraud.script", "checkout", null);
    viewData.ACIFraudScript = ACIFraudScript;
    if (currentBasket && currentBasket.getAllProductLineItems()) {
        viewData.isAllSaveLater = currentBasket.getAllProductLineItems().length == 0 && !empty(anonymousList) ? true : false;
        viewData.isLineItemAvailable = currentBasket.getAllProductLineItems().length == 0 ? false : true;
    }
    var bopisEnabled = preferences.isEnabled("enableBOPIS");
    if (!bopisEnabled) {
        invHelper.resetPickupForAllShipments(currentBasket, bopisEnabled);
        cartHelper.setShippingMethod();
    }
    viewData.isBopisFeatureEnabled = bopisEnabled;
    viewData.currentBasket = currentBasket;
    session.custom.firstViewTriggered = false;
    res.setViewData(viewData);
    return next();
});

server.append("Show", function (req, res, next) {
    var BasketMgr = require("dw/order/BasketMgr");
    var URLUtils = require("dw/web/URLUtils");
    var ShippingMgr = require("dw/order/ShippingMgr");
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var brandHelper = require("*/cartridge/scripts/helpers/brand");
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    seoHelper.getSeoPageTitle(req.pageMetaData, "cart.show");

    var currentCustomer = req.currentCustomer.raw;
    var isCRMEnabled = preferences.getBrandValueFromJson("isCRMEnabled");
    var isCRMCustomer = currentCustomer.authenticated
        ? require("*/cartridge/scripts/util/object").getAttributeValue(currentCustomer.profile, "isCRMCustomer")
        : false;

    var viewData = res.getViewData();

    var currentBasket = BasketMgr.getCurrentBasket();
    var addToCartUrl = URLUtils.url("Cart-AddProduct");
    var removeSaveLaterUrl = URLUtils.url("Cart-RemoveSaveLater");
    var freeShippingAmount;
    var saveLaterObjects = saveLaterHelper.getSaveLaterObject(req);
    var isStaticMsgEnabled = preferences.getBrandValueFromJson("enableStaticCollabMsg");
    viewData.isStaticMsgEnabled = isStaticMsgEnabled;
    viewData.saveLaterObjects = saveLaterObjects ;
    viewData.addToCartUrl = addToCartUrl;
    viewData.removeSaveLaterUrl = removeSaveLaterUrl;
    viewData.showFreeShippingInfo = preferences.getBrandValueFromJson("displayFreeShippingInfo");
    viewData.marketingBannerContentID = brandHelper.getContentId("cart-membership-marketing-banner");
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
    viewData.promoCalloutLength = preferences.getValueFromBrandSpecificJson("promoCalloutLength") || 34;
    viewData.isCRMCustomer = isCRMCustomer;
    viewData.isCRMEnabled = isCRMEnabled;
    viewData.brandCode = 'gap';    // or 'br' / derive from basket
    viewData.lat= "";           // e.g., from a cookie if you store it
    viewData.long= "";

    if (currentBasket) {
        var pickupInfo = invHelper.getPickupStoreInfo(currentBasket);
        if (pickupInfo.storeId && pickupInfo.brand) {
            var summary = invHelper.checkBasketInventory(pickupInfo.storeId, pickupInfo.brand);
            viewData.summary = summary;
        }
    }
    
    if (isCRMEnabled && isCRMCustomer) {
        var MarigoldCouponsList = require("*/cartridge/scripts/helpers/marigoldCouponsList");
        var MarigoldCouponListModel = new MarigoldCouponsList();
        viewData.MarigoldCouponListModel = MarigoldCouponListModel;
        viewData.rewards = MarigoldCouponListModel.getSortedCouponList().filter(function (reward) {
            return reward.active && !reward.inStore;
        });
    }

    if (currentBasket) {
        if (currentBasket.adjustedMerchandizeTotalGrossPrice.available) {
            var merchandizeTotalPrice = parseInt(currentBasket.adjustedMerchandizeTotalGrossPrice.value, 10);
            viewData.merchandizeTotalPrice = merchandizeTotalPrice;
            freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
            viewData.freeShippingAmount = freeShippingAmount;
            var Flag = invHelper.getBopisFlags(currentBasket);
            if (Flag.purePickup) {
                viewData.shippingPrice = 0;
            } else {
                if (merchandizeTotalPrice < freeShippingAmount) {
                    viewData.shippingPrice = parseInt(currentBasket.adjustedShippingTotalPrice.value, 10);
                } else {
                    viewData.shippingPrice = 0;
                }
            }
        }
        res.setViewData(viewData);
    }

    return next();
});

/**
 * Cart-AddCoupon : The Cart-AddCoupon endpoint is responsible for adding a coupon to a basket
 * @name Replace/Cart-AddCoupon
 * @function
 * @memberof Cart
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - couponCode - the coupon code to be applied
 * @param {querystringparameter} - csrf_token - hidden input field csrf token
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - get
 */
server.replace(
    "AddCoupon",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var BasketMgr = require("dw/order/BasketMgr");
        var Resource = require("dw/web/Resource");
        var Transaction = require("dw/system/Transaction");
        var URLUtils = require("dw/web/URLUtils");
        var CartModel = require("*/cartridge/models/cart");
        var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
        var giftCardSort= require("*/cartridge/scripts/hooks/payment/processor/GAPTECH_GIFT_CARD");
        var checkoutHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
        var currentBasket = BasketMgr.getCurrentBasket();

        if (!currentBasket) {
            res.setStatusCode(500);
            res.json({
                error: true,
                redirectUrl: URLUtils.url("Cart-Show").toString()
            });

            return next();
        }

        if (!currentBasket) {
            res.setStatusCode(500);
            res.json({ errorMessage: Resource.msg("error.add.coupon", "cart", null) });
            return next();
        }

        var error = false;
        var errorMessage;

        try {
            Transaction.wrap(function () {
                return currentBasket.createCouponLineItem(req.querystring.couponCode, true);
            });
        } catch (e) {
            error = true;
            var errorCodes = {
                COUPON_CODE_ALREADY_IN_BASKET: "error.coupon.already.in.cart",
                COUPON_ALREADY_IN_BASKET: "error.coupon.cannot.be.combined",
                COUPON_CODE_ALREADY_REDEEMED: "error.coupon.already.redeemed",
                COUPON_CODE_UNKNOWN: "error.unable.to.add.coupon",
                COUPON_DISABLED: "error.unable.to.add.coupon",
                REDEMPTION_LIMIT_EXCEEDED: "error.redemption.limit.exceeded",
                TIMEFRAME_REDEMPTION_LIMIT_EXCEEDED: "error.unable.to.add.coupon",
                NO_ACTIVE_PROMOTION: "error.unable.to.add.coupon",
                CUSTOMER_REDEMPTION_LIMIT_EXCEEDED: "error.redemption.limit.exceeded",
                default: "error.unable.to.add.coupon"
            };
            var errorMessageKey = errorCodes[e.errorCode] || errorCodes.default;
            errorMessage = Resource.msg(errorMessageKey, "cart", null);
        }

        if (error) {
            res.json({
                error: error,
                errorMessage: errorMessage
            });
            return next();
        }

        Transaction.wrap(function () {
            basketCalculationHelpers.calculateTotals(currentBasket);
            giftCardSort.applyGiftCardsByExpiry(currentBasket);
            basketCalculationHelpers.calculateTotals(currentBasket);
        });

        var basketModel = new CartModel(currentBasket);

        basketModel.giftDetails = checkoutHelpers.prepareGiftCardList(currentBasket);
        res.json(basketModel);
        return next();
    }
);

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
    if (session.custom.couponLineItemValid === false) {
        session.custom.couponLineItemValid = true;
    }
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

    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers.js");
    viewData.renderedCoupons = cartHelper.getRenderedCouponsList();

    return next();
});


server.append("RemoveCouponLineItem", function (req, res, next) {
    var Resource = require("dw/web/Resource");
    var BasketMgr = require("dw/order/BasketMgr");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var StringUtils = require("dw/util/StringUtils");
    var CartModel = require("*/cartridge/models/cart");
    var checkoutHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    var giftCardSort = require("*/cartridge/scripts/hooks/payment/processor/GAPTECH_GIFT_CARD");
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
        giftCardSort.applyGiftCardsByExpiry(currentBasket);
        basketCalculationHelpers.calculateTotals(currentBasket);
    });

    var basketModel = new CartModel(currentBasket);
    basketModel.giftDetails = checkoutHelpers.prepareGiftCardList(currentBasket);
   
    // Override stale values from base controller
    viewData.totals = basketModel.totals;
    viewData.giftDetails = basketModel.giftDetails;
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    viewData.freeShippingAmountFormatted = StringUtils.formatInteger(freeShippingAmount);
    viewData.freeShippingAmount = freeShippingAmount;
    var toastMessage = Resource.msg("remove.coupon.toast", "cart", null);
    viewData.promoLabel = Resource.msg("label.item.promo", "cart", null);

    if (!viewData.error && !viewData.errorMessage) {
        viewData.toastMessage = toastMessage;
    }

    viewData.renderedCoupons = cartHelper.getRenderedCouponsList();
    res.setViewData(viewData);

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
    var currentBasket = BasketMgr.getCurrentBasket();
    if (isSaveLater) {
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
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {category} - sensitive
 * @param {returns} - json
 * @param {serverfunction} - post
 */
server.replace("AddProduct", csrfProtection.validateAjaxRequest, function (req, res, next) {
    var tealiumHelper = require("*/cartridge/scripts/helpers/tealiumHelper");
    var saveLaterHelper = require("*/cartridge/scripts/helpers/saveLaterHelper");
    var anonymousListHelper = require("*/cartridge/scripts/helpers/anonymousListHelper");
    var isSaveLater = req.form.isSaveLater ;
    var Resource = require("dw/web/Resource");
    var formatMoney = require("dw/util/StringUtils").formatMoney;
    var BasketMgr = require("dw/order/BasketMgr");
    var ProductMgr = require("dw/catalog/ProductMgr");
    var prodPrice = require("*/cartridge/scripts/factories/price");
    var preferences = require("*/cartridge/scripts/helpers/preference");
    var totalQuantity;    
    var currentBasket = BasketMgr.getCurrentBasket();
    anonymousListHelper.updateAnonymousListForCustomer(req, currentBasket);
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
    if (salePrice < listPrice) {
        prodListPrce = formatListPrice;
    } 
    var viewData = res.getViewData();
    viewData.EnableWasPriceMarkdown = preferences.getValueFromBrandSpecificJson("EnableWasPriceMarkdown");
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

    var URLUtils = require("dw/web/URLUtils");
    var Transaction = require("dw/system/Transaction");
    var CartModel = require("*/cartridge/models/cart");
    var ProductLineItemsModel = require("*/cartridge/models/productLineItems");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var selectedStoreId = null;

    currentBasket = BasketMgr.getCurrentOrNewBasket();
    var previousBonusDiscountLineItems = currentBasket.getBonusDiscountLineItems();
    var productId = req.form.pid;
    var childProducts = Object.hasOwnProperty.call(req.form, "childProducts")
        ? JSON.parse(req.form.childProducts)
        : [];
    var options = req.form.options ? JSON.parse(req.form.options) : [];
    var quantity;
    var result = {};
    var pidsObj;
    var cid= req.querystring.cgid;
    var StringUtils = require("dw/util/StringUtils"); 

    // Limit max product
    var storefrontpreferences = require("*/cartridge/config/preferences.js");
    var isPLEnabled = storefrontpreferences.enablePurchaseLimit;
    if (isPLEnabled === true) {
        result = cartHelper.validateProductLimit(req.form.pidsObj, productId, currentBasket, req);
    }

    if (currentBasket && !result.error) {
        Transaction.wrap(function () {
            if (!req.form.pidsObj) {
                quantity = parseInt(req.form.quantity, 10);
                result = cartHelper.addProductToCart(
                    currentBasket,
                    productId,
                    quantity,
                    childProducts,
                    options,
                    cid
                );                
            } else {
                // product set
                pidsObj = JSON.parse(req.form.pidsObj);
                result = {
                    error: false,
                    message: Resource.msg("text.alert.addedtobasket", "product", null)
                };

                pidsObj.forEach(function (PIDObj) {
                    quantity = parseInt(PIDObj.qty, 10);
                    var pidOptions = PIDObj.options ? JSON.parse(PIDObj.options) : {};
                    var PIDObjResult = cartHelper.addProductToCart(
                        currentBasket,
                        PIDObj.pid,
                        quantity,
                        childProducts,
                        pidOptions
                    );
                    if (PIDObjResult.error) {
                        result.error = PIDObjResult.error;
                        result.message = PIDObjResult.message;
                    }
                });
            }
            if (!result.error) {
                var bopisEnabled = preferences.isEnabled("enableBOPIS");

                if (bopisEnabled && result.uuid) {

                    selectedStoreId = currentBasket.defaultShipment && currentBasket.defaultShipment.custom && currentBasket.defaultShipment.custom.fromStoreId;
                    if (selectedStoreId) {

                        var brand = null;
                        try {
                            var addedPLI = currentBasket.getProductLineItem(result.uuid);
                            if (addedPLI && addedPLI.product && addedPLI.product.custom) {
                                brand = addedPLI.product.custom.brand || null;
                            }
                        } catch (e) {}

                        // Runnning inventory check for selected store
                        var summary = invHelper.checkBasketInventory(selectedStoreId, brand, true, {targetUUID: result.uuid});

                        if (summary && summary.ok) {
                            invHelper.applyBopisAvailabilityToPLIs(currentBasket, summary, {mode : "add", targetUUID: result.uuid});
                            var COHelpers = require('*/cartridge/scripts/checkout/checkoutHelpers');
                            var productLineItem = COHelpers.getProductLineItem(currentBasket, result.uuid);
                            if (productLineItem && productLineItem.custom.fulfillmentType === 'pickup') {
                                cartHelper.syncShipmentsForBopis(currentBasket);
                            }
                        }
                    }
                }
                cartHelper.ensureAllShipmentsHaveMethods(currentBasket);
                basketCalculationHelpers.calculateTotals(currentBasket);
            }
        });
    }

    if (currentBasket) {
        cartHelper.setShippingMethod();
        if (currentBasket.adjustedMerchandizeTotalGrossPrice.available) {
            var merchandizeTotalPrice = parseInt(currentBasket.adjustedMerchandizeTotalGrossPrice.value, 10);
            var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
            viewData.freeShippingThreshold = freeShippingAmount;
            viewData.freeShippingAmount = StringUtils.formatInteger(freeShippingAmount);
            viewData.balance_amount = StringUtils.formatInteger(freeShippingAmount - merchandizeTotalPrice);
            viewData.merchandizeTotalPrice = merchandizeTotalPrice;
        }
    }
    // If it's save for later flow, need to check inventory for the item added to cart for frontend display, but not update fulfillment type for other items in the cart
    if (isSaveLater=="true") {
        var storeId = req.form.storeId || selectedStoreId;
        var brand   = (req.form.brand || '').toLowerCase();
        if (!empty(storeId) && !empty(brand)) {
            // Only get summary for frontend display, do not update fulfillmentType for other items
            var summary = invHelper.checkBasketInventory(storeId, brand, true, {targetUUID: result.uuid});
            viewData.summary = summary;
        }
    }    
    res.setViewData(viewData);

    var quantityTotal = ProductLineItemsModel.getTotalQuantity(currentBasket.productLineItems);
    var cartModel = new CartModel(currentBasket);

    var urlObject = {
        url: URLUtils.url("Cart-ChooseBonusProducts").toString(),
        configureProductstUrl: URLUtils.url("Product-ShowBonusProducts").toString(),
        addToCartUrl: URLUtils.url("Cart-AddBonusProducts").toString()
    };

    var newBonusDiscountLineItem =
        cartHelper.getNewBonusDiscountLineItem(
            currentBasket,
            previousBonusDiscountLineItems,
            urlObject,
            result.uuid
        );
    if (newBonusDiscountLineItem) {
        var allLineItems = currentBasket.allProductLineItems;
        var collections = require("*/cartridge/scripts/util/collections");
        collections.forEach(allLineItems, function (pli) {
            if (pli.UUID === result.uuid) {
                Transaction.wrap(function () {
                    pli.custom.bonusProductLineItemUUID = "bonus"; // eslint-disable-line no-param-reassign
                    pli.custom.preOrderUUID = pli.UUID; // eslint-disable-line no-param-reassign
                });
            }
        });
    }

    var reportingURL = cartHelper.getReportingUrlAddToCart(currentBasket, result.error);

    var productLineItemHtml = {};
    var saveLaterHtml = {};
    var cartSummaryHtml = {};
    if (isSaveLater == "true") {
        var saveLaterList = saveLaterHelper.deleteProduct(req.form.pid, req);
        saveLaterHtml = saveLaterHelper.getsaveLaterHtml(saveLaterList);
        productLineItemHtml = saveLaterHelper.getCartLineItemHtml();
        cartSummaryHtml = saveLaterHelper.getCartSummaryHtml(saveLaterList);
    }

    res.json({
        reportingURL: reportingURL,
        quantityTotal: quantityTotal,
        message: result.message,
        cart: cartModel,
        newBonusDiscountLineItem: newBonusDiscountLineItem || {},
        error: result.error,
        pliUUID: result.uuid,
        minicartCountOfItems: Resource.msgf("minicart.count", "common", null, quantityTotal),
        productLineItemHtml: productLineItemHtml,
        saveLaterHtml: saveLaterHtml,
        cartSummaryHtml: cartSummaryHtml
    });

    next();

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
server.replace('UpdateQuantity', function (req, res, next) {
    var BasketMgr = require('dw/order/BasketMgr');
    var Resource = require('dw/web/Resource');
    var Transaction = require('dw/system/Transaction');
    var URLUtils = require('dw/web/URLUtils');
    var CartModel = require('*/cartridge/models/cart');
    var collections = require('*/cartridge/scripts/util/collections');
    var cartHelper = require('*/cartridge/scripts/cart/cartHelpers');
    var basketCalculationHelpers = require('*/cartridge/scripts/helpers/basketCalculationHelpers');
    var invHelper = require('*/cartridge/scripts/helpers/bopisInventoryHelper');   
    var ProductInventoryMgr = require("dw/catalog/ProductInventoryMgr"); 
    var currentBasket = BasketMgr.getCurrentBasket();

    if (!currentBasket) {
        res.setStatusCode(500);
        res.json({
            error: true,
            redirectUrl: URLUtils.url('Cart-Show').toString()
        });

        return next();
    }

    var productId = req.querystring.pid;
    var updateQuantity = parseInt(req.querystring.quantity, 10);
    var uuid = req.querystring.uuid;
    var productLineItems = currentBasket.productLineItems;
    var matchingLineItem = collections.find(productLineItems, function (item) {
        return item.productID === productId && item.UUID === uuid;
    });
    var availableToSell = 0;

    var totalQtyRequested = 0;
    var qtyAlreadyInCart = 0;
    var minOrderQuantity = 0;
    var perpetual = false;
    var canBeUpdated = false;
    var bundleItems;
    var bonusDiscountLineItemCount = currentBasket.bonusDiscountLineItems.length;
    var storeId = req.querystring.storeId || null;
    var storeVal;
    var shippingVal;

    if (matchingLineItem) {
        if (matchingLineItem.product.bundle) {
            bundleItems = matchingLineItem.bundledProductLineItems;
            canBeUpdated = collections.every(bundleItems, function (item) {
                var quantityToUpdate = updateQuantity *
                    matchingLineItem.product.getBundledProductQuantity(item.product).value;
                qtyAlreadyInCart = cartHelper.getQtyAlreadyInCart(
                    item.productID,
                    productLineItems,
                    item.UUID
                );
                totalQtyRequested = quantityToUpdate + qtyAlreadyInCart;
                availableToSell = item.product.availabilityModel.inventoryRecord.ATS.value;
                perpetual = item.product.availabilityModel.inventoryRecord.perpetual;
                minOrderQuantity = item.product.minOrderQuantity.value;
                return (totalQtyRequested <= availableToSell || perpetual) &&
                    (quantityToUpdate >= minOrderQuantity);
            });
        } else {
            var storeATS = null;
            var shippingATS = null;
            var isStorePerpetual = false;
            var isShippingPerpetual = false;
            // To get Delivery ATS 
            shippingATS = matchingLineItem.product.availabilityModel.inventoryRecord.ATS.value;
            isShippingPerpetual = matchingLineItem.product.availabilityModel.inventoryRecord.perpetual;
            if (storeId) {
                var StoreMgr = require('dw/catalog/StoreMgr');
                var store = StoreMgr.getStore(storeId);
                if (store && store.custom && store.custom.inventoryListId) {
                    var invList = ProductInventoryMgr.getInventoryList(store.custom.inventoryListId);
                    if (invList) {
                        var result = invHelper.availabilityForProduct(invList, productId);
                        storeATS = result.ats;
                        isStorePerpetual = result.perpetual;
                    }
                }
            }
            storeVal = isStorePerpetual ? Number.MAX_SAFE_INTEGER : (storeATS !== null ? storeATS : 0);
            shippingVal = isShippingPerpetual ? Number.MAX_SAFE_INTEGER : (shippingATS !== null ? shippingATS : 0);
            if (storeId != "null") {
                availableToSell = Math.max(storeVal, shippingVal);
                perpetual = isStorePerpetual || isShippingPerpetual;
            } else {
                availableToSell = shippingVal;
                perpetual = isShippingPerpetual;
            }
            
            qtyAlreadyInCart = cartHelper.getQtyAlreadyInCart(
                productId,
                productLineItems,
                matchingLineItem.UUID
            );
            totalQtyRequested = updateQuantity + qtyAlreadyInCart;
            minOrderQuantity = matchingLineItem.product.minOrderQuantity.value;
            canBeUpdated = (totalQtyRequested <= availableToSell || perpetual) &&
                (updateQuantity >= minOrderQuantity);
        }
    }

    if (canBeUpdated) {
        Transaction.wrap(function () {
            matchingLineItem.setQuantityValue(updateQuantity);

            var previousBounsDiscountLineItems = collections.map(currentBasket.bonusDiscountLineItems, function (bonusDiscountLineItem) {
                return bonusDiscountLineItem.UUID;
            });

            basketCalculationHelpers.calculateTotals(currentBasket);
            if (currentBasket.bonusDiscountLineItems.length > bonusDiscountLineItemCount) {
                var prevItems = JSON.stringify(previousBounsDiscountLineItems);

                collections.forEach(currentBasket.bonusDiscountLineItems, function (bonusDiscountLineItem) {
                    if (prevItems.indexOf(bonusDiscountLineItem.UUID) < 0) {
                        bonusDiscountLineItem.custom.bonusProductLineItemUUID = matchingLineItem.UUID; // eslint-disable-line no-param-reassign
                        matchingLineItem.custom.bonusProductLineItemUUID = 'bonus';
                        matchingLineItem.custom.preOrderUUID = matchingLineItem.UUID;
                    }
                });
            }
        });
    }

    if (matchingLineItem && canBeUpdated) {
        var basketModel = new CartModel(currentBasket);
        res.json(basketModel);
    } else {
        res.setStatusCode(500);
        res.json({
            errorMessage: Resource.msg('error.cannot.update.product.quantity', 'cart', null)
        });
    }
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
    var Resource = require("dw/web/Resource");
    var storefrontpreferences = require("*/cartridge/config/preferences.js");
    var BasketMgr = require("dw/order/BasketMgr");
    var cartHelper = require("*/cartridge/scripts/cart/cartHelpers");
    var Transaction = require("dw/system/Transaction");
    var basketCalculationHelpers = require("*/cartridge/scripts/helpers/basketCalculationHelpers");
    var invHelper  = require('*/cartridge/scripts/helpers/bopisInventoryHelper');
    var StringUtils = require("dw/util/StringUtils");
    var viewData = res.getViewData();
    var currentBasket = BasketMgr.getCurrentBasket();
    cartHelper.setShippingMethod();
    Transaction.wrap(function () {
        basketCalculationHelpers.calculateTotals(currentBasket);
    });
    var freeShippingAmount = currentBasket.getDefaultShipment().getShippingMethod().custom.freeShippingAmount;
    var anonymousListHelper = require("*/cartridge/scripts/helpers/anonymousListHelper");
    anonymousListHelper.updateAnonymousListForCustomer(req, currentBasket);
    viewData.freeShippingAmountFormatted = StringUtils.formatInteger(freeShippingAmount);
    viewData.freeShippingAmount = freeShippingAmount;
    var storeId = req.querystring.storeId || '';
    var brand   = (req.querystring.brand || '').toLowerCase();
    if (!empty(storeId && !empty(brand))) {
        var updatedUUID = req.querystring.uuid;
        var summary = invHelper.checkBasketInventory(storeId, brand, true, updatedUUID);
        viewData.summary = summary;
    }
    var isPLEnabled = storefrontpreferences.enablePurchaseLimit;
    var result = {};
    if (isPLEnabled === true) {
        for (let index = 0; index < viewData.items.length; index++) {
            const element = viewData.items[index];
            result = cartHelper.validateProductLimit(false, element.id, currentBasket, req);
        }
    }

    if (result.error) {
        res.setStatusCode(500);
        res.json({
            errorMessage: Resource.msg('error.cannot.update.product.quantity', 'cart', null)
        });
    }

    return next();
});

module.exports = server.exports();
