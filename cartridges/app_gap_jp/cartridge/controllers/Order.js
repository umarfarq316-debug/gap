"use strict";

/**
 * @namespace Order
 */

var server = require("server");

server.extend(module.superModule);

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var csrfProtection = require("*/cartridge/scripts/middleware/csrf");
var consentTracking = require("*/cartridge/scripts/middleware/consentTracking");
var userLoggedIn = require("*/cartridge/scripts/middleware/userLoggedIn");

/**
 * Order-CreateAccount : This endpoint is invoked when a shopper has already placed an Order as a guest and then tries to create an account
 * @name Base/Order-CreateAccount
 * @function
 * @memberof Order
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateAjaxRequest
 * @param {querystringparameter} - ID: Order ID
 * @param {httpparameter} - csrf_token - CSRF token
 * @param {category} - sensitive
 * @param {serverfunction} - post
 */
server.replace(
    "CreateAccount",
    server.middleware.https,
    csrfProtection.validateAjaxRequest,
    function (req, res, next) {
        var OrderMgr = require("dw/order/OrderMgr");
        var Logger = require("dw/system/Logger").getLogger("Account", "Registration");

        try {
            var order = OrderMgr.getOrder(req.querystring.ID, req.querystring.secureToken);

            // checks if order exists and if the UUID is the same as the one in the order
            // this is to prevent someone from creating an account for someone else by guessing the order ID and UUID
            // the UUID is a unique string generated when the order is placed
            if (order && order.customer.ID == req.currentCustomer.raw.ID
                    && order.getUUID() == req.querystring.UUID) {
                var profileForm = server.forms.getForm("profile");

                // copies customer info from order to profile form
                profileForm.customer.firstname.value = order.billingAddress.firstName;
                profileForm.customer.lastname.value = order.billingAddress.lastName;
                profileForm.customer.email.value = order.customerEmail;
                profileForm.customer.postalCode.value = order.billingAddress.postalCode;

                res.json({
                    success: true,
                    redirectUrl: URLUtils.url("Login-Show", "action", "register").toString()
                });

                return next();
            }
        } catch (error) {
            Logger.error(error.message + " : " + error.stack);
        }

        // error response, if account creation fails
        res.json({
            error: [Resource.msg("error.message.unable.to.create.account", "login", null)]
        });

        return next();
    }
);

/**
 * Order-History : This endpoint is invoked to get Order History for the logged in shopper
 * @name Base/Order-History
 * @function
 * @memberof Order
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {serverfunction} - get
 */
server.replace(
    "History",
    consentTracking.consent,
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var OrderHelpers = require("*/cartridge/scripts/order/orderHelpers");
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        seoHelper.getSeoPageTitle(req.pageMetaData, "order.history");

        var ordersResult = OrderHelpers.getOrders(
            req.currentCustomer,
            req.querystring,
            req.locale.id
        );

        var breadcrumbs = [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("link.header.order.history", "account", null),
                url: ""
            }
        ];

        res.render("account/order/history", {
            orders: ordersResult.orders,
            filterValues: ordersResult.filterValues,
            orderFilter: req.querystring.orderFilter,
            accountlanding: false,
            breadcrumbs: breadcrumbs,
            errorMsg: ordersResult.errorMsg,
            hasNextPage: ordersResult.hasNextPage,
            nextPageLink: ordersResult.nextPageLink
        });
        next();
    }
);

/**
 * Order-Load : This endpoint is invoked to get Order History for the logged in shopper on click for load more button
 * @name Base/Order-Load
 * @function
 * @memberof Order
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {category} - sensitive
 * @param {serverfunction} - get
 */
server.get(
    "Load",
    server.middleware.https,
    userLoggedIn.validateLoggedInAjax,
    function (req, res, next) {
        var OrderHelpers = require("*/cartridge/scripts/order/orderHelpers");
        var ordersResult = OrderHelpers.getOrders(
            req.currentCustomer,
            req.querystring,
            req.locale.id
        );

        res.render("account/order/orderList", {
            orders: ordersResult.orders,
            filterValues: ordersResult.filterValues,
            orderFilter: req.querystring.orderFilter,
            accountlanding: false,
            errorMsg: ordersResult.errorMsg,
            hasNextPage: ordersResult.hasNextPage,
            nextPageLink: ordersResult.nextPageLink
        });
        next();
    }
);

/**
 * Order-Details : This endpoint is called to get Order Details
 * @name Base/Order-Details
 * @function
 * @memberof Order
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - server.middleware.https
 * @param {middleware} - userLoggedIn.validateLoggedIn
 * @param {querystringparameter} - orderID - Order ID
 * @param {querystringparameter} - orderFilter - Order Filter ID
 * @param {category} - sensitive
 * @param {serverfunction} - get
 */
