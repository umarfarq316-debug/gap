"use strict";

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var PaymentInstrument = require("dw/order/PaymentInstrument");
var Logger = require("dw/system/Logger").getLogger("GapTech");
var Site = require("dw/system/Site").getCurrent();
var Calendar = require('dw/util/Calendar');

var collections = require("*/cartridge/scripts/util/collections.js");

/**
 * Formats price
 * @param {Number} priceValue
 * @returns {String} formatted price
 */
function getFormattedPrice(priceValue) {
    var Money = require("dw/value/Money");
    var StringUtils = require("dw/util/StringUtils");
    var price = priceValue;

    if (!price || price == "") {
        return "";
    }

    try {
        if(price < 0) {
            price = new Money(-price, session.currency.currencyCode);
            price = "- " + StringUtils.formatMoney(price).replace(" ", "");
        } else {
            price = new Money(price, session.currency.currencyCode);
            price = StringUtils.formatMoney(price).replace(" ", "");
        }
    } catch (error) {
        Logger.error("Error while formatting price. Error: {0}", error.message);
    }

    return price;
}

/**
 * prepares the order model for order history page
 * @param {Object} orderResponse
 * @returns {Object} order model
 */
function prepareOrderModel(orderResponse) {
    var Calendar = require("dw/util/Calendar");
    var StringUtils = require("dw/util/StringUtils");
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var prefTrackingURL = preferenceHelper.getValue("packageTrackingURL");
    var order = {};

    try {
        order.orderNo = orderResponse.orderNumber;
        order.email = orderResponse.customerDetails.email;
        var responseDate = new Calendar(new Date(orderResponse.orderDate));
        responseDate.setTimeZone(Site.timezone);
        order.orderDate = StringUtils.formatCalendar(responseDate, "MM/dd/yy");
        order.purchaseMode = Resource.msg("order.history.purchase.mode", "order", "Online");
        order.totalItems = orderResponse.lineItems.length;
        order.totalOrderValue = getFormattedPrice(orderResponse.summaryOfCharges.total);
        order.trackingNumberMap = [];
        var trackingNumber = "";
        order.itemQty = 0;
        var unitStatus = {};
        var itemDetail = {};

        if (orderResponse.lineItems) {
            orderResponse.lineItems.forEach(function(lineItem, i) {
                for (var j=0; j < lineItem.unitStatuses.length; j++) {
                    unitStatus = lineItem.unitStatuses[j];
                    trackingNumber = unitStatus.shipment ? unitStatus.shipment.trackingNumber || "" : "";
                    order.itemQty = order.itemQty + (unitStatus.quantity || 0);

                    if (trackingNumber) {
                        var trackingURL = Resource.msgf("package.tracking.url", "account", null, trackingNumber);
                        var fullTrackingURL = prefTrackingURL ? prefTrackingURL + trackingNumber : prefTrackingURL;
                        order.trackingNumberMap.push({
                            trackingNumber: trackingNumber,
                            link: fullTrackingURL ? fullTrackingURL : trackingURL
                        });
                    }
                }
            });
        }
    } catch (error) {
        Logger.error(error.toString());
    }

    return order;
}

