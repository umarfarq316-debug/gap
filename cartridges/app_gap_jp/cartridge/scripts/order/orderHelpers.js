"use strict";

var Resource = require("dw/web/Resource");
var URLUtils = require("dw/web/URLUtils");
var PaymentInstrument = require("dw/order/PaymentInstrument");
var Logger = require("dw/system/Logger").getLogger("GapTech");
var Site = require("dw/system/Site").getCurrent();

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
        var responseDate = new Calendar(new Date(orderResponse.orderDate));
        responseDate.setTimeZone(Site.timezone);
        order.orderDate = StringUtils.formatCalendar(responseDate, "MM/dd/YY");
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
        if (session.custom.applePaySession == "yes" || "") {
            addressModel.stateCode = prefectureApplePayValue;
        } else {
            addressModel.stateCode = address.stateProvinceName || "";
        }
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
        billingaddressModel.address1 = billingAddress.address1 || "";
        billingaddressModel.address2 = billingAddress.address2 || "";
        billingaddressModel.phone = billingAddress && billingAddress.phone ? billingAddress.phone : "";
        billingaddressModel.postalCode = billingAddress.postalCode || "";
        billingaddressModel.countryCode = billingAddress.countryCode || "";
        billingaddressModel.stateCode = billingAddress.stateCode || "";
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
function preparePackages(orderDetails) {
    var packages = [];
    var preferenceHelper = require("*/cartridge/scripts/helpers/preference");
    var prefTrackingURL = preferenceHelper.getValue("packageTrackingURL");
    if (orderDetails.lineItems) {
        orderDetails.lineItems.forEach(function(lineItem, i) {
            var itemDetail = lineItem;
            var packageObj = {};
            var promotion;
            var item = {};
            packageObj.items = [];
            var lineProduct = itemDetail.product;

            // find if the item is already added in the packages array
            // if yes, then update the quantity and total price
            var itemIndex = collections.findIndex(packages, function (pkg) {
                return pkg.itemSku == lineProduct.sku;
            });

            if (itemIndex > -1) {
                var currentPackage = packages[itemIndex];
                
                currentPackage.items[0].qty += itemDetail.unitStatuses[0].quantity;
                var total = Number(itemDetail.linePriceBreakdown.pricing.currentPrice) * Number(currentPackage.items[0].qty);
                currentPackage.items[0].total = getFormattedPrice(total);
                currentPackage.items[0].rawPriceValue += itemDetail.linePriceBreakdown.pricing.paidPrice;

                if (itemDetail.unitStatuses[0].status == "RETURNED") {
                    if (!currentPackage.items[0].returnQty) {
                        currentPackage.items[0].returnQty = 0;
                        currentPackage.items[0].retrnPrice = 0;
                    }
                    currentPackage.items[0].returnQty += itemDetail.unitStatuses[0].quantity;
                    currentPackage.items[0].retrnPrice += itemDetail.linePriceBreakdown.pricing.paidPrice * itemDetail.unitStatuses[0].quantity;
                    currentPackage.items[0].returnPrice = getFormattedPrice(currentPackage.items[0].retrnPrice);
                }
                
            } else {
                item.images = getProductImage(lineProduct);
                item.name = getProductAttributeDescription(lineProduct.styleDescriptions);
                item.color = getProductAttributeDescription(lineProduct.colorDescriptions);
                item.size = getProductAttributeDescription(lineProduct.sizeDescriptions);
                item.qty = itemDetail.unitStatuses[0].quantity;
                item.price = getFormattedPrice(lineItem.linePriceBreakdown.pricing.currentPrice);
                item.promotions = [];
                item.total = getFormattedPrice(lineItem.linePriceBreakdown.pricing.currentPrice * itemDetail.unitStatuses[0].quantity);
                item.rawPriceValue = lineItem.linePriceBreakdown.pricing.paidPrice;

                lineItem.linePriceBreakdown.discounts.forEach(function(promotion) {
                    if (promotion.description) {
                        item.promotions.push(promotion.description);
                    }
                });

                packageObj.items.push(item);
                packageObj.trackingNumberMap = {};

                var unitStatus = itemDetail.unitStatuses[0];
                packageObj.status = getStatusDescription(unitStatus);
                var trackingNumber = unitStatus.shipment ? unitStatus.shipment.trackingNumber : "";

                if (trackingNumber) {
                    var trackingURL = Resource.msgf("package.tracking.url", "account", null, trackingNumber);
                    var fullTrackingURL = prefTrackingURL ? prefTrackingURL + trackingNumber : prefTrackingURL;
                    packageObj.trackingNumberMap = {
                        trackingNumber: trackingNumber,
                        link: fullTrackingURL ? fullTrackingURL : trackingURL
                    };
                }

                if (itemDetail.unitStatuses[0].status === "RETURNED") {
                    item.returnQty = itemDetail.unitStatuses[0].quantity;
                    item.retrnPrice = lineItem.linePriceBreakdown.pricing.paidPrice * item.returnQty;
                    item.returnPrice = getFormattedPrice(item.retrnPrice);
                }

                packageObj.itemSku = lineProduct.sku;

                packages.push(packageObj);
            }
        });
    }

    return packages;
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
    var OrderMgr = require("dw/order/OrderMgr");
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
        orderModel.orderDate = StringUtils.formatCalendar(detailsDate, "MM/dd/YY");
        orderModel.shipping = [];

        //billing
        orderModel.billing = {};
        orderModel.billing.payment = {};
        orderModel.billing.billingAddress = {};
        var paymentDetails = getOrderPaymentDetails(orderDetails);
        orderModel.billing.payment.selectedPaymentInstruments = paymentDetails;
        var billingAddress = {};
        try {
            var SFCCOrder = OrderMgr.getOrder(orderDetails.orderNumber);
    
            if (!SFCCOrder) {
                orderModel.billing.billingAddress.address = {};
            } else {
                var billingAddress = SFCCOrder ? SFCCOrder.getBillingAddress() : {};
                orderModel.billing.billingAddress.address = populateBillingAddress(billingAddress);
                var payment_Cards = [];
                if (empty(paymentDetails)) {
                    var paymentInstruments = SFCCOrder.paymentInstruments;
                    if (paymentInstruments.length !== 0) {
                        for (var i = 0; i < paymentInstruments.length; i++) {
                            var paymentInfo = {};
                            var transaction = paymentInstruments[i];
                            var expiration = !empty(transaction) && !empty(transaction.creditCardExpirationYear) ? transaction.creditCardExpirationYear : null;
            
                            paymentInfo.paymentMethod = transaction.paymentMethod;
                            paymentInfo.expirationYear =  transaction.creditCardExpirationYear;
                            paymentInfo.expirationMonth = transaction.creditCardExpirationMonth;
                            paymentInfo.lastFour = transaction.creditCardNumberLastDigits;
                            paymentInfo.type = transaction.creditCardType;
                            paymentInfo.cardTypeImage = !empty(transaction.creditCardType) ? {
                                src: URLUtils.staticURL("/images/icons/" + transaction.creditCardType.toLowerCase().replace(/\s/g, "") + ".svg"),
                                alt: paymentInfo.type
                            } : {
                                src: "",
                                alt: ""
                            };
                            payment_Cards.push(paymentInfo);
                            orderModel.billing.payment.selectedPaymentInstruments = payment_Cards;
                        }
                    }
                }
            }
        } catch (error) {
            orderModel.billing.billingAddress.address = {};
        }

        shippingModel.packages = preparePackages(orderDetails);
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
        var returnItemsSummaryDetails = orderDetails.returnItemsSummary;
        returnItemsSummaryDetails ? returnItemsSummaryDetails.amountBreakdown.forEach((amount) => {
            amount.charges.forEach((charge) => {
                returnShippingFee = charge.fee; // Replace this line with your specific processing logic
            });
        }) : "";

        var orderDetailslineItems = Array.from(orderDetails.lineItems);
        for (let z= 0; z < orderDetailslineItems.length; z++) {
            var unitStatuse = orderDetailslineItems[z].unitStatuses;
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
    getOrderDetails: getOrderDetails
});