server.replace(
    "Details",
    consentTracking.consent,
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var orderHelpers = require("*/cartridge/scripts/order/orderHelpers");
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        var StoreMgr = require("dw/catalog/StoreMgr");
        seoHelper.getSeoPageTitle(req.pageMetaData, "order.details");
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var OrderMgr = require("dw/order/OrderMgr");

        var breadcrumbs = [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.url("Account-Show").toString()
            },
            {
                htmlValue: Resource.msg("link.header.order.history", "account", null),
                url: URLUtils.url("Order-History").toString()
            },
            {
                htmlValue: Resource.msg("page.title.order", "account", null),
                url: URLUtils.url("Account-Show").toString()
            }
        ];

        if (req.querystring.orderID) {
            var orderModel = orderHelpers.getOrderDetails(req);
            var isRemorsePeriodOver =  orderHelpers.orderRemorseDate(orderModel.creationTimeStamp);
            var showCancelButton = !isRemorsePeriodOver && !orderModel.hideOrderCancelCTA  && !orderModel.isPureBopis;
            showCancelButton = customer.profile ? showCancelButton : false;
            var storeDetails = "storeNumber" in orderModel ? StoreMgr.getStore(orderModel.storeNumber) : null;
            var orderObj = OrderMgr.getOrder(orderModel.orderNo);
            var giftDetails = null;
            if (!empty(orderObj)) {
                giftDetails = COHelpers.prepareGiftCardList(orderObj);
            }

            res.render("account/orderDetails", {
                order: orderModel,
                breadcrumbs: breadcrumbs,
                email: req.querystring.email ? req.querystring.email : customer.profile ? customer.profile.email : null,
                showCancelButton: showCancelButton,
                storeDetails: storeDetails,
                giftDetails: giftDetails
            });
        } else {
            res.redirect(URLUtils.url("Account-Show"));
        }
        next();
    }
);

server.append(
    "Details",
    consentTracking.consent,
    server.middleware.https,
    userLoggedIn.validateLoggedIn,
    function (req, res, next) {
        var viewData = res.getViewData();
        var order = viewData.order;
        var all = [];
        var unique = [];
        if (order && order.shipping && order.shipping.length > 0) {
            order.shipping.forEach(function (ship) {
                ship.packages.forEach(function (pack) {
                    pack.items.forEach(function (lineItem) {
                        lineItem.promotions.forEach(function (promo) {
                            all.push(promo);
                        });
                    });
                });
            });
        }
        if (all.length > 0) {
            unique = all.filter((item, index, ar) => ar.indexOf(item) === index);
        }
        viewData.promos = unique;
        res.setViewData(viewData.promos);
        next();
    }
);
/**
 * Order-Track : This endpoint is used to track a placed Order
 * @name Base/Order-Track
 * @function
 * @memberof Order
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.validateRequest
 * @param {middleware} - csrfProtection.generateToken
 * @param {querystringparameter} - trackOrderNumber - Order Number to track
 * @param {querystringparameter} - trackOrderEmail - Email on the Order to track
 * @param {querystringparameter} - trackOrderPostal - Postal Code on the Order to track
 * @param {querystringparameter} - csrf_token - CSRF token
 * @param {querystringparameter} - submit - This is to submit the form
 * @param {category} - sensitive
 * @param {renders} - isml
 * @param {serverfunction} - post
 */
server.replace(
    "Track",
    consentTracking.consent,
    server.middleware.https,
    csrfProtection.validateRequest,
    csrfProtection.generateToken,
    function (req, res, next) {
        var orderHelpers = require("*/cartridge/scripts/order/orderHelpers");
        var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
        var StoreMgr = require("dw/catalog/StoreMgr");
        seoHelper.getSeoPageTitle(req.pageMetaData, "order.track");

        var breadcrumbs = [
            {
                htmlValue: Resource.msg("dashboard.header.title", "account", null),
                url: URLUtils.https("Login-Show").toString()
            }
        ];

        if (req.form.trackOrderEmail && req.form.trackOrderNumber) {
            var orderModel = orderHelpers.getOrderDetails(req);
            // Guest users should not see cancel button
            var showCancelButton = false;
            var storeDetails = "storeNumber" in orderModel ? StoreMgr.getStore(orderModel.storeNumber) : null;
            res.render("account/orderDetails", {
                order: orderModel,
                breadcrumbs: breadcrumbs,
                isComingFromOrderTrack: true,
                email: req.form.trackOrderEmail,
                showCancelButton: showCancelButton,
                storeDetails: storeDetails
            });
        } else {
            res.redirect(URLUtils.url("Login-Show"));
        }

        next();
    }
);