/**
* Returns a list of orders for the current customer
* @param {Object} currentCustomer - object with customer properties
* @param {Object} querystring - querystring properties
* @returns {Object} - orderModel of the current dw order object
* */
function getOrders(currentCustomer, querystring) {
    var orders = [];
    var filterValues = [//this is not used in phase-1. This will be implemented in next phase.
        {
            displayValue: Resource.msg("orderhistory.sixmonths.option", "order", null),
            optionValue: URLUtils.url("Order-Filtered", "orderFilter", "6").abs().toString()
        },
        {
            displayValue: Resource.msg("orderhistory.twelvemonths.option", "order", null),
            optionValue: URLUtils.url("Order-Filtered", "orderFilter", "12").abs().toString()
        }
    ];
    var nextPageLink = "";
    var hasNextPage = false;

    try {
        // get all orders for this user
        var orderHistoryApi = require("*/cartridge/scripts/helpers/orderHistoryApi");
        var result = orderHistoryApi.getOrderHistory(currentCustomer, querystring);

        if (result.error) {
            var brandHelper = require("*/cartridge/scripts/helpers/brand");
            var customerServiceLink = URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service-links")).toString();

            return {
                orders: orders,
                filterValues: filterValues,
                errorMsg: Resource.msgf("error.order.history.api", "account", "", customerServiceLink)
            };
        }

        var edges = result.data.orders.edges;
        var edge;

        for (var i=0; i< edges.length; i++) {
            edge =  edges[i];

            if (edge.node) {
                orders.push(prepareOrderModel(edge.node));
            }
        }

        if (result.data && result.data.orders && result.data.orders.pageInfo && result.data.orders.pageInfo.hasNextPage) {
            nextPageLink = URLUtils.url("Order-Load", "after", result.data.orders.pageInfo.endCursor).toString();
            hasNextPage = result.data.orders.pageInfo.hasNextPage;
        }
    } catch (error) {
        Logger.error(error.toString());
    }

    return {
        orders: orders,
        filterValues: filterValues,
        nextPageLink: nextPageLink,
        hasNextPage: hasNextPage
    };
}

/**
* Returns a list of orders for the current customer
* @param {Object} currentCustomer - object with customer properties
* @param {Object} querystring - querystring properties
* @returns {Object} - orderModel of the current dw order object
* */
function getReturnOrders(currentCustomer, querystring) {
    var orders = [];

    try {
        // get all orders for this user
        var orderHistoryApi = require("*/cartridge/scripts/helpers/orderHistoryApi");
        var result = orderHistoryApi.getReturnOrderHistory(currentCustomer, querystring);

        if (result.error) {
            var brandHelper = require("*/cartridge/scripts/helpers/brand");
            var customerServiceLink = URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service-links")).toString();

            return {
                errorMsg: Resource.msgf("error.order.history.api", "account", "", customerServiceLink)
            };
        }

        var edges = result.data.orders.edges;
        var edge;

        for (var i=0; i< edges.length; i++) {
            edge =  edges[i];
            if (edge.node) {
                orders.push(edge.node.orderNumber);
            }
        }
    } catch (error) {
        Logger.error(error.toString());
    }

    return {
        orders: orders
    };
}

/**
 * Returns the address model object
 * @param {Object} addressDetails - object contains the address info
 * @returns {Object} Returns the address model object
 */
function populateAddress(addressDetails, prefectureApplePayValue) {
    var person = addressDetails ? addressDetails.person : {};
    var address = addressDetails ? addressDetails : {};
    var addressModel = {};

    if (person) {
        addressModel.firstName = person.firstName || "";
        addressModel.lastName = person.lastName || "";
    }

    if (address) {
        addressModel.firstName = address.firstName || "";
        addressModel.lastName = address.lastName || "";
        addressModel.city = address.city || "";
        addressModel.stateCode = address.stateProvinceName || "";
        addressModel.address1 = address.addressLine1 || "";
        addressModel.address2 = address.addressLine2 || "";
        addressModel.phone = addressDetails && addressDetails.phoneNumber ? addressDetails.phoneNumber : "";
        addressModel.postalCode = addressDetails.postalCode || "";
        addressModel.country = addressDetails.countryName || "";
    }
    return addressModel;
}

function populateBillingAddress(billingAddress) {
    var billingaddressModel = {};
    if (billingAddress) {
        billingaddressModel.firstName = billingAddress.firstName || "";
        billingaddressModel.lastName = billingAddress.lastName || "";
        billingaddressModel.city = billingAddress.city || "";
        billingaddressModel.address1 = billingAddress.addressLine1 || "";
        billingaddressModel.address2 = billingAddress.addressLine2 || "";
        billingaddressModel.phone = billingAddress && billingAddress.phoneNumber ? billingAddress.phoneNumber : "";
        billingaddressModel.postalCode = billingAddress.postalCode || "";
        billingaddressModel.countryCode = billingAddress.countryCode || "";
        billingaddressModel.stateCode = billingAddress.stateProvinceName || "";
    }
    return billingaddressModel;
}