server.append(
    "Track",
    consentTracking.consent,
    server.middleware.https,
    csrfProtection.validateRequest,
    csrfProtection.generateToken,
    function (req, res, next) {
        var viewData = res.getViewData();
        var order = viewData.order;
        var all = [];
        var unique = [];
        if (order && order.shipping && order.shipping.length > 0) {
            order.shipping.forEach(function (ship) {
                ship.packages.forEach(function (pack) {
                    pack.items.forEach(function (lineItem) {
                        lineItem.promotions.forEach(function (promo) {
                            all.push(promo);
                        });
                    });
                });
            });
        }
        if (all.length > 0) {
            unique = all.filter((item, index, ar) => ar.indexOf(item) === index);
        }
        viewData.promos = unique;
        res.setViewData(viewData.promos);
        next();
    }
);

/**
 * Order-Confirm : This endpoint is invoked when the shopper's Order is Placed and Confirmed
 * @name prepend/Order-Confirm
 * @function
 * @memberof Order
 * @param {serverfunction} - get/post
 */
server.prepend("Confirm", function (req, res, next) {
    if (req.httpMethod === "GET") {
        res.setStatusCode(302);
        res.redirect(URLUtils.url("Home-Show"));
        this.emit("route:Complete", req, res);
        return;
    }
    next();
});

server.get(
    '3dsConfirm',
    consentTracking.consent,
    server.middleware.https,
    function (req, res, next) {
        var reportingUrlsHelper = require('*/cartridge/scripts/reportingUrls');
        var OrderMgr = require('dw/order/OrderMgr');
        var OrderModel = require('*/cartridge/models/order');
        var Locale = require('dw/util/Locale');
        var Money = require("dw/value/Money");
        var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
        var StoreMgr = require("dw/catalog/StoreMgr");

        var order;
        var isStoreLineItem = false;
        var isShipLineItem = false;
        var pickupCount = 0;
        var shippingCount = 0;
        var store;

        order = OrderMgr.getOrder(req.querystring.orderID, req.querystring.orderToken);

        if (!order || order.customer.ID !== req.currentCustomer.raw.ID
        ) {
            res.render('/error', {
                message: Resource.msg('error.confirmation.error', 'confirmation', null)
            });

            return next();
        }
        var lastOrderID = Object.prototype.hasOwnProperty.call(req.session.raw.custom, 'orderID') ? req.session.raw.custom.orderID : null;
        if (lastOrderID === req.querystring.ID) {
            res.redirect(URLUtils.url('Home-Show'));
            return next();
        }

        var config = {
            numberOfLineItems: '*'
        };

        var currentLocale = Locale.getLocale(req.locale.id);

        var orderModel = new OrderModel(
            order,
            { config: config, countryCode: currentLocale.country, containerView: 'order' }
        );
        var passwordForm;

        var reportingURLs = reportingUrlsHelper.getOrderReportingURLs(order);

        var totalShippingCost = orderModel.totals && orderModel.totals.totalShippingCost ? parseInt(orderModel.totals.totalShippingCost.substring(1).split(",").join("").trim(), 10) : 0;
        var totalShippingCostMoney = totalShippingCost ? new Money(totalShippingCost, session.currency.currencyCode) : new Money(0, session.currency.currencyCode);
        totalShippingCost = require("dw/util/StringUtils").formatMoney(totalShippingCostMoney);
        var gaiaxOrderData = JSON.stringify(COHelpers.getGaiaxOrderData(orderModel));
        var totals = orderModel.totals;
        var fmOrderData = JSON.stringify(COHelpers.getFMOrderData(orderModel));
        for (var i = 0; i < orderModel.shipping.length; i++) {
            var shippingLineItemData = orderModel.shipping[i];
            for (var j = 0; j < shippingLineItemData.productLineItems.items.length; j++) {
                var lineItem = shippingLineItemData.productLineItems.items[j];
                if (lineItem.bopis.fulfillmentType === "pickup") {
                    isStoreLineItem = true;
                    pickupCount = pickupCount + 1;
                    store = StoreMgr.getStore(String(lineItem.bopis.storeId));
                } else {
                    isShipLineItem = true;
                    shippingCount = shippingCount + 1;
                }
            }
        }
        if (!req.currentCustomer.profile) {
            passwordForm = server.forms.getForm('newPasswords');
            passwordForm.clear();
            res.render('checkout/confirmation/confirmation', {
                order: orderModel,
                returningCustomer: false,
                passwordForm: passwordForm,
                reportingURLs: reportingURLs,
                orderUUID: order.getUUID(),
                totalShippingCost: totalShippingCost,
                gaiaxOrderData: gaiaxOrderData,
                totals: totals,
                fmOrderData: fmOrderData,
                isStoreLineItem: isStoreLineItem,
                isShipLineItem: isShipLineItem,
                hasMixedCart: isStoreLineItem && isShipLineItem,
                shippingCount: shippingCount,
                pickupCount: pickupCount,
                store: !empty(store) ? store : null
            });
        } else {
            res.render('checkout/confirmation/confirmation', {
                order: orderModel,
                returningCustomer: true,
                reportingURLs: reportingURLs,
                orderUUID: order.getUUID(),
                totalShippingCost: totalShippingCost,
                gaiaxOrderData: gaiaxOrderData,
                totals: totals,
                fmOrderData: fmOrderData,
                isStoreLineItem: isStoreLineItem,
                isShipLineItem: isShipLineItem,
                hasMixedCart: isStoreLineItem && isShipLineItem,
                shippingCount: shippingCount,
                pickupCount: pickupCount,
                store: !empty(store) ? store : null
            });
        }
        // Clean the session object
        delete session.privacy.identifyTimeStamp;
        delete session.privacy.challengeTimeStamp;
        req.session.raw.custom.orderID = req.querystring.ID; // eslint-disable-line no-param-reassign
        return next();
    }
);