/**
 * Returns the description/value for the provided attribute object
 * @param {Array} itemDescription - localized item/product attribute(name/size/color) description object
 * @returns {String} Returns the description/value for the provided attribute object
 */
function getProductAttributeDescription(itemDescription) {
    var description = null;
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var SiteDefaultLocale = preferenceHelper.getValue("SiteDefaultLocale") || "ja_JP";

    for (var i=0; i<itemDescription.length; i++) {
        var itemDesc = itemDescription[i];

        if (itemDesc.localCode == SiteDefaultLocale) {
            description = itemDesc.description;
        }
    }

    if (description == null && itemDescription.length > 0) {
        description = itemDescription[0].description;
    }

    return description;
}

/**
 * Returns the image model object.
 * @param {Object} productInfo - product information object retrieved from the order details API response
 * @returns {Object} Returns the image model object.
 */
function getProductImage(productInfo) {
    var ProductMgr = require("dw/catalog/ProductMgr");
    var product = ProductMgr.getProduct(productInfo.sku);
    var imageModel = {"hi-res": []};

    if (product) {
        var ImageModel = require("*/cartridge/models/product/productImages");
        var config = {
            types: ["large", "small", "hi-res"],
            quantity: "all"
        };
        imageModel = new ImageModel(product, config);
    }

    //if their is no product found or no image mage found for the product, show default product image that is specific to brand
    if (!product || !imageModel["hi-res"] || imageModel["hi-res"].length == 0) {
        var productName = getProductAttributeDescription(productInfo.styleDescriptions);
        imageModel["hi-res"] = [];
        imageModel["hi-res"][0] = {
            url: URLUtils.staticURL("/images/product/" + (productInfo.skuBrand || "GP") + ".svg"),
            alt: productName,
            title: productName
        };
    }

    return imageModel;
}

/**
 * Returns all packages/item level info
 * @param {Object} orderDetails - object contains shipment related information
 * @returns {Object} packages/item level info
 */
function preparePackages(orderDetails, segregatedLineItems) {
    var packages = [];
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var prefTrackingURL = preferenceHelper.getValue("packageTrackingURL");

    if (!orderDetails.lineItems) return packages;

    orderDetails.lineItems.forEach(function(lineItem) {

        // pickup items
        if (segregatedLineItems.pickupItems.some(function(p) {
            return p.product.sku === lineItem.product.sku;
        })) {
            packages.push(buildPackage(lineItem, "PICK", prefTrackingURL));
        }

        // shipped items (array of objects)
        if (segregatedLineItems.shipItems.some(function(s) {
            return s.product.sku === lineItem.product.sku;
        })) {
            packages.push(buildPackage(lineItem, "SHIP", prefTrackingURL));
        }

    });

    return packages;
}

function buildPackage(lineItem, type, prefTrackingURL) {
    var result = buildItemObject(lineItem, prefTrackingURL);

    var pkg = {};
    pkg.items = [result.item];
    pkg.trackingNumberMap = result.trackingMap;
    pkg.status = getStatusDescription(result.unitStatus);
    pkg.itemSku = lineItem.product.sku;
    pkg.hideCancelPackageSKU = result.item.hideCancelCTA;

    if (type === "PICK") {
        pkg.pick = true;
    } else {
        pkg.ship = true;
    }

    return pkg;
}

function buildItemObject(lineItem, prefTrackingURL) {
    var lineProduct = lineItem.product;
    var unitStatus = lineItem.unitStatuses[0];

    var item = {};

    item.images = getProductImage(lineProduct);
    item.name = getProductAttributeDescription(lineProduct.styleDescriptions);
    item.color = getProductAttributeDescription(lineProduct.colorDescriptions);
    item.size = getProductAttributeDescription(lineProduct.sizeDescriptions);
    item.qty = unitStatus.quantity;
    item.price = getFormattedPrice(lineItem.linePriceBreakdown.pricing.currentPrice);
    item.total = getFormattedPrice(lineItem.linePriceBreakdown.pricing.currentPrice * item.qty);
    item.rawPriceValue = lineItem.linePriceBreakdown.pricing.paidPrice;
    item.promotions = [];
    item.brand = lineProduct.skuBrand ? lineProduct.skuBrand.toLowerCase() : "";

    var styleId = lineProduct.sku.substring(0, 9);
    item.productURL = generateProductURL(styleId, lineProduct.skuBrand);
    item.lineNumber = lineItem.lineNumber;

    item.hideCancelCTA = unitStatus.status !== "ORDER_PLACED";

    lineItem.linePriceBreakdown.discounts.forEach(function(promo) {
        if (promo.description) {
            item.promotions.push(promo.description);
        }
    });

    if (unitStatus.status === "RETURNED") {
        item.returnQty = item.qty;
        item.retrnPrice = lineItem.linePriceBreakdown.pricing.paidPrice * item.qty;
        item.returnPrice = getFormattedPrice(item.retrnPrice);
    }

    // tracking
    var trackingMap = {};
    var trackingNumber = unitStatus.shipment ? unitStatus.shipment.trackingNumber : "";
    if (trackingNumber) {
        var trackingURL = Resource.msgf("package.tracking.url", "account", null, trackingNumber);
        var fullTrackingURL = prefTrackingURL ? prefTrackingURL + trackingNumber : prefTrackingURL;
        trackingMap = {
            trackingNumber: trackingNumber,
            link: fullTrackingURL ? fullTrackingURL : trackingURL
        };
    }

    return {
        item: item,
        trackingMap: trackingMap,
        unitStatus: unitStatus
    };
}

function segregateLineItems(order) {
    var shipItems = [];
    var pickupItems = [];

    // Create a map of fulfillment preference id → type
    var fulfillmentMap = {};
    order.fulfillmentPreferences.forEach(function (fp) {
        fulfillmentMap[fp.id] = fp.type; // SHIP / PICK_UP
    });

    // Segregate line items
    order.lineItems.forEach(function (item) {
        var fpType = fulfillmentMap[item.fulfillmentPreferenceId];

        if (fpType === "PICK_UP") {
            pickupItems.push(item);
        } else if (fpType === "SHIP") {
            shipItems.push(item);
        }
    });

    return {
        shipItems: shipItems,
        pickupItems: pickupItems
    };
}

function generateProductURL(styleId, brand) {
    var Site = require("dw/system/Site");
    var Resource = require("dw/web/Resource");
    var BrandHelper = require("*/cartridge/scripts/helpers/brand");
    var brBrandName = Resource.msg("global.brand.bananarepublic", "common", null);
    var gapBrandName = Resource.msg("global.brand.gap", "common", null);
    var activeBrandID = BrandHelper.getActiveBrandId();
    var isGapBrand = activeBrandID === gapBrandName;
    var productRedirectUrl;
    if (activeBrandID.toUpperCase() === brand) {
        return URLUtils.url("Product-Show", "pid", styleId);
    } else if (brand === brBrandName.toUpperCase() && isGapBrand) {
        var brHostName = Site.current.preferences.custom.brHostName;
        var brUrl = URLUtils.url("Product-Show", "pid", styleId);
        brUrl.append("brand", brBrandName);
        brUrl = brUrl.append("ssiteID", "BR_JP");
        productRedirectUrl = URLUtils.sessionRedirect(brHostName, brUrl).toString();
    } else {
        var gapHostName = Site.current.preferences.custom.gapHostName;
        var gapUrl = URLUtils.url("Product-Show", "pid", styleId);
        gapUrl.append("brand", gapBrandName);
        gapUrl = gapUrl.append("ssiteID", "GAP_JP");
        productRedirectUrl = URLUtils.sessionRedirect(gapHostName, gapUrl).toString();
    }
    productRedirectUrl = productRedirectUrl.split('url=')[1] ? decodeURIComponent(productRedirectUrl.split('url=')[1]) : URLUtils.url("Product-Show", "pid", styleId);
    return productRedirectUrl;
}

function orderRemorseDate(orderCreationDate) {
    var remorsePeriodDuration = Site.getCustomPreferenceValue('remorsePeriodDuration'); // minutes
    var remorseDeadline = new Calendar(new Date(orderCreationDate));
    remorseDeadline.add(Calendar.MINUTE, remorsePeriodDuration);
    return remorseDeadline.getTime() < new Date(); 
}
/**
 * Returns the payment card details for the order
 * @param {Object} order - order detail
 * @returns {Object []}
 */