server.get(
    "PayPayConfirm",
    consentTracking.consent,
    server.middleware.https,
    csrfProtection.generateToken,
    function (req, res, next) {
        var OrderMgr = require("dw/order/OrderMgr");
        var Locale = require("dw/util/Locale");
        var OrderModel = require("*/cartridge/models/order");
        var reportingUrlsHelper = require("*/cartridge/scripts/reportingUrls");
        var Money = require("dw/value/Money");
        var StoreMgr = require("dw/catalog/StoreMgr");
        var order;
        var isStoreLineItem = false;
        var isShipLineItem = false;
        var pickupCount = 0;
        var shippingCount = 0;
        var store;

        order = OrderMgr.getOrder(req.querystring.orderID, req.querystring.orderToken);

        if (!order || order.customer.ID !== req.currentCustomer.raw.ID
        ) {
            res.render("/error", {
                message: Resource.msg("error.confirmation.error", "confirmation", null)
            });

            return next();
        }
        var lastOrderID = Object.prototype.hasOwnProperty.call(req.session.raw.custom, 'orderID') ? req.session.raw.custom.orderID : null;
        if (lastOrderID === req.querystring.ID) {
            res.redirect(URLUtils.url("Home-Show"));
            return next();
        }

        var config = {
            numberOfLineItems: '*'
        };

        var currentLocale = Locale.getLocale(req.locale.id);

        var orderModel = new OrderModel(
            order,
            { config: config, countryCode: currentLocale.country, containerView: "order" }
        );

        for (var i = 0; i < orderModel.shipping.length; i++) {
            var shippingLineItemData = orderModel.shipping[i];
            for (var j = 0; j < shippingLineItemData.productLineItems.items.length; j++) {
                var lineItem = shippingLineItemData.productLineItems.items[j];
                if (lineItem.bopis.fulfillmentType === "pickup") {
                    isStoreLineItem = true;
                    pickupCount = pickupCount + 1;
                    store = StoreMgr.getStore(String(lineItem.bopis.storeId));
                } else {
                    isShipLineItem = true;
                    shippingCount = shippingCount + 1;
                }
            }
        }

        var passwordForm;
        var totalShippingCost = orderModel.totals && orderModel.totals.totalShippingCost ? parseInt(orderModel.totals.totalShippingCost.substring(1).split(",").join("").trim(), 10) : 0;
        var totalShippingCostMoney = totalShippingCost ? new Money(totalShippingCost, session.currency.currencyCode) : new Money(0, session.currency.currencyCode);
        totalShippingCost = require("dw/util/StringUtils").formatMoney(totalShippingCostMoney);

        var reportingURLs = reportingUrlsHelper.getOrderReportingURLs(order);

        if (!req.currentCustomer.profile) {
            passwordForm = server.forms.getForm("newPasswords");
            passwordForm.clear();
            res.render("checkout/confirmation/confirmation", {
                order: orderModel,
                returningCustomer: false,
                passwordForm: passwordForm,
                reportingURLs: reportingURLs,
                orderUUID: order.getUUID(),
                totalShippingCost: totalShippingCost,
                isStoreLineItem: isStoreLineItem,
                isShipLineItem: isShipLineItem,
                hasMixedCart: isStoreLineItem && isShipLineItem,
                shippingCount: shippingCount,
                pickupCount: pickupCount,
                store: !empty(store) ? store : null
            });
        } else {
            res.render("checkout/confirmation/confirmation", {
                order: orderModel,
                returningCustomer: true,
                reportingURLs: reportingURLs,
                orderUUID: order.getUUID(),
                totalShippingCost: totalShippingCost,
                isStoreLineItem: isStoreLineItem,
                isShipLineItem: isShipLineItem,
                hasMixedCart: isStoreLineItem && isShipLineItem,
                shippingCount: shippingCount,
                pickupCount: pickupCount,
                store: !empty(store) ? store : null
            });
        }
        
        req.session.raw.custom.orderID = req.querystring.ID; // eslint-disable-line no-param-reassign
        return next();
    }
);
/**
 * Order-Confirm : This endpoint is invoked when the shopper's Order is Placed and Confirmed
 * @name Base/Order-Confirm
 * @function
 * @memberof Order
 * @param {middleware} - consentTracking.consent
 * @param {middleware} - server.middleware.https
 * @param {middleware} - csrfProtection.generateToken
 * @param {querystringparameter} - ID - Order ID
 * @param {querystringparameter} - token - token associated with the order
 * @param {category} - sensitive
 * @param {serverfunction} - get
 */