function getOrderPaymentDetails(order) {
    var paymentCards = [];

    try {
        if (!empty(order.paymentTransactions) && order.paymentTransactions.length > 0) {
            var CreditCardHelper = require("*/cartridge/scripts/helpers/CreditCardHelper");

            for (var i = 0; i < order.paymentTransactions.length; i++) {
                var paymentInfo = {};
                var payment = order.paymentTransactions[i];
                paymentInfo.billingAddress = payment.address;

                // payment transactions API Response
                if (!empty(payment.id)) {
                    var paymentsSearchResult = CreditCardHelper.searchOrderPaymentTransactions(payment.id, order.orderNumber);

                    if (!paymentsSearchResult.error) {
                        var transaction = paymentsSearchResult.paymentTransactions[0];
                        var expiration = !empty(transaction) && !empty(transaction.cardExpiryDate) ? transaction.cardExpiryDate : null;

                        paymentInfo.paymentMethod = transaction.transactionType == "CREDIT_AUTH" ? PaymentInstrument.METHOD_CREDIT_CARD : transaction.transactionType;
                        paymentInfo.expirationYear = !empty(expiration) ? expiration.substring(0, 4) : "";
                        paymentInfo.expirationMonth = !empty(expiration) ? expiration.substring(4, 6) : "";
                        paymentInfo.lastFour = !empty(transaction) && !empty(transaction.last4) ? transaction.last4 : "";
                        paymentInfo.type = !empty(transaction) && !empty(transaction.cardType) ? transaction.cardType : "";
                        paymentInfo.cardTypeImage = !empty(paymentInfo.type) ? {
                            src: URLUtils.staticURL("/images/icons/" + paymentInfo.type.toLowerCase().replace(/\s/g, "") + ".svg"),
                            alt: paymentInfo.type
                        } : {
                            src: "",
                            alt: ""
                        };
                        paymentInfo.paymentMode = !empty(transaction) && !empty(transaction.paymentWalletProvider) ? transaction.paymentWalletProvider : "";
                    } else {
                        paymentInfo.errorMessage = paymentsSearchResult.errorMessage;
                    }

                    paymentCards.push(paymentInfo);
                }
            }
        }
    } catch (error) {
        Logger.error(error.message + " : " + error.stack);
    }

    return paymentCards;
}

/**
 * Make a service call to OMS order details API and prepares the order model object with the response from the API
 * @param {Object} req - request object
 * @returns {Object} Returns the order model object
 */