server.append("Confirm", function (req, res, next) {
    var COHelpers = require("*/cartridge/scripts/checkout/checkoutHelpers");
    var seoHelper = require("*/cartridge/scripts/helpers/seoHelper");
    var Money = require("dw/value/Money");
    var StoreMgr = require("dw/catalog/StoreMgr");
    var OrderMgr = require("dw/order/OrderMgr");
    seoHelper.getSeoPageTitle(req.pageMetaData, "order.confirm");
    var isStoreLineItem = false;
    var isShipLineItem = false;
    var pickupCount = 0;
    var shippingCount = 0;
    var store;

    var viewData = res.getViewData();
    var orderObj = OrderMgr.getOrder(viewData.order.orderNumber);
    var giftDetails = COHelpers.prepareGiftCardList(orderObj);
    var totalShippingCost = viewData.order.totals && viewData.order.totals.totalShippingCost ? parseInt(viewData.order.totals.totalShippingCost.substring(1).split(",").join("").trim(), 10) : 0;
    var totalShippingCostMoney = totalShippingCost ? new Money(totalShippingCost, session.currency.currencyCode) : new Money(0, session.currency.currencyCode);
    viewData.totalShippingCost = require("dw/util/StringUtils").formatMoney(totalShippingCostMoney);
    viewData.gaiaxOrderData = JSON.stringify(COHelpers.getGaiaxOrderData(viewData.order));
    viewData.totals = viewData.order.totals;
    viewData.fmOrderData = JSON.stringify(COHelpers.getFMOrderData(viewData.order));
    var pickup = [];
    for (var i = 0; i < viewData.order.shipping.length; i++) {
        var shippingLineItemData = viewData.order.shipping[i];
        for (var j = 0; j < shippingLineItemData.productLineItems.items.length; j++) {
            var lineItem = shippingLineItemData.productLineItems.items[j];
            if (lineItem.bopis.fulfillmentType === "pickup") {
                isStoreLineItem = true;
                pickupCount = pickupCount + 1;
                store = StoreMgr.getStore(String(lineItem.bopis.storeId));
            } else {
                isShipLineItem = true;
                shippingCount = shippingCount + 1;
            }

            if (isStoreLineItem && shippingLineItemData && shippingLineItemData.shippingAddress) {
                pickup.push(
                    shippingLineItemData.shippingAddress.lastName + ' ' + shippingLineItemData.shippingAddress.firstName
                );
            }
        }
    }
    viewData.isStoreLineItem = isStoreLineItem;
    viewData.isShipLineItem = isShipLineItem;
    viewData.hasMixedCart = isStoreLineItem && isShipLineItem;
    viewData.pickupCount = pickupCount;
    viewData.shippingCount = shippingCount;
    viewData.store = !empty(store) ? store : null;
    viewData.pickupFullName = !empty(pickup) ? pickup.join(', ') : "";
    viewData.giftDetails = giftDetails;

    res.setViewData(viewData);

    next();
});

module.exports = server.exports();