function getOrderDetails(req) {
    //API includes
    var Calendar = require("dw/util/Calendar");
    var StringUtils = require("dw/util/StringUtils");
    var linkedOrderID = [];

    var orderModel = {
        isOrderDetailsPage: true
    };

    try {
        // get order
        var orderDetailsApi = require("*/cartridge/scripts/helpers/orderDetailsApi");
        var result = orderDetailsApi.getOrderDetails(req);

        if (result.error || !result.data.order) {
            var brandHelper = require("*/cartridge/scripts/helpers/brand");
            var customerServiceLink = URLUtils.url("Page-Show", "cid", brandHelper.getContentId("customer-service-links")).toString();
            orderModel.errorMsg = Resource.msgf("error.order.history.api", "account", "", customerServiceLink);

            return orderModel;
        }

        var orderDetails = result.data && result.data.order ? result.data.order : {};
        var shippingModel = {};
        shippingModel.UUID = "";
        if (orderDetails.fulfillmentPreferences && orderDetails.fulfillmentPreferences.length > 0) {
            for (let i = 0; i < orderDetails.fulfillmentPreferences.length; i++) {
                var shipDetails = orderDetails.fulfillmentPreferences[i];
                if (shipDetails.shipInfo && shipDetails.shipInfo.addresses && shipDetails.shipInfo.addresses.length > 0) {
                    for (let j = 0; j < shipDetails.shipInfo.addresses.length; j++) {
                        var shipAddrDetails = shipDetails.shipInfo.addresses[j];
                        shippingModel.shippingAddress = populateAddress(shipAddrDetails || {});
                    }
                } 
                if (shipDetails.pickupInfo && "storeNumber" in shipDetails.pickupInfo) {
                    orderModel.storeNumber= shipDetails.pickupInfo.storeNumber;
                    orderModel.pickupFirstName = shipDetails.pickupInfo.firstName || "";
                    orderModel.pickupLastName = shipDetails.pickupInfo.lastName || "";
                }
            }
        }
        orderModel.orderNo = orderDetails.orderNumber || "";
        var detailsDate = new Calendar(new Date(orderDetails.orderDate));
        
        var currentDate = new Date();
        var orderCreatedDate = new Date(orderDetails.orderDate);
        var returnDateLimit = new Date(orderCreatedDate.getTime() + 29*24*60*60*1000);
        var showReturnCTA = false;
        if(currentDate < returnDateLimit) {
            showReturnCTA = true;
        }

        detailsDate.setTimeZone(Site.timezone);
        orderModel.orderDate = StringUtils.formatCalendar(detailsDate, "MM/dd/yy");
        orderModel.creationTimeStamp = orderCreatedDate;
        orderModel.shipping = [];

        //billing
        orderModel.billing = {};
        orderModel.billing.payment = {};
        orderModel.billing.billingAddress = {};
        var paymentDetails = getOrderPaymentDetails(orderDetails);
        orderModel.billing.payment.selectedPaymentInstruments = paymentDetails;
        orderModel.billing.billingAddress.address = populateBillingAddress(orderDetails.paymentTransactions ? orderDetails.paymentTransactions[0].address: null);
        var lineItems = segregateLineItems(orderDetails);
        orderModel.pickupItems = lineItems.pickupItems;
        orderModel.shipItems = lineItems.shipItems;
        shippingModel.packages = preparePackages(orderDetails, lineItems);
        orderModel.shipping.push(shippingModel);
        var summaryOfCharges = orderDetails.summaryOfCharges || {};
        var adjustedSubTotal = summaryOfCharges.subTotal;
        var discount = summaryOfCharges.discount ? summaryOfCharges.discount : 0;
        var subTotal = Math.abs(adjustedSubTotal) + Math.abs(discount); // subTotal before adjustment
        orderModel.qty = summaryOfCharges.chargedQuantity || "";
        orderModel.itemTotal = getFormattedPrice(subTotal);
        orderModel.totalSavings = getFormattedPrice(discount);
        orderModel.shippingAmount = summaryOfCharges.shippingAndHandling ? getFormattedPrice(summaryOfCharges.shippingAndHandling) : Resource.msg("order.free.shipping", "order", "");
        orderModel.totalAmount = getFormattedPrice(summaryOfCharges.total);
        orderModel.returnURL = Resource.msg("order.return.url", "order", "");

        orderModel.linkedOrders = orderDetails.associatedOrders ? orderDetails.associatedOrders : "";
        orderModel.isPureBopis = lineItems.pickupItems.length > 0 && lineItems.shipItems.length === 0;

        var returnDate = [];
        var timeStamp;
        orderDetails.lineItems.forEach(function(lineItem) {
            var unitStatuses = lineItem.unitStatuses;
            if (unitStatuses && unitStatuses[0] && unitStatuses[0].status == "RETURNED") {
                timeStamp = unitStatuses[0].timestamp;
                var cal = new Calendar(new Date(timeStamp));
                var formatCal = StringUtils.formatCalendar(cal, "yyyy/MM/dd");
                if (returnDate.indexOf(formatCal) === -1) {
                    timeStamp ? StringUtils.formatCalendar(cal, "yyyy/MM/dd") : "";
                    returnDate.push(formatCal);
                }
            }
        });

        var returnItemTotalSum = 0;
        var returnedSubTotal;
        var subTotalAmount;
        var returnedOrderSubTotal;
        var taxAmount; 
        var returnedOrderNum = []; 
        var paidPrice; 
        var returnShippingFee = 0;         
        var returingAmount = [];
        var hideOrderCancelCTA = true;
        var returnItemsSummaryDetails = orderDetails.returnItemsSummary;
        returnItemsSummaryDetails ? returnItemsSummaryDetails.amountBreakdown.forEach((amount) => {
            amount.charges.forEach((charge) => {
                returnShippingFee = charge.fee; // Replace this line with your specific processing logic
            });
        }) : "";

        var orderDetailslineItems = Array.from(orderDetails.lineItems);
        for (let z= 0; z < orderDetailslineItems.length; z++) {
            var unitStatuse = orderDetailslineItems[z].unitStatuses;

            orderDetailslineItems[z].hideCancel = unitStatuse[0].status !== "ORDER_PLACED";

            // show full-order cancel checkbox if at least one line is NOT awaiting cancellation
            if (!orderDetailslineItems[z].hideCancel) {
                hideOrderCancelCTA = false;
            }
            if (unitStatuse[0].status == "RETURNED") {
                paidPrice = orderDetailslineItems[z].linePriceBreakdown.pricing.paidPrice;
            }
            for (let j= 0; j < orderDetails.associatedOrders.length; j++) {
                var linkedorderNumber = orderDetails.associatedOrders[j].orderNumber;
                if (unitStatuse[0].status == "RETURNED" && linkedorderNumber == unitStatuse[0].returnInfo.Id) {
                    linkedOrderID.push(linkedorderNumber);
                    if (returnedOrderNum.indexOf(orderDetails.orderNumber) == -1) {
                        returnedOrderNum.push(orderDetails.orderNumber);
                    }
                    if (paidPrice) {
                        returnItemTotalSum += paidPrice;
                        returnShippingFee = Math.abs(returnShippingFee);
                        returnedSubTotal = getFormattedPrice(returnItemTotalSum);
                        subTotalAmount = returnItemTotalSum - returnShippingFee;
                        returnedOrderSubTotal = getFormattedPrice(subTotalAmount);
                        taxAmount = getFormattedPrice(Math.ceil(subTotalAmount * (10/110)));
                        var returingAmount = [];
                        returingAmount.push({returnedSubTotal: returnedSubTotal, returnedOrderSubTotal: returnedOrderSubTotal, taxAmount: taxAmount});
                    }
                }
            }
        }
        
        orderModel.returnDate = returnDate;
        orderModel.returnShipmentFee = getFormattedPrice(returnShippingFee);
        var pdfOrderDate = orderDetails.orderDate ? StringUtils.formatCalendar(
            new Calendar(new Date(orderDetails.orderDate)), "yyyy/MM/dd"
        ) : "";
        orderModel.pdfOrderDate = pdfOrderDate;
        orderModel.returnCharges = orderDetails.returnItemsSummary || {};
        orderModel.returnItemTotalSum = getFormattedPrice(returnItemTotalSum);
        orderModel.itemDetails = orderDetails.lineItems || [];
        orderModel.itemPrice = returingAmount || [];
        orderModel.returnedOrderNum = returnedOrderNum;
        orderModel.showReturnCTA = showReturnCTA;
        orderModel.hideOrderCancelCTA = hideOrderCancelCTA;
        var allCancelled = orderDetails.lineItems.length > 0 &&
        orderDetails.lineItems.every(function (lineItem) {
            var status = lineItem.unitStatuses && lineItem.unitStatuses[0] && lineItem.unitStatuses[0].status;
            return status === "CANCELLED";
        });
        orderModel.isAllCancelled = allCancelled;
    } catch (error) {
        Logger.error("Error while building order model for the order details page. Error message {0}. Stack {1}", error.message, error.stack);
    }

    return orderModel;
}

function getStatusDescription(unitStatus) {
    return (!empty(unitStatus) && !empty(unitStatus.status)) ? Resource.msg("order.status." + unitStatus.status.toLowerCase(), "order", "") : "";
}

module.exports = Object.assign(module.superModule, {
    getOrders: getOrders,
    getOrderDetails: getOrderDetails,
    orderRemorseDate: orderRemorseDate,
    getReturnOrders: getReturnOrders
});
